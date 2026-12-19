const Event = require('../models/Event')
const { check } = require('../utils/verification')
function fields(body, create = false) {
  const result = {}
  for (const [key, max] of Object.entries({
    title: 150,
    description: 6000,
    location: 200,
    category: 60,
    image: 2048,
  })) {
    if (!(key in body) && (!create || key === 'image')) continue
    const value = body[key]
    check(
      typeof value === 'string' &&
        value.length <= max &&
        (key === 'image' || value.trim()),
      'Invalid ' + key + '.',
    )
    result[key] = value.trim()
  }
  if (result.image)
    check(
      URL.canParse(result.image) && new URL(result.image).protocol === 'https:',
      'Use an HTTPS image URL.',
    )
  if (create || 'date' in body) {
    check(
      typeof body.date === 'string' &&
        /T\d\d:\d\d.*(Z|[+-]\d\d:\d\d)$/.test(body.date) &&
        Number.isFinite(Date.parse(body.date)),
      'Include date, time and timezone.',
    )
    result.date = new Date(body.date)
    if (create) check(result.date > Date.now(), 'Select a future date.')
  }
  for (const key of ['totalSeats', 'ticketPrice']) {
    if (!(key in body) && (!create || key === 'ticketPrice')) continue
    const value = body[key]
    check(
      ['string', 'number'].includes(typeof value) &&
        String(value).trim() &&
        Number.isFinite(+value) &&
        +value <= 1e9 &&
        (key === 'totalSeats'
          ? Number.isInteger(+value) && +value >= 1
          : +value >= 0 && /^\d+(\.\d{1,2})?$/.test(String(value))),
      'Invalid ' + key + '.',
    )
    result[key] = +value
  }
  return result
}
exports.getEvents = async (req, res) => {
  const { category, search, when } = req.query
  const filter = {}
  if (category) {
    check(typeof category === 'string', 'Invalid category.')
    filter.category = category
  }
  if (search) {
    check(typeof search === 'string' && search.length <= 150, 'Invalid search.')
    const pattern = new RegExp(
      search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i',
    )
    filter.$or = ['title', 'location', 'category'].map((key) => ({
      [key]: pattern,
    }))
  }
  if (when === 'upcoming') filter.date = { $gt: new Date() }
  if (when === 'past') filter.date = { $lte: new Date() }
  res.json(
    await Event.find(filter)
      .sort({ date: when === 'past' ? -1 : 1 })
      .lean(),
  )
}
exports.getEventById = async (req, res) => {
  const event = await Event.findById(req.params.id)
  check(event, 'Event not found.', 404)
  res.json(event)
}
exports.createEvent = async (req, res) => {
  const data = fields(req.body, true)
  res
    .status(201)
    .json(
      await Event.create({
        ...data,
        availableSeats: data.totalSeats,
        createdBy: req.user.id,
      }),
    )
}
exports.updateEvent = async (req, res) => {
  const changes = fields(req.body)
  const event = await Event.findById(req.params.id)
  check(event, 'Event not found.', 404)
  const { _id, totalSeats, availableSeats } = event
  if (changes.totalSeats !== undefined) {
    changes.availableSeats = changes.totalSeats - totalSeats + availableSeats
    check(
      changes.availableSeats >= 0,
      'Capacity cannot be below confirmed attendance.',
    )
  }
  const updated = await Event.findOneAndUpdate(
    { _id, totalSeats, availableSeats, updatedAt: event.updatedAt },
    changes,
    { returnDocument: 'after', runValidators: true },
  )
  check(updated, 'Event changed. Refresh and retry.', 409)
  res.json(updated)
}
exports.deleteEvent = async (req, res) => {
  check(await Event.findByIdAndDelete(req.params.id), 'Event not found.', 404)
  res.json({ message: 'Event deleted.' })
}
