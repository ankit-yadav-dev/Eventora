import { useContext, useState } from 'react'
import { Link, useParams, useLocation } from 'react-router-dom'
import { FiCalendar, FiMapPin, FiArrowLeft } from 'react-icons/fi'
import { AuthContext } from '../context/AuthContext'
import { useData, useNow, useSaved, dateTime, price } from '../utils/events'
import { Photo, Save, State, Code } from '../components/EventUI'
import api, { message } from '../utils/axios'
function Request({ event, user, closed, retry }) {
  const { pathname } = useLocation()
  const [sent, setSent] = useState(false),
    [done, finish] = useState(false),
    [otp, setOtp] = useState(''),
    [busy, setBusy] = useState(false),
    [error, fail] = useState('')
  async function submit(e, resend = false) {
    e.preventDefault()
    if (busy || closed || done) return
    setBusy(true)
    fail('')
    try {
      const verify = sent && !resend
      await api.post(verify ? '/bookings' : '/bookings/send-otp', {
        eventId: event._id,
        ...(verify ? { otp } : {}),
      })
      if (verify) finish(true)
      else {
        setSent(true)
        setOtp('')
      }
    } catch (err) {
      fail(message(err))
      if (err.response?.status === 409) retry()
    } finally {
      setBusy(false)
    }
  }
  if (done)
    return (
      <div role="status">
        <strong>Pending approval</strong>
        <p>Your request was submitted.</p>
        <Link className="link" to="/dashboard">
          View bookings
        </Link>
      </div>
    )
  if (closed)
    return (
      <button className="btn" disabled>
        {closed}
      </button>
    )
  if (!user)
    return (
      <Link className="btn" to="/login" state={{ from: pathname }}>
        Log in to book
      </Link>
    )
  return (
    <form onSubmit={submit} className="stack">
      <p>
        One ticket per person. Your seat is reserved when the organiser
        confirms.
      </p>
      {sent && (
        <>
          <p>Check {user.email} for a code. It expires in 5 minutes.</p>
          <Code value={otp} onChange={setOtp} />
          <button
            type="button"
            className="link"
            disabled={busy}
            onClick={(e) => submit(e, true)}
          >
            Resend code
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="btn" disabled={busy}>
        {busy ? 'Please wait…' : sent ? 'Submit request' : 'Send booking code'}
      </button>
    </form>
  )
}
function UserRequest(props) {
  const { data, error, retry } = useData(
    '/bookings/my?eventId=' + props.event._id,
  )
  if (error || !data) return <State error={error} retry={retry} />
  const active = data.find(
    (b) => b.eventId?._id === props.event._id && b.status !== 'cancelled',
  )
  if (active)
    return (
      <div className="stack">
        <div>
          <span className={'badge ' + active.status}>{active.status}</span>
        </div>
        <Link className="link" to="/dashboard">
          View bookings
        </Link>
      </div>
    )
  return <Request {...props} />
}
export default function EventDetail() {
  const { id } = useParams(),
    { user } = useContext(AuthContext)
  const { data: event, error, retry } = useData('/events/' + id),
    now = useNow(),
    saved = useSaved()
  if (error || !event) return <State error={error} retry={retry} />
  const BookingForm = user?.role === 'user' ? UserRequest : Request
  const closed =
    Date.parse(event.date) <= now
      ? 'Event ended'
      : event.availableSeats <= 0
        ? 'Sold out'
        : ''
  return (
    <>
      <Link className="link inline-flex items-center gap-2 mb-6" to="/">
        <FiArrowLeft /> Explore events
      </Link>
      <div className="detail">
        <div className="stack">
          <div className="cover">
            <Photo event={event} large />
            <Save event={event} saved={saved} />
          </div>
          <span className="eyeline">{event.category}</span>
          <h1>{event.title}</h1>
          <h2>About this event</h2>
          <p className="whitespace-pre-line">{event.description}</p>
        </div>
        <aside className="panel stack">
          <div className="place">
            <FiCalendar />
            {dateTime(event.date)}
          </div>
          <div className="place">
            <FiMapPin />
            {event.location}
          </div>
          <div className="between cost">
            <h2>{price(event.ticketPrice)}</h2>
            {!closed && <span>{event.availableSeats} seats left</span>}
          </div>
          <BookingForm
            event={event}
            user={user}
            closed={closed}
            retry={retry}
            key={user?._id}
          />
        </aside>
      </div>
    </>
  )
}
