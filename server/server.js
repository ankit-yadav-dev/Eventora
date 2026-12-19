require('dotenv').config({ quiet: true })
const mongoose = require('mongoose')
const express = require('express')
const { rateLimit } = require('express-rate-limit')
const app = express()
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1)
app.use(require('helmet')())
const origins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((x) => x.trim())
  .filter(Boolean)
app.use(require('cors')({ origin: origins }))
app.use(express.json({ limit: '32kb' }))
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (
    ['POST', 'PUT'].includes(req.method) &&
    (!req.body || Array.isArray(req.body))
  )
    return res.status(400).json({ message: 'Expected a JSON object.' })
  next()
})
const limit = (limit, minutes) =>
  rateLimit({
    limit,
    windowMs: minutes * 60000,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again later.' },
  })
app.get('/api/health', (_, res) =>
  res.sendStatus(mongoose.connection.readyState === 1 ? 200 : 503),
)
app.use('/api', limit(240, 1))
app.use('/api/auth', limit(25, 15), require('./routes/auth'))
app.use('/api/events', require('./routes/events'))
app.post('/api/bookings/send-otp', limit(6, 5))
app.post('/api/bookings', limit(15, 5))
app.use('/api/bookings', require('./routes/bookings'))
app.use((req, res) => res.status(404).json({ message: 'Route not found.' }))
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.exposeToClient)
    return res.status(err.status).json({ message: err.message })
  if (err.code === 11000)
    return res.status(409).json({ message: 'An active record already exists.' })
  if (
    err.name === 'CastError' ||
    err.name === 'ValidationError' ||
    err.status === 400 ||
    err.status === 413
  )
    return res.status(400).json({ message: 'Invalid request data.' })
  console.error('API request failed', err.name, err.code)
  res.status(500).json({ message: 'Request failed. Please try again.' })
})
async function start() {
  const port = process.env.PORT || 5000
  if (
    !process.env.JWT_SECRET ||
    !process.env.MONGODB_URL ||
    (process.env.NODE_ENV === 'production' &&
      (process.env.JWT_SECRET.length < 32 ||
        !process.env.EMAIL_USER ||
        !process.env.EMAIL_PASS))
  )
    throw Error('Configuration')
  await mongoose.connect(process.env.MONGODB_URL)
  const hello = await mongoose.connection.db.admin().command({ hello: 1 })
  if (!hello.setName && hello.msg !== 'isdbgrid')
    throw Error('ReplicaSetRequired')
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
  app.listen(port, () => console.log('API ready on port', port))
}
if (require.main === module)
  start().catch((err) => {
    console.error(
      'Startup failed. Check environment, replica set and indexes.',
      err.name,
      err.code,
    )
    process.exit(1)
  })
module.exports = app
