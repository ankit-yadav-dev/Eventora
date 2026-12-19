import { Link } from 'react-router-dom'
import { FiAlertCircle } from 'react-icons/fi'
export default function PaymentFailed() {
  return (
    <section className="panel auth stack">
      <FiAlertCircle aria-hidden="true" />
      <h1>Payment unsuccessful</h1>
      <p>Check your booking status before trying again.</p>
      <Link className="btn" to="/dashboard">
        View my bookings
      </Link>
      <Link className="link" to="/">
        Explore events
      </Link>
    </section>
  )
}
