const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const m = require('mongoose')
const app = require('../server')
const mail = require('../utils/email')
const User = require('../models/User')
const Booking = require('../models/Booking')
const Event = require('../models/Event')
const OTP = require('../models/OTP')
const { issue, consume } = require('../utils/verification')
process.env.JWT_SECRET = randomBytes(32).toString('hex')
const codes = new Map()
mail.sendOTPEmail = async (email, code) => codes.set(email, code)
mail.sendBookingEmail = async () => {}
let server
before(async () => {
  const port = Number(process.env.TEST_MONGO_PORT || 27018)
  await m.connect(
    'mongodb://127.0.0.1:' +
      port +
      '/eventora_test_' +
      randomBytes(8).toString('hex') +
      '?directConnection=true',
    { serverSelectionTimeoutMS: 5000 },
  )
  await Promise.all(Object.values(m.models).map((model) => model.init()))
  server = app.listen(0, '127.0.0.1')
})
after(async () => {
  server?.close()
  await m.disconnect()
})
async function request(method, path, body, token) {
  const res = await fetch(
    'http://127.0.0.1:' + server.address().port + '/api/' + path,
    {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify(body),
    },
  )
  return { status: res.status, data: await res.json() }
}
const password = randomBytes(12).toString('hex')
async function register(email) {
  const r = await request('POST', 'auth/register', {
    name: 'Test person',
    email,
    password,
    role: 'admin',
  })
  assert.equal(r.status, 201)
  const verify = () =>
    request('POST', 'auth/verify-otp', { email, otp: codes.get(email) })
  const results = await Promise.all([verify(), verify()])
  assert.deepEqual(results.map((x) => x.status).sort(), [200, 400])
  const user = results.find((x) => x.status === 200).data
  assert.equal(user.role, 'user')
  return user
}
test('expiry and attempt limits apply before TTL cleanup', async () => {
  const email = 'expire@example.test'
  await issue(email)
  const otp = codes.get(email)
  assert.match(otp, /^\d{6}$/)
  assert.notEqual((await OTP.findOne({ email })).otp, otp)
  await OTP.updateOne({ email }, { createdAt: new Date(Date.now() - 301000) })
  await assert.rejects(consume(email, otp))
  await issue(email)
  for (let i = 0; i < 5; i++) await assert.rejects(consume(email, '000000'))
  await assert.rejects(consume(email, codes.get(email)))
})
test('validation, authorization and safe errors', async () => {
  assert.equal(
    (await request('POST', 'auth/login', { email: { $ne: null } })).status,
    400,
  )
  assert.equal((await request('POST', 'events', {}, 'invalid')).status, 401)
  const res = await request('GET', 'events/invalid')
  assert.equal(res.status, 400)
  assert.deepEqual(Object.keys(res.data), ['message'])
})
test('booking lifecycle, duplicates, last seat and concurrent cancellation', async () => {
  const [a, b, admin] = await Promise.all(
    ['a', 'b', 'admin'].map((x) => register(x + '@example.test')),
  )
  await User.findByIdAndUpdate(admin._id, { role: 'admin' })
  const event = {
    title: 'Concert',
    date: new Date(Date.now() + 86400000),
    description: 'Test',
    category: 'Music',
    location: 'Delhi',
    ticketPrice: 40,
    totalSeats: 1,
  }
  assert.equal((await request('POST', 'events', event, a.token)).status, 403)
  const created = await request('POST', 'events', event, admin.token)
  assert.equal(created.status, 201)
  const eventId = created.data._id
  const seats = async () => (await Event.findById(eventId)).availableSeats
  assert.equal((await request('GET', 'events?search=delhi')).data.length, 1)
  async function book(user) {
    assert.equal(
      (await request('POST', 'bookings/send-otp', { eventId }, user.token))
        .status,
      200,
    )
    const send = () =>
      request(
        'POST',
        'bookings',
        { eventId, otp: codes.get(user.email) },
        user.token,
      )
    const results = await Promise.all([send(), send()])
    assert.equal(results.filter((r) => r.status === 201).length, 1)
    return results.find((r) => r.status === 201).data.booking._id
  }
  const ids = await Promise.all([book(a), book(b)])
  assert.equal(await seats(), 1)
  const confirm = (id, token) =>
    request(
      'PUT',
      'bookings/' + id + '/confirm',
      { paymentStatus: 'paid' },
      token,
    )
  assert.equal((await confirm(ids[0], a.token)).status, 403)
  const results = await Promise.all(ids.map((id) => confirm(id, admin.token)))
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
  assert.equal(await seats(), 0)
  assert.equal(await Booking.countDocuments({ status: 'pending' }), 1)
  const i = results.findIndex((r) => r.status === 200)
  const cancel = (token) =>
    request('DELETE', 'bookings/' + ids[i], undefined, token)
  assert.equal((await cancel([a, b][1 - i].token)).status, 403)
  assert.deepEqual(
    (await Promise.all([cancel(admin.token), cancel(admin.token)]))
      .map((r) => r.status)
      .sort(),
    [200, 409],
  )
  assert.equal(await seats(), 1)
  assert.equal((await confirm(ids[i], admin.token)).status, 409)
  await Event.findByIdAndUpdate(eventId, { date: new Date(0) })
  assert.equal((await confirm(ids[1 - i], admin.token)).status, 409)
  assert.equal((await request('GET', 'events?when=upcoming')).data.length, 0)
})
test('booking codes are bound to an event and cannot be replayed', async () => {
  const email = 'scope@example.test'
  const id = 'a'.repeat(24)
  await issue(email, id)
  const code = codes.get(email)
  await assert.rejects(consume(email, code, 'b'.repeat(24)))
  await assert.rejects(consume(email, code))
  await consume(email, code, id)
  await assert.rejects(consume(email, code, id))
})
test('mail failure is recoverable without disclosing provider details', async () => {
  const email = 'recover@example.test'
  const send = mail.sendOTPEmail
  mail.sendOTPEmail = async () => {
    throw Error('internal provider details')
  }
  try {
    const response = await request('POST', 'auth/register', {
      name: 'Mail test',
      email,
      password,
    })
    assert.equal(response.status, 503)
    assert.doesNotMatch(JSON.stringify(response.data), /internal provider/)
  } finally {
    mail.sendOTPEmail = send
  }
  const login = await request('POST', 'auth/login', { email, password })
  assert.equal(login.data.needsVerification, true)
  assert.equal(
    (await request('POST', 'auth/verify-otp', { email, otp: codes.get(email) }))
      .status,
    200,
  )
  assert.equal(
    (await request('POST', 'auth/login', { email, password })).status,
    200,
  )
})
test('rate limits requests for booking codes', async () => {
  const statuses = []
  for (let i = 0; i < 7; i++)
    statuses.push((await request('POST', 'bookings/send-otp', {})).status)
  assert.equal(statuses.at(-1), 429)
})
