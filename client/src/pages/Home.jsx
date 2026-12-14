import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/axios';
import { FaCalendarAlt, FaMapMarkerAlt, FaSearch, FaRegClock, FaTicketAlt, FaShieldAlt } from 'react-icons/fa';

const Home = () => {
    const [events, setEvents] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0); // bump to force a refetch (Retry button)

    useEffect(() => {
        const controller = new AbortController();

        const timeoutId = setTimeout(async () => {
            try {
                setLoading(true);
                setError('');
                const { data } = await api.get('/events', {
                    params: { search: search.trim() },
                    signal: controller.signal,
                });
                setEvents(data);
            } catch (err) {
                if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
                console.error('Error fetching events:', err);
                setError('Could not load events. Please try again.');
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }, 400); // 400ms debounce

        return () => {
            clearTimeout(timeoutId);
            controller.abort();
        };
    }, [search, reloadKey]);

    const scrollToEvents = (e) => {
        e.preventDefault();
        document.getElementById('events')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const features = [
        {
            icon: <FaRegClock />,
            title: 'Fast Booking',
            text: 'Secure your tickets instantly with our fast streamlined booking infrastructure built for speed.',
        },
        {
            icon: <FaTicketAlt />,
            title: 'Seamless Access',
            text: 'Download tickets instantly or manage them right from your personal dashboard with ease.',
        },
        {
            icon: <FaShieldAlt />,
            title: 'Secure Platform',
            text: 'All transactions and registrations are protected by modern security and 2FA OTP verification.',
        },
    ];

    return (
        <div className="flex flex-col min-h-screen">
            {/* Hero Section */}
            <section className="relative isolate overflow-hidden rounded-2xl sm:rounded-3xl bg-black text-white mb-8 sm:mb-10 shadow-2xl">
                {/* Fallback image (video load hone se pehle / reduced-motion pe dikhegi) */}
                <div className="absolute inset-0 -z-30 bg-[url('https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=1600&auto=format&fit=crop')] bg-cover bg-center" />

                {/* Background video */}
                <video
                    className="absolute inset-0 -z-20 h-full w-full object-cover opacity-50 motion-reduce:hidden"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    poster="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=1600&auto=format&fit=crop"
                    aria-hidden="true"
                >
                    <source src="/videos/hero.mp4" type="video/mp4" />
                </video>

                {/* Dark overlay */}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-black/30" />

                {/* Glow blobs */}
                <div className="pointer-events-none absolute -top-24 -left-24 -z-10 h-64 w-64 rounded-full bg-indigo-500/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 -right-24 -z-10 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl" />

                <div className="mx-auto flex max-w-3xl flex-col items-center px-5 py-10 text-center sm:px-10 sm:py-14 lg:py-16">
                    {/* Badge */}
                    <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                        Welcome to Eventora
                    </span>

                    {/* Heading */}
                    <h1 className="mb-4 text-3xl font-black leading-[1.1] tracking-tight drop-shadow-lg sm:text-4xl lg:text-5xl">
                        Find Your Next{' '}
                        <span className="bg-gradient-to-r from-indigo-300 via-fuchsia-300 to-amber-200 bg-clip-text text-transparent">
                            Unforgettable
                        </span>{' '}
                        Experience
                    </h1>

                    {/* Subtext */}
                    <p className="mb-6 max-w-xl text-sm font-light leading-relaxed text-gray-300 sm:text-base lg:text-lg">
                        Discover the best tech conferences, late-night music festivals, and
                        hands-on workshops happening in your area. Secure your spot today.
                    </p>

                    {/* CTA buttons */}
                    <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:gap-4">
                        <a
                            href="#events"
                            onClick={scrollToEvents}
                            className="w-full sm:w-auto rounded-full bg-white px-7 py-2.5 text-sm font-bold text-black shadow-lg transition hover:-translate-y-0.5 hover:bg-gray-100 hover:shadow-xl"
                        >
                            Browse Events
                        </a>
                        {/* TODO: point this to a real "How it works" section/page */}
                        <a
                            href="#events"
                            onClick={scrollToEvents}
                            className="w-full sm:w-auto rounded-full border border-white/30 bg-white/10 px-7 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
                        >
                            How it works
                        </a>
                    </div>
                </div>
            </section>

            {/* Why Choose Us / Features row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16 px-2">
                {features.map((feature, index) => (
                    <div
                        key={feature.title}
                        style={{ animationDelay: `${index * 150}ms` }}
                        className="group relative overflow-hidden bg-white p-8 rounded-2xl shadow-sm border border-gray-100
                       flex flex-col items-center text-center
                       animate-fade-up motion-reduce:animate-none
                       transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
                    >
                        <div className="w-16 h-16 bg-gray-900 text-white rounded-2xl flex items-center justify-center text-2xl mb-6 shadow-md shadow-gray-200/50
                            transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                            {feature.icon}
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                        <p className="text-gray-500 text-sm leading-relaxed">{feature.text}</p>

                        {/* Black line that grows along the bottom on hover */}
                        <span className="absolute bottom-0 left-0 h-1 w-full bg-gray-900 origin-left scale-x-0
                             transition-transform duration-500 ease-out group-hover:scale-x-100" />
                    </div>
                ))}
            </div>

            {/* Events header: title + search + count */}
            <div
                id="events"
                className="scroll-mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-8 px-2 pb-4 border-b border-gray-200"
            >
                <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 shrink-0">
                    Upcoming Events
                </h2>

                <div className="relative w-full md:flex-1 md:max-w-xl md:mx-6 group">
                    <FaSearch className="pointer-events-none absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 z-10 text-gray-400 text-base sm:text-lg group-focus-within:text-indigo-600 transition-colors" />

                    <input
                        type="text"
                        placeholder="Search events by title"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full h-12 sm:h-14 pl-11 sm:pl-14 pr-10 rounded-full bg-white text-gray-900 text-sm sm:text-base font-medium placeholder-gray-400 border border-gray-300 shadow-md hover:shadow-lg focus:shadow-lg focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all"
                    />

                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch('')}
                            aria-label="Clear search"
                            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 text-gray-400 hover:text-gray-700 text-lg leading-none"
                        >
                            ×
                        </button>
                    )}
                </div>

                <div
                    className="text-sm sm:text-base text-gray-500 font-medium shrink-0"
                    aria-live="polite"
                >
                    {loading
                        ? 'Searching...'
                        : `${events.length} ${events.length === 1 ? 'result' : 'results'} found`}
                </div>
            </div>

            {/* Events list */}
            {loading && events.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-2">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="h-96 rounded-xl bg-gray-100 animate-pulse" />
                    ))}
                </div>
            ) : error ? (
                <div className="text-center py-20">
                    <p className="text-lg text-red-600 mb-4">{error}</p>
                    <button
                        type="button"
                        onClick={() => setReloadKey((k) => k + 1)}
                        className="px-5 py-2 rounded-full bg-gray-900 text-white text-sm font-semibold hover:bg-gray-700 transition"
                    >
                        Retry
                    </button>
                </div>
            ) : events.length === 0 ? (
                <div className="text-center py-20 text-lg text-gray-500">
                    No events found matching your search.
                </div>
            ) : (
                <div
                    className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-2 transition-opacity ${loading ? 'opacity-50' : ''
                        }`}
                >
                    {events.map((event) => {
                        const soldOut = event.availableSeats <= 0;
                        const seatsPct =
                            event.totalSeats > 0
                                ? Math.round((event.availableSeats / event.totalSeats) * 100)
                                : 0;

                        return (
                            <article
                                key={event._id}
                                className="group bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition flex flex-col"
                            >
                                <div className="h-48 bg-gray-200 overflow-hidden relative">
                                    {event.image ? (
                                        <img
                                            src={event.image}
                                            alt={event.title}
                                            loading="lazy"
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-600 font-bold text-2xl">
                                            {event.category || 'Event'}
                                        </div>
                                    )}

                                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-bold shadow-sm">
                                        {event.ticketPrice === 0 ? (
                                            <span className="text-green-600">FREE</span>
                                        ) : (
                                            <span className="text-gray-900">₹{event.ticketPrice}</span>
                                        )}
                                    </div>

                                    {soldOut && (
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-extrabold tracking-widest">
                                            SOLD OUT
                                        </div>
                                    )}
                                </div>

                                <div className="p-6 flex-grow flex flex-col">
                                    <div className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                                        {event.category}
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-800 mb-3 line-clamp-2">
                                        {event.title}
                                    </h3>

                                    <div className="flex flex-col gap-2 mb-4 text-gray-600 text-sm">
                                        <div className="flex items-center gap-2">
                                            <FaCalendarAlt className="text-gray-400 shrink-0" />
                                            <span>
                                                {new Date(event.date).toLocaleDateString(undefined, {
                                                    weekday: 'long',
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric',
                                                })}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <FaMapMarkerAlt className="text-gray-400 shrink-0" />
                                            <span className="line-clamp-1">{event.location}</span>
                                        </div>
                                    </div>

                                    <div className="mt-auto">
                                        <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                                            <div
                                                className={`h-2 rounded-full ${seatsPct <= 20 ? 'bg-red-500' : 'bg-gray-700'
                                                    }`}
                                                style={{ width: `${seatsPct}%` }}
                                            />
                                        </div>
                                        <p className="text-xs text-gray-500 mb-4">
                                            {soldOut
                                                ? 'No seats left'
                                                : `${event.availableSeats} of ${event.totalSeats} seats remaining`}
                                        </p>
                                        <Link
                                            to={`/events/${event._id}`}
                                            className="block w-full text-center bg-gray-100 hover:bg-gray-900 hover:text-white text-gray-900 font-semibold py-2.5 rounded-lg transition"
                                        >
                                            View Details
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Footer Section */}
            <footer className="mt-auto pt-16 pb-8 border-t border-gray-200 text-center">
                <div className="flex justify-center items-center gap-2 mb-4">
                    <FaTicketAlt className="text-gray-800 text-2xl" />
                    <span className="text-xl font-bold text-gray-900">Eventora</span>
                </div>
                <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">
                    The simplest, most dynamic way to manage, discover, and host world-class events in your local city. Let's make memories together.
                </p>
                <div className="text-xs text-gray-400 font-medium uppercase tracking-wider">
                    &copy; {new Date().getFullYear()} Eventora Platform. All rights reserved.
                </div>
            </footer>
        </div>
    );
};

export default Home;