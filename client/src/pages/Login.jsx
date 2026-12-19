import { useContext, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import api, { message } from '../utils/axios'
import { Code } from '../components/EventUI'
export default function Login({ register = false }) {
  const { login } = useContext(AuthContext),
    navigate = useNavigate(),
    { state } = useLocation()
  const [verify, setVerify] = useState(false),
    [otp, setOtp] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState('')
  async function submit(e, resend = false) {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const path = resend
        ? 'login'
        : verify
          ? 'verify-otp'
          : register
            ? 'register'
            : 'login'
      const { data } = await api.post(
        '/auth/' + path,
        verify && !resend
          ? { email, otp }
          : {
              email,
              password,
              name: e.currentTarget.elements?.fullName?.value,
            },
      )
      if (!data.token) {
        setVerify(true)
        return
      }
      login(data)
      navigate(
        /^\/events\/[a-f\d]{24}$/i.test(state?.from)
          ? state.from
          : data.role === 'admin'
            ? '/admin'
            : '/dashboard',
        { replace: true },
      )
    } catch (err) {
      if (err.response?.data?.needsVerification) {
        setVerify(true)
        setOtp('')
        if (resend)
          setError(
            'Use the latest code in your inbox. New codes are limited to one every 30 seconds.',
          )
      } else setError(message(err))
    } finally {
      setBusy(false)
    }
  }
  const title = verify
    ? 'Verify your email'
    : register
      ? 'Create account'
      : 'Welcome back'
  return (
    <form className="panel auth stack" onSubmit={submit}>
      <img src="/mark.svg" alt="" width="44" />
      <h1>{title}</h1>
      {verify ? (
        <>
          <p>Enter the code sent to {email}. It expires in 5 minutes.</p>
          <Code value={otp} onChange={setOtp} />
          <div className="between">
            <button
              type="button"
              className="link"
              disabled={busy}
              onClick={(e) => submit(e, true)}
            >
              Resend code
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setVerify(false)
                setError('')
              }}
            >
              Back
            </button>
          </div>
        </>
      ) : (
        <>
          {register && (
            <label>
              Full name
              <input
                required
                minLength="2"
                maxLength="80"
                name="fullName"
                autoComplete="name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              required
              autoComplete={register ? 'new-password' : 'current-password'}
              minLength={register ? 8 : 1}
              type="password"
              placeholder={register ? 'At least 8 characters' : ''}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="btn">
        {busy
          ? 'Please wait…'
          : verify
            ? 'Verify code'
            : register
              ? 'Sign up'
              : 'Log in'}
      </button>
      <p>
        {register ? 'Already registered?' : 'New to Eventora?'}{' '}
        <Link
          className="link"
          to={register ? '/login' : '/register'}
          state={state}
        >
          {register ? 'Log in' : 'Sign up'}
        </Link>
      </p>
    </form>
  )
}
