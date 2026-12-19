// Explicitly opt in to a fresh local demo database. Never use the application's URI.
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('./models/User')
const Event = require('./models/Event')
async function seed() {
  if (
    process.env.NODE_ENV === 'production' ||
    !process.env.DEMO_PASSWORD ||
    process.env.DEMO_PASSWORD.length < 12
  )
    throw Error('Set DEMO_PASSWORD (12+ characters) for local demos only.')
  await mongoose.connect('mongodb://127.0.0.1:27017/eventora_demo')
  if ((await User.exists({})) || (await Event.exists({})))
    throw Error('Demo database already populated.')
  const password = await bcrypt.hash(process.env.DEMO_PASSWORD, 12)
  const [admin] = await User.create(
    ['admin', 'user'].map((role) => ({
      name: role,
      email: role + '@example.test',
      role,
      password,
      isVerified: true,
    })),
  )
  await Event.create({
    title: 'Local demo concert',
    description: 'Development preview',
    category: 'Music',
    date: new Date(Date.now() + 86400000),
    location: 'Demo theatre',
    totalSeats: 10,
    availableSeats: 10,
    createdBy: admin.id,
  })
}
seed()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
