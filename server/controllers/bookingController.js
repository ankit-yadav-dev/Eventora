const Booking = require('../models/Booking')
const Event = require('../models/Event')
const User = require('../models/User')
const mongoose = require('mongoose')
const mail = require('../utils/email')
const { check, issue, consume } = require('../utils/verification')
async function available(req) {
  const { eventId } = req.body
  check(
    typeof eventId === 'string' && mongoose.isObjectIdOrHexString(eventId),
    'Invalid event.',
  )
  const event = await Event.findById(eventId)
  check(event, 'Event not found.', 404)
  check(
    event.date > Date.now() && event.availableSeats > 0,
    'This event has ended or sold out.',
    409,
  )
  check(
    !(await Booking.exists({
      userId: req.user.id,
      eventId,
      status: { $in: ['pending', 'confirmed'] },
    })),
    'You already have a request for this event.',
    409,
  )
  return event
}
exports.sendBookingOTP = async (req, res) => {
  const event = await available(req)
  await issue(req.user.email, event.id)
  res.json({ message: 'Code sent.' })
}
exports.bookEvent = async (req, res) => {
  const event = await available(req)
  await consume(req.user.email, req.body.otp, event.id)
  const booking = await mongoose.connection.transaction(async (session) => {
    // Touch the event to serialize submissions against deletion and confirmation.
    const current = await Event.findOneAndUpdate(
      { _id: event.id, date: { $gt: new Date() }, availableSeats: { $gt: 0 } },
      { $inc: { __v: 1 } },
      { session, returnDocument: 'after' },
    )
    check(current, 'Event no longer available.', 409)
    return new Booking({
      eventId: event.id,
      userId: req.user.id,
      amount: current.ticketPrice,
    }).save({ session })
  })
  res.status(201).json({ booking })
}
exports.confirmBooking = async (req, res) => {
  const { paymentStatus = 'not_paid' } = req.body
  check(['paid', 'not_paid'].includes(paymentStatus), 'Invalid payment status.')
  const { booking, event, user } = await mongoose.connection.transaction(
    async (session) => {
      const booking = await Booking.findOneAndUpdate(
        { _id: req.params.id, status: 'pending' },
        { status: 'confirmed', paymentStatus },
        { session, returnDocument: 'after' },
      )
      check(booking, 'Only pending requests can be confirmed.', 409)
      const event = await Event.findOneAndUpdate(
        {
          _id: booking.eventId,
          date: { $gt: new Date() },
          availableSeats: { $gt: 0 },
        },
        { $inc: { availableSeats: -1 } },
        { session },
      )
      check(event, 'Event has ended, sold out or been removed.', 409)
      const user = await User.findById(booking.userId, 'name email', {
        session,
      })
      check(user, 'Attendee no longer exists.', 409)
      return { booking, event, user }
    },
  )
  mail
    .sendBookingEmail(user.email, user.name, event.title)
    .catch(() => console.error('Confirmation email delivery failed'))
  res.json({ booking })
}
exports.getMyBookings = async (req, res) => {
  const admin = req.user.role === 'admin'
  const filter = admin ? {} : { userId: req.user.id }
  if (req.query.eventId !== undefined) {
    check(mongoose.isObjectIdOrHexString(req.query.eventId), 'Invalid event.')
    filter.eventId = req.query.eventId
  }
  const query = Booking.find(filter)
    .populate('eventId')
    .sort({ createdAt: -1 })
  if (admin) query.populate('userId', 'name email')
  res.json(await query)
}
exports.cancelBooking = async (req, res) => {
  await mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findById(req.params.id).session(session)
    check(booking, 'Booking not found.', 404)
    check(
      req.user.role === 'admin' || booking.userId.equals(req.user.id),
      'Access denied.',
      403,
    )
    check(booking.status !== 'cancelled', 'Already cancelled.', 409)
    if (booking.status === 'confirmed') {
      await Event.updateOne(
        {
          _id: booking.eventId,
          $expr: { $lt: ['$availableSeats', '$totalSeats'] },
        },
        { $inc: { availableSeats: 1 } },
        { session },
      )
    }
    booking.status = 'cancelled'
    await booking.save({ session })
  })
  res.json({ message: 'Booking cancelled.' })
}
