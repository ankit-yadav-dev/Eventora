import { lazy, Suspense, useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  Link,
} from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
const Dashboard = lazy(() => import('./pages/UserDashboard'))
const Admin = lazy(() => import('./pages/AdminDashboard'))
const Auth = lazy(() => import('./pages/Login'))
const Detail = lazy(() => import('./pages/EventDetail'))
const Success = lazy(() => import('./pages/PaymentSuccess'))
const Failed = lazy(() => import('./pages/PaymentFailed'))
function Content() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <>
      <Navbar />
      <main className="wrap">
        <Suspense fallback={<p role="status">Loading…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/events/:id" element={<Detail key={pathname} />} />
            <Route path="/login" element={<Auth key="login" />} />
            <Route
              path="/register"
              element={<Auth key="register" register />}
            />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/payment-success" element={<Success />} />
            <Route path="/payment-failed" element={<Failed />} />
            <Route
              path="*"
              element={<Link to="/">Page unavailable · Explore events</Link>}
            />
          </Routes>
        </Suspense>
      </main>
    </>
  )
}
export default function App() {
  return (
    <BrowserRouter>
      <Content />
    </BrowserRouter>
  )
}
