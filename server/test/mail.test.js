const { test } = require('node:test')
const assert = require('node:assert/strict')
const nodemailer = require('nodemailer')
test('Gmail templates render a single recipient without network delivery', async (t) => {
  process.env.EMAIL_USER = 'eventora@example.test'
  const stream = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
  })
  t.mock.method(nodemailer, 'createTransport', (config) => {
    assert.equal(config.service, 'gmail')
    return stream
  })
  const { sendBookingEmail, sendOTPEmail } = require('../utils/email')
  const recipient = 'reader@example.test'
  const confirmation = await sendBookingEmail(recipient, 'Reader', 'Concert')
  const code = await sendOTPEmail(recipient, '654321', 'event_booking')
  assert.deepEqual(code.envelope.to, [recipient])
  assert.match(code.message.toString(), /654321/)
  assert.match(confirmation.message.toString(), /Concert/)
})
