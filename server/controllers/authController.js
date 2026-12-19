const User = require('../models/User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { check, issue, consume } = require('../utils/verification')
function address(value) {
  check(
    typeof value === 'string' &&
      value.length <= 254 &&
      /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(
        value.trim(),
      ),
    'Enter a valid email.',
  )
  return value.trim().toLowerCase()
}
function session({ _id, name, email, role }) {
  return {
    _id,
    name,
    email,
    role,
    token: jwt.sign({ id: _id }, process.env.JWT_SECRET, {
      expiresIn: '12h',
      issuer: 'eventora',
      audience: 'eventora-web',
      algorithm: 'HS256',
    }),
  }
}
exports.register = async (req, res) => {
  const { name, password } = req.body,
    email = address(req.body.email)
  check(
    typeof name === 'string' && name.trim().length >= 2 && name.length <= 80,
    'Enter a name between 2 and 80 characters.',
  )
  check(
    typeof password === 'string' &&
      password.length >= 8 &&
      Buffer.byteLength(password) <= 72,
    'Password must contain at least 8 characters and at most 72 bytes.',
  )
  check(
    !(await User.exists({ email }).collation({ locale: 'en', strength: 2 })),
    'Account already exists. Sign in to continue.',
    409,
  )
  await User.create({
    name: name.trim(),
    email,
    password: await bcrypt.hash(password, 12),
  })
  await issue(email)
  res.status(201).json({ email })
}
exports.login = async (req, res) => {
  const email = address(req.body.email),
    { password } = req.body
  check(
    typeof password === 'string' &&
      password.length > 0 &&
      password.length <= 1024,
    'Enter your password.',
  )
  const user = await User.findOne({ email }).collation({
    locale: 'en',
    strength: 2,
  })
  check(
    user && (await bcrypt.compare(password, user.password)),
    'Invalid email or password.',
    401,
  )
  if (!user.isVerified && user.role !== 'admin') {
    try {
      await issue(email)
    } catch (err) {
      if (err.status !== 429) throw err
    }
    return res
      .status(403)
      .json({ needsVerification: true, email, message: 'Verify your email.' })
  }
  res.json(session(user))
}
exports.verifyOTP = async (req, res) => {
  const email = address(req.body.email)
  await consume(email, req.body.otp)
  const user = await User.findOneAndUpdate(
    { email, isVerified: { $ne: true }, role: 'user' },
    { isVerified: true },
    { returnDocument: 'after', collation: { locale: 'en', strength: 2 } },
  )
  check(user, 'Sign in to continue.')
  res.json(session(user))
}
