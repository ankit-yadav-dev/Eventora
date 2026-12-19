import { createContext, useState, useEffect } from 'react'
export const AuthContext = createContext()
function stored() {
  try {
    const info = JSON.parse(localStorage.getItem('userInfo'))
    const token = localStorage.getItem('token')
    const claims =
      token &&
      JSON.parse(
        atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')),
      )
    if (
      info &&
      claims?.iss === 'eventora' &&
      claims.id === info._id &&
      claims.exp * 1000 > Date.now()
    )
      return info
  } catch {
    return null
  }
  return null
}
export function AuthProvider({ children }) {
  const [user, setUser] = useState(stored)
  function login({ token, ...info }) {
    localStorage.setItem('userInfo', JSON.stringify(info))
    localStorage.setItem('token', token)
    setUser(info)
  }
  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    setUser(null)
  }
  useEffect(() => {
    const sync = () => setUser(stored())
    window.addEventListener('session-ended', logout)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('session-ended', logout)
      window.removeEventListener('storage', sync)
    }
  }, [])
  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
