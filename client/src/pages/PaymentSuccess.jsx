import { Link } from 'react-router-dom'
import { FiCheckCircle } from 'react-icons/fi'
export default function PaymentSuccess() {
  return (
    <section className="panel auth stack">
      <FiCheckCircle aria-hidden="true" />
      <h1>Check your booking</h1>
      <p>
        Your dashboard shows the latest payment and confirmation status. Your
        seat is reserved once the organiser confirms your request.
      </p>
      <Link className="btn" to="/dashboard">
        View my bookings
      </Link>
      <Link className="link" to="/">
        Explore events
      </Link>
    </section>
  )
}
