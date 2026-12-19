import { Link, useSearchParams } from 'react-router-dom'
import {
  FiSearch,
  FiMapPin,
  FiCalendar,
  FiMusic,
  FiGrid,
  FiSmile,
  FiActivity,
  FiCpu,
  FiBriefcase,
  FiTag,
  FiArrowUp,
  FiArrowDown,
  FiSun,
  FiStar,
} from 'react-icons/fi'
import { useData, useNow, useSaved, price } from '../utils/events'
import { Photo, Save, State } from '../components/EventUI'
const icons = {
  music: FiMusic,
  comedy: FiSmile,
  fitness: FiActivity,
  tech: FiCpu,
  business: FiBriefcase,
  party: FiStar,
  sports: FiSun,
}
function Card({ event, saved, now }) {
  const date = new Date(event.date)
  return (
    <article>
      <div className="cover">
        <Photo event={event} />
        <div className="day">
          {date.getDate()}
          <small>{date.toLocaleString('en', { month: 'short' })}</small>
        </div>
        <Save event={event} saved={saved} />
      </div>
      <div className="caption">
        <div className="eyeline">
          {event.category} ·{' '}
          {date.toLocaleString('en-IN', {
            weekday: 'short',
            hour: 'numeric',
            minute: '2-digit',
          })}
        </div>
        <h3>
          <Link to={'/events/' + event._id}>{event.title}</Link>
        </h3>
        <p className="place">
          <FiMapPin />
          {event.location}
        </p>
        <div className="between cost">
          <strong>{price(event.ticketPrice)}</strong>
          <span>
            {date <= now
              ? 'Ended'
              : event.availableSeats
                ? event.availableSeats + ' seats left'
                : 'Sold out'}
          </span>
        </div>
      </div>
    </article>
  )
}
export default function Home() {
  const { data, error, retry } = useData('/events')
  const saved = useSaved(),
    now = useNow()
  const [params, setParams] = useSearchParams()
  const onlySaved = params.has('saved')
  const get = (k) => params.get(k) || ''
  const q = get('q'),
    location = get('location'),
    category = get('category'),
    sort = get('sort')
  function change(values) {
    // Router renders can lag behind rapid changes to browser history.
    const next = new URLSearchParams(window.location.search)
    for (const [k, v] of Object.entries(values)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    setParams(next)
  }
  function search(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    change({ q: form.get('q').trim(), location: form.get('location').trim() })
    document.getElementById('events').scrollIntoView()
  }
  const events = (data || []).filter(
    (e) => !onlySaved || saved.ids.includes(e._id),
  )
  const categories = [...new Set(events.map((e) => e.category))].sort()
  const archive =
    !onlySaved &&
    events.length > 0 &&
    !events.some((e) => Date.parse(e.date) > now)
  const date =
    ([
      'upcoming',
      'today',
      'week',
      'past',
      ...(onlySaved ? ['all'] : []),
    ].includes(get('date'))
      ? get('date')
      : '') || (onlySaved ? 'all' : archive ? 'past' : 'upcoming')
  const tomorrow = new Date(now)
  tomorrow.setHours(24, 0, 0, 0)
  const week = new Date(now)
  week.setDate(week.getDate() + 7)
  const matches = events
    .filter((e) => {
      const time = Date.parse(e.date)
      const inRange =
        (date === 'all' && onlySaved) ||
        (date === 'past'
          ? time <= now
          : time > now &&
            (date !== 'today' || time < tomorrow) &&
            (date !== 'week' || time < week))
      return (
        inRange &&
        (!category || category === e.category) &&
        e.location.toLowerCase().includes(location.toLowerCase()) &&
        [e.title, e.category, e.location].some((s) =>
          s.toLowerCase().includes(q.toLowerCase()),
        )
      )
    })
    .sort((a, b) =>
      sort === 'low'
        ? a.ticketPrice - b.ticketPrice
        : sort === 'high'
          ? b.ticketPrice - a.ticketPrice
          : (date === 'past' ? -1 : 1) *
            (Date.parse(a.date) - Date.parse(b.date)),
    )
  const clear = () => setParams(onlySaved ? { saved: '1' } : {})
  return (
    <>
      <section className="hero">
        <h1>
          {onlySaved ? (
            'Your saved events'
          ) : (
            <>
              Find your next
              <br />
              <em>live experience.</em>
            </>
          )}
        </h1>
        <p>
          {onlySaved
            ? 'Your favourites, saved on this device.'
            : 'Discover concerts, comedy, workshops and more.'}
        </p>
        <form
          className="search"
          key={JSON.stringify([q, location])}
          onSubmit={search}
        >
          <label>
            <FiSearch />
            <input
              aria-label="Search events"
              name="q"
              type="search"
              placeholder="Search events or categories"
              defaultValue={q}
            />
          </label>
          <label>
            <FiMapPin />
            <input
              aria-label="Location"
              name="location"
              type="search"
              placeholder="Any location"
              defaultValue={location}
            />
          </label>
          <button className="btn">Search</button>
        </form>
      </section>
      <section id="events">
        <div className="pills">
          {['', ...categories].map((c) => {
            const Icon = !c
              ? FiGrid
              : Object.hasOwn(icons, c.toLowerCase())
                ? icons[c.toLowerCase()]
                : FiTag
            return (
              <button
                key={c}
                aria-pressed={category === c}
                onClick={() => change({ category: c })}
              >
                <Icon />
                {c || 'All events'}
              </button>
            )
          })}
        </div>
        <div className="between tools">
          <h2>
            {onlySaved
              ? 'Saved events'
              : date === 'past'
                ? 'Past events'
                : 'Upcoming events'}
          </h2>
          <div className="actions">
            <label>
              <FiCalendar />
              <select
                aria-label="Filter by date"
                value={date}
                onChange={(e) => change({ date: e.target.value })}
              >
                {onlySaved && <option value="all">All dates</option>}
                <option value="upcoming">Upcoming</option>
                <option value="today">Today</option>
                <option value="week">Next 7 days</option>
                <option value="past">Past events</option>
              </select>
            </label>
            <label>
              {sort === 'high' ? <FiArrowDown /> : <FiArrowUp />}
              <select
                aria-label="Sort by price"
                value={sort}
                onChange={(e) => change({ sort: e.target.value })}
              >
                <option value="">Sort by</option>
                <option value="low">Price ↑</option>
                <option value="high">Price ↓</option>
              </select>
            </label>
          </div>
        </div>
        {(q || location || category || get('date') || sort) && (
          <div className="summary">
            {[q, location, category].filter(Boolean).join(' · ')}{' '}
            <button className="link" onClick={clear}>
              Clear filters
            </button>
          </div>
        )}
        {archive && date === 'past' && (
          <p className="summary">
            No upcoming events are listed yet. Explore previous events below.
          </p>
        )}
        {error || !data ? (
          <State error={error} retry={retry} />
        ) : matches.length ? (
          <div className="cards">
            {matches.map((event) => (
              <Card key={event._id} event={event} saved={saved} now={now} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h3>
              {onlySaved && !events.length
                ? 'No saved events yet'
                : 'No matching events'}
            </h3>
            {onlySaved && !events.length ? (
              <Link className="link" to="/">
                Explore events
              </Link>
            ) : (
              <button className="link" onClick={events.length ? clear : retry}>
                {events.length ? 'Reset filters' : 'Refresh events'}
              </button>
            )}
          </div>
        )}
      </section>
    </>
  )
}
