const transport = require('nodemailer').createTransport({
  service: 'gmail',
  disableFileAccess: true,
  disableUrlAccess: true,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
})
const send = (to, subject, text) =>
  transport.sendMail({
    from: process.env.EMAIL_USER,
    to: { address: to },
    subject,
    text,
  })
exports.sendBookingEmail = (email, name, title) =>
  send(
    email,
    'Eventora booking confirmed',
    'Hi ' +
      name +
      ', your booking for ' +
      title +
      ' is confirmed. Thank you for choosing Eventora.',
  )
exports.sendOTPEmail = (email, otp, action) =>
  send(
    email,
    action === 'event_booking'
      ? 'Verify your Eventora booking'
      : 'Verify your Eventora account',
    'Your verification code is ' +
      otp +
      '. It expires in five minutes. Do not share this code.',
  )
