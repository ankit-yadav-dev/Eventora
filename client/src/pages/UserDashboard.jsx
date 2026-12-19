import { useContext, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { State } from '../components/EventUI'
import { useData, useNow, dateTime, price } from '../utils/events'
import api, { message } from '../utils/axios'
export function Bookings({ admin = false, reload }) {
  const { data, error, retry } = useData('/bookings/my'),
    now = useNow()
  const [status, filter] = useState(''),
    [busy, setBusy] = useState(false),
    [notice, set] = useState('')
  async function update(id, paymentStatus) {
    if (busy || (!paymentStatus && !window.confirm('Cancel this booking?')))
      return
    setBusy(true)
    set('')
    try {
      if (paymentStatus)
        await api.put('/bookings/' + id + '/confirm', { paymentStatus })
      else await api.delete('/bookings/' + id)
    } catch (err) {
      set(message(err))
    } finally {
      retry()
      reload?.()
      setBusy(false)
    }
  }
  if (error || !data) return <State error={error} retry={retry} />
  const paid = data.filter(
    (b) => b.status === 'confirmed' && b.paymentStatus === 'paid',
  )
  const rows = data.filter((b) => !status || b.status === status)
  return (
    <section className="stack">
      {admin && (
        <div className="stats">
          <div>
            Paid revenue
            <h2>
              ₹
              {paid
                .reduce((sum, b) => sum + b.amount, 0)
                .toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </h2>
          </div>
          <div>
            Paid attendees
            <h2>
              {new Set(paid.map((b) => b.userId?._id).filter(Boolean)).size}
            </h2>
          </div>
          <div>
            Pending<h2>{data.filter((b) => b.status === 'pending').length}</h2>
          </div>
        </div>
      )}
      <div className="between">
        <h2>Bookings ({rows.length})</h2>
        <select
          aria-label="Booking status"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      {notice && <p role="alert">{notice}</p>}
      {!rows.length && (
        <div className="empty">
          No bookings here yet.{' '}
          <Link to="/" className="link">
            Explore events
          </Link>
        </div>
      )}
      {rows.map((b) => {
        const event = b.eventId
        return (
          <div className="panel between" key={b._id}>
            <div>
              {event ? (
                <>
                  <h3>
                    <Link to={'/events/' + event._id}>{event.title}</Link>
                  </h3>
                  <p>
                    {dateTime(event.date)} · {event.location}
                  </p>
                </>
              ) : (
                <h3>Event removed</h3>
              )}
              {admin && (
                <p>
                  {b.userId?.name} · {b.userId?.email}
                </p>
              )}
              <div className="flex flex-wrap gap-3 items-center mt-3">
                <span className={'badge ' + b.status}>{b.status}</span>
                <strong>{price(b.amount)}</strong>
                {b.amount > 0 && (
                  <span>{b.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}</span>
                )}
              </div>
            </div>
            <div className="actions flex-wrap">
              {admin &&
                b.status === 'pending' &&
                event &&
                Date.parse(event.date) > now &&
                event.availableSeats > 0 && (
                  <>
                    {b.amount > 0 && (
                      <button
                        className="btn"
                        disabled={busy}
                        onClick={() => update(b._id, 'paid')}
                      >
                        Approve paid
                      </button>
                    )}
                    <button
                      className="link"
                      disabled={busy}
                      onClick={() => update(b._id, 'not_paid')}
                    >
                      {b.amount ? 'Approve unpaid' : 'Approve'}
                    </button>
                  </>
                )}
              {b.status !== 'cancelled' && (
                <button
                  className="danger"
                  disabled={busy}
                  onClick={() => update(b._id)}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        )
      })}
    </section>
  )
}
export default function UserDashboard() {
  const { user } = useContext(AuthContext)
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/admin" replace />
  return (
    <div className="stack">
      <h1>Welcome, {user.name}</h1>
      <Bookings key={user._id} />
    </div>
  )
}
