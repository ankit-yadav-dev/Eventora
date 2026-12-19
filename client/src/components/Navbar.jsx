import { useContext } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FiHeart, FiCompass, FiLogOut } from 'react-icons/fi'
import { AuthContext } from '../context/AuthContext'
export default function Navbar() {
  const { user, logout } = useContext(AuthContext)
  const { search, pathname } = useLocation()
  const saved = pathname === '/' && new URLSearchParams(search).has('saved')
  const state = /^\/events\/[a-f0-9]{24}$/i.test(pathname)
    ? { from: pathname }
    : undefined
  return (
    <header>
      <nav className="wrap">
        <Link className="brand" to="/">
          <img width="40" height="40" alt="" src="/mark.svg" />
          Eventora
        </Link>
        <div className="navlinks">
          <Link className={pathname === '/' && !saved ? 'active' : ''} to="/">
            <FiCompass />
            Explore
          </Link>
          <Link className={saved ? 'active' : ''} to="/?saved=1">
            <FiHeart />
            Saved
          </Link>
        </div>
        <div className="actions">
          {user ? (
            <>
              <Link to={user.role === 'admin' ? '/admin' : '/dashboard'}>
                Dashboard
              </Link>
              <button aria-label="Sign out" title="Sign out" onClick={logout}>
                <FiLogOut />
              </button>
            </>
          ) : (
            <>
              <Link state={state} to="/login">
                Log in
              </Link>
              <Link className="btn" state={state} to="/register">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
