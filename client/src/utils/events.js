import { useEffect, useState } from 'react'
import api, { message } from './axios'
export const price = (n) => (n ? '₹' + n.toLocaleString('en-IN') : 'Free')
export const dateTime = (value) =>
  new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
export function useNow() {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 10000)
    return () => clearInterval(id)
  }, [])
  return now
}
export function useData(path) {
  const [data, set] = useState(null),
    [error, fail] = useState(''),
    [version, bump] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fail('')
    api
      .get(path, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) set(res.data)
      })
      .catch((err) => {
        if (!controller.signal.aborted) fail(message(err))
      })
    return () => controller.abort()
  }, [path, version])
  return { data, error, retry: () => bump((n) => n + 1) }
}
export function useSaved() {
  const [ids, setIds] = useState(() => {
    try {
      const list = JSON.parse(localStorage.getItem('savedEvents'))
      return Array.isArray(list) ? list : []
    } catch {
      return []
    }
  })
  function toggle(id) {
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    localStorage.setItem('savedEvents', JSON.stringify(next))
    setIds(next)
  }
  return { ids, toggle }
}
