import { useContext, useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { Bookings } from './UserDashboard'
import { State } from '../components/EventUI'
import api, { message } from '../utils/axios'
import { dateTime, useData } from '../utils/events'
function Management() {
  const { data, error, retry } = useData('/events')
  const [open, show] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, set] = useState(''),
    [version, bump] = useState(0)
  async function save(e, id) {
    e.preventDefault()
    if (
      busy ||
      (id && !window.confirm('Delete this event? Booking history will remain.'))
    )
      return
    setBusy(true)
    set('')
    try {
      if (id) await api.delete('/events/' + id)
      else {
        const body = Object.fromEntries(new FormData(e.currentTarget))
        body.date = new Date(body.date).toISOString()
        await api.post('/events', body)
        show(false)
      }
      retry()
      if (id) bump((n) => n + 1)
    } catch (err) {
      set(message(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="stack">
      <div className="between">
        <h1>Admin dashboard</h1>
        <button className="btn" onClick={() => show(!open)}>
          {open ? 'Close form' : '+ Create event'}
        </button>
      </div>
      {open && (
        <form onSubmit={save} className="panel stack">
          <label>
            Event title
            <input name="title" required maxLength="150" />
          </label>
          <label>
            Description
            <textarea rows="4" name="description" maxLength="6000" required />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              Date and time ({Intl.DateTimeFormat().resolvedOptions().timeZone})
              <input type="datetime-local" name="date" required />
            </label>
            <label>
              Venue and city
              <input name="location" required maxLength="200" />
            </label>
            <label>
              Category
              <input
                name="category"
                required
                maxLength="60"
                list="categories"
              />
            </label>
            <datalist id="categories">
              {[...new Set(data?.map((e) => e.category))].map((c) => (
                <option value={c} key={c} />
              ))}
            </datalist>
            <label>
              Photo URL (optional)
              <input
                type="url"
                pattern="https://.*"
                name="image"
                placeholder="https://…"
              />
            </label>
            <label>
              Capacity
              <input type="number" name="totalSeats" min="1" required />
            </label>
            <label>
              Ticket price (₹)
              <input
                type="number"
                name="ticketPrice"
                min="0"
                step="0.01"
                defaultValue="0"
                required
              />
            </label>
          </div>
          <button className="btn" disabled={busy}>
            Publish event
          </button>
        </form>
      )}
      {notice && <p role="alert">{notice}</p>}
      {error || !data ? (
        <State error={error} retry={retry} />
      ) : (
        <details className="panel">
          <summary className="cursor-pointer font-bold">
            Manage events ({data.length})
          </summary>
          {data.map((event) => (
            <div
              className="between border-t border-slate-200 pt-4 mt-4"
              key={event._id}
            >
              <div>
                <Link className="link" to={'/events/' + event._id}>
                  {event.title}
                </Link>
                <p>
                  {dateTime(event.date)} · {event.availableSeats}/
                  {event.totalSeats} available
                </p>
              </div>
              <button
                disabled={busy}
                className="danger"
                onClick={(e) => save(e, event._id)}
              >
                Delete
              </button>
            </div>
          ))}
        </details>
      )}
      <Bookings admin reload={retry} key={version} />
    </div>
  )
}
export default function AdminDashboard() {
  const { user } = useContext(AuthContext)
  return user?.role === 'admin' ? (
    <Management />
  ) : (
    <Navigate replace to={user ? '/dashboard' : '/login'} />
  )
}
