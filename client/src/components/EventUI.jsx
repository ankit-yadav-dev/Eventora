import { FiHeart } from 'react-icons/fi'
export function Photo({ event, large = false }) {
  let src = event.image?.startsWith('https://') ? event.image : '/concert.webp'
  if (src.startsWith('https://images.unsplash.com/')) {
    const url = new URL(src)
    url.searchParams.set('w', large ? '1400' : '700')
    url.searchParams.set('auto', 'format')
    src = url.href
  }
  return (
    <img
      className="photo"
      loading={large ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      alt=""
      src={src}
      onError={(e) => {
        if (e.currentTarget.getAttribute('src') !== '/concert.webp')
          e.currentTarget.src = '/concert.webp'
      }}
    />
  )
}
export function Save({ event, saved }) {
  const on = saved.ids.includes(event._id)
  return (
    <button
      className="heart"
      aria-label={(on ? 'Unsave ' : 'Save ') + event.title}
      aria-pressed={on}
      onClick={() => saved.toggle(event._id)}
    >
      <FiHeart fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}
export function State({ error, retry }) {
  return error ? (
    <div role="alert" className="empty">
      {error}{' '}
      <button className="link" onClick={retry}>
        Retry
      </button>
    </div>
  ) : (
    <div role="status" aria-label="Loading" className="cards">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-64 bg-slate-100 rounded-2xl animate-pulse" />
      ))}
    </div>
  )
}
export function Code({ value, onChange }) {
  return (
    <label>
      Six-digit email code
      <input
        required
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        placeholder="000000"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
      />
    </label>
  )
}
