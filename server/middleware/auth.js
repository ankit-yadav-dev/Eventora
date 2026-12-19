const jwt = require('jsonwebtoken')
const User = require('../models/User')
exports.protect = async (req, res, next) => {
  let id
  try {
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization)?.[1]
    id = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'eventora',
      audience: 'eventora-web',
    }).id
  } catch {
    return res.status(401).json({ message: 'Sign in again to continue.' })
  }
  const user = await User.findById(id).select('-password')
  if (!user || (!user.isVerified && user.role !== 'admin'))
    return res.status(401).json({ message: 'Sign in again to continue.' })
  req.user = user
  next()
}
exports.admin = (req, res, next) =>
  req.user.role === 'admin'
    ? next()
    : res.status(403).json({ message: 'Administrator access required.' })
