const { randomInt, createHmac } = require('node:crypto')
const OTP = require('../models/OTP')
const mail = require('./email')
function check(condition, message, status = 400) {
  if (!condition)
    throw Object.assign(new Error(message), { status, exposeToClient: true })
}
const digest = (value) =>
  createHmac('sha256', process.env.JWT_SECRET).update(value).digest('hex')
const key = (email, action) =>
  digest(JSON.stringify([email, action])).slice(0, 24)
async function issue(email, eventId = '') {
  const action = eventId ? 'event_booking' : 'account_verification'
  const _id = key(email, action)
  const code = String(randomInt(100000, 1000000))
  const otp = digest(_id + eventId + code)
  try {
    await OTP.findOneAndUpdate(
      { _id, createdAt: { $lte: new Date(Date.now() - 30000) } },
      {
        $set: {
          email,
          action,
          otp,
          createdAt: new Date(),
          attempts: 0,
          eventId,
        },
      },
      { upsert: true },
    )
  } catch (err) {
    if (err.code === 11000)
      check(false, 'Wait 30 seconds before requesting another code.', 429)
    throw err
  }
  try {
    await mail.sendOTPEmail(email, code, action)
  } catch {
    await OTP.deleteOne({ _id, otp })
    check(
      false,
      'Email delivery failed. Try again from sign in or request another code.',
      503,
    )
  }
}
async function consume(email, code, eventId = '') {
  check(
    typeof code === 'string' && /^\d{6}$/.test(code),
    'Enter a six-digit code.',
  )
  const _id = key(email, eventId ? 'event_booking' : 'account_verification')
  const filter = {
    _id,
    eventId,
    createdAt: { $gt: new Date(Date.now() - 300000) },
    attempts: { $lt: 5 },
  }
  const otp = digest(_id + eventId + code)
  const found = await OTP.findOneAndDelete({ ...filter, otp })
  if (!found) {
    await OTP.updateOne(
      { ...filter, otp: { $ne: otp } },
      { $inc: { attempts: 1 } },
    )
    check(
      false,
      'Invalid or expired code. Request a new one after five attempts.',
    )
  }
}
module.exports = { check, issue, consume }
