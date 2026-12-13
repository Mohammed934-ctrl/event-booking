import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, Check, ChevronDown, Clock3, MapPin, Search, Sparkles, Ticket, X } from "lucide-react";
import { api, getErrorMessage } from "./lib/api";
import { useAuth } from "./lib/auth";
import { Button } from "./components/ui/button";
import { Card } from "./components/ui/card";
import { Input } from "./components/ui/input";
import AdminPage from "./pages/AdminPage";

type Event = {
  id: string; eventCode: string; name: string; venue: string;
  category: "CONCERT" | "CONFERENCE" | "SPORTS" | "THEATRE" | "OTHER";
  startsAt: string; ticketPrice: number; seatsAvailable: number;
};
type Booking = {
  id: string; tickets: number; totalPrice: number; bookedAt: string; status: "CONFIRMED" | "CANCELLED";
  event: Event;
};
const emptyFilters = { name: "", venue: "", category: "", minPrice: "", maxPrice: "" };
const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
const dateParts = (value: string) => ({ day: new Date(value).toLocaleDateString("en", { day: "2-digit" }), month: new Date(value).toLocaleDateString("en", { month: "short" }).toUpperCase(), full: new Date(value).toLocaleDateString("en", { weekday: "short", month: "long", day: "numeric" }), time: new Date(value).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }) });

function Header() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return <header className="site-header"><div className="shell nav-wrap">
    <Link to="/" className="brand"><span className="brand-mark"><Sparkles size={18} /></span><span>gather<span className="brand-dot">.</span></span></Link>
    <nav className="main-nav"><NavLink to="/">Discover</NavLink>{user && <NavLink to="/bookings">My bookings</NavLink>}{user?.role === "ADMIN" && <NavLink to="/admin">Manage events</NavLink>}</nav>
    <div className="nav-actions">{user ? <><span className="welcome">Hi, {user.name.split(" ")[0]}</span><Button variant="outline" size="sm" onClick={() => { signOut(); navigate("/"); }}>Sign out</Button></> : <><Link className="signin-link" to="/login">Sign in</Link><Button size="sm" onClick={() => navigate("/register")}>Join gather <ArrowRight size={15} /></Button></>}</div>
  </div></header>;
}

function Layout() {
  return <><Header /><Routes><Route path="/" element={<EventsPage />} /><Route path="/login" element={<AuthPage mode="login" />} /><Route path="/register" element={<AuthPage mode="register" />} /><Route path="/bookings" element={<Protected><BookingsPage /></Protected>} /><Route path="/admin" element={<Protected admin><AdminPage /></Protected>} /><Route path="*" element={<EventsPage />} /></Routes><footer className="site-footer"><div className="shell footer-inner"><span className="brand"><span className="brand-mark"><Sparkles size={15} /></span>gather<span className="brand-dot">.</span></span><span>Make room for a good time.</span><span>© {new Date().getFullYear()} Gather</span></div></footer></>;
}

function Protected({ children, admin = false }: { children: React.ReactNode; admin?: boolean }) {
  const { user } = useAuth();
  if (!user) return <AuthPage mode="login" />;
  if (admin && user.role !== "ADMIN") return <main className="shell status-wrap"><h2>Admin access only</h2><Link to="/">Back to events</Link></main>;
  return children;
}

function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [catalog, setCatalog] = useState<Event[]>([]);
  const [query, setQuery] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Event | null>(null);
  const [tickets, setTickets] = useState(1);
  const [notice, setNotice] = useState("");
  const { user } = useAuth();

  async function loadEvents(filters = query) {
    setLoading(true); setError("");
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value.trim()));
      const { data } = await api.get<{ events: Event[] }>(Object.keys(params).length ? "/events/search" : "/events", { params });
      setEvents(data.events);
      if (!Object.keys(params).length) setCatalog(data.events);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadEvents(emptyFilters); }, []);
  const categories = [...new Set(catalog.map((event) => event.category))].sort();
  const venues = [...new Set(catalog.map((event) => event.venue))].sort((a, b) => a.localeCompare(b));

  async function book(event: Event) {
    if (!user) { window.location.href = "/login"; return; }
    try {
      await api.post(`/events/${event.id}/book`, { tickets });
      setSelected(null); setNotice(`${tickets} ticket${tickets > 1 ? "s" : ""} reserved for ${event.name}.`);
      await loadEvents();
    } catch (err) { setNotice(getErrorMessage(err)); }
  }

  return <main>
    <section className="hero-section"><div className="shell hero-grid"><div className="hero-copy"><p className="eyebrow"><span className="eyebrow-line" /> GOOD THINGS HAPPEN TOGETHER</p><h1>Find your next<br /><em>gathering.</em></h1><p className="hero-lede">From nights that sing to ideas that spark — find a little something worth showing up for.</p><a className="hero-link" href="#events">Explore what’s on <ArrowRight size={16} /></a></div><div className="hero-art" aria-label="Abstract event poster illustration"><div className="sun-disc" /><div className="art-stamp">MAKE<br />A NIGHT<br />OF IT</div><div className="art-date">EST. EVERY GOOD PLAN</div><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-leaf"><span /><span /><span /></div></div></div><div className="hero-bottom shell"><span><strong>Small rooms, big memories.</strong> Find your people and make a plan.</span><span className="hero-note"><span className="note-dot" /> LOCAL EVENTS, GOOD ENERGY</span></div></section>
    <section className="events-section shell" id="events"><div className="section-heading"><div><p className="eyebrow">THE GOOD STUFF</p><h2>What’s happening</h2><p className="muted">A few good reasons to get out there.</p></div><div className="result-note"><span className="note-dot" /> {events.length} EVENTS TO EXPLORE</div></div>
      <form className="filter-bar" onSubmit={(e) => { e.preventDefault(); void loadEvents(query); }}><label className="search-field"><Search size={18} /><Input aria-label="Search event name" placeholder="Search by event name" value={query.name} onChange={(e) => setQuery({ ...query, name: e.target.value })} /></label><label className="select-field venue-select"><MapPin size={16} /><select aria-label="Venue" value={query.venue} onChange={(e) => setQuery({ ...query, venue: e.target.value })}><option value="">All venues</option>{venues.map((venue) => <option key={venue} value={venue}>{venue}</option>)}</select><ChevronDown size={15} /></label><label className="select-field"><select aria-label="Category" value={query.category} onChange={(e) => setQuery({ ...query, category: e.target.value })}><option value="">All categories</option>{categories.map((category) => <option key={category} value={category}>{category.toLowerCase()}</option>)}</select><ChevronDown size={15} /></label><Input className="price-input" type="number" min="0" aria-label="Minimum price" placeholder="Min ₹" value={query.minPrice} onChange={(e) => setQuery({ ...query, minPrice: e.target.value })} /><Input className="price-input" type="number" min="0" aria-label="Maximum price" placeholder="Max ₹" value={query.maxPrice} onChange={(e) => setQuery({ ...query, maxPrice: e.target.value })} /><Button type="submit" className="search-button"><Search size={16} /> Find events</Button></form>
      {notice && <div className="notice"><Check size={17} />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}
      {error && <div className="error-banner">{error}</div>}
      {loading ? <div className="loading-row">Finding the good stuff…</div> : events.length ? <div className="event-grid">{events.map((event, index) => <EventCard key={event.id} event={event} index={index} onBook={() => { setTickets(1); setSelected(event); }} />)}</div> : <div className="empty-state"><div className="empty-icon"><CalendarDays /></div><h3>Nothing on those dates yet</h3><p>Try another search — your next good plan is out there.</p><Button variant="outline" onClick={() => { setQuery(emptyFilters); void loadEvents(emptyFilters); }}>Clear filters</Button></div>}
    </section>
    {selected && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}><section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title"><button className="modal-close" onClick={() => setSelected(null)} aria-label="Close"><X /></button><p className="eyebrow">MAKE IT A PLAN</p><h2 id="booking-title">{selected.name}</h2><p className="muted">{dateParts(selected.startsAt).full} · {selected.venue}</p><div className="quantity-row"><div><strong>Tickets</strong><small>{selected.seatsAvailable} seats left · {money(selected.ticketPrice)} each</small></div><Input type="number" min="1" max={selected.seatsAvailable} value={tickets} onChange={(e) => setTickets(Number(e.target.value))} /></div><div className="total-row"><span>Total</span><strong>{money(selected.ticketPrice * tickets)}</strong></div><Button className="w-full" disabled={!user || tickets < 1 || tickets > selected.seatsAvailable} onClick={() => void book(selected)}>{user ? "Confirm booking" : "Sign in to book"}</Button>{!user && <Link className="modal-signin" to="/login">Sign in or create an account</Link>}</section></div>}
  </main>;
}

function EventCard({ event, index, onBook }: { event: Event; index: number; onBook: () => void }) {
  const date = dateParts(event.startsAt);
  return <Card className={`event-card card-tone-${index % 4}`}><div className="poster-band"><div className="poster-lines" /><div className="date-ticket"><span>{date.month}</span><strong>{date.day}</strong></div><span className="category-pill">{event.category.toLowerCase()}</span><div className="poster-number">0{(index % 9) + 1}</div></div><div className="event-content"><div className="event-date"><CalendarDays size={14} /> {date.full} <span>·</span> <Clock3 size={14} /> {date.time}</div><h3>{event.name}</h3><p className="event-venue"><MapPin size={15} /> {event.venue}</p><div className="event-card-footer"><div><strong className="price">{money(event.ticketPrice)}</strong><small>{event.seatsAvailable > 0 ? `${event.seatsAvailable} seats left` : "Sold out"}</small></div><Button size="sm" variant="accent" disabled={event.seatsAvailable < 1} onClick={onBook}>{event.seatsAvailable ? "Book a spot" : "Sold out"}<ArrowRight size={14} /></Button></div></div></Card>;
}

function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { signIn, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { if (isRegister) await register({ name, email, password }); else await signIn({ email, password }); navigate("/"); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }
  return <main className="auth-page shell"><div className="auth-aside"><p className="eyebrow">YOUR NEXT GOOD STORY</p><h1>{isRegister ? "Come on in." : "Good to see you."}</h1><p>Gather your people. Find the little moments that make a week feel like a life.</p><div className="auth-aside-mark"><Ticket size={30} /><span>GO OUT.<br />FEEL MORE.</span></div></div><Card className="auth-card"><p className="eyebrow">{isRegister ? "CREATE AN ACCOUNT" : "WELCOME BACK"}</p><h2>{isRegister ? "Join gather." : "Sign in."}</h2><p className="muted">{isRegister ? "Your next plan is just around the corner." : "Your saved plans are waiting."}</p>{error && <div className="error-banner">{error}</div>}<form onSubmit={(e) => void submit(e)} className="auth-form">{isRegister && <label>Your name<Input autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Alex Morgan" /></label>}<label>Email address<Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label><label>Password<Input type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 8 : 1} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label><Button type="submit" className="w-full" disabled={busy}>{busy ? "One moment…" : isRegister ? "Create account" : "Sign in"}<ArrowRight size={16} /></Button></form><p className="auth-switch">{isRegister ? "Already have an account?" : "New around here?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p></Card></main>;
}

function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  async function load() { try { const { data } = await api.get<{ bookings: Booking[] }>("/bookings/me"); setBookings(data.bookings.filter((booking) => booking.status === "CONFIRMED")); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  async function cancel(booking: Booking) { try { await api.post(`/bookings/${booking.id}/cancel`); setBookings((current) => current.filter((item) => item.id !== booking.id)); } catch (err) { setError(getErrorMessage(err)); } }
  return <main className="shell dashboard-page"><PageTitle kicker="YOUR PLANS" title="My bookings" copy="All the good things you’ve got coming up." />{error && <div className="error-banner">{error}</div>}{loading ? <div className="loading-row">Gathering your plans…</div> : bookings.length ? <div className="booking-list">{bookings.map((booking) => { const date = dateParts(booking.event.startsAt); const canCancel = booking.status === "CONFIRMED" && new Date(booking.event.startsAt) > new Date(); return <Card key={booking.id} className="booking-row"><div className="booking-date"><span>{date.month}</span><strong>{date.day}</strong></div><div className="booking-info"><span className={`status-pill ${booking.status.toLowerCase()}`}>{booking.status.toLowerCase()}</span><h3>{booking.event.name}</h3><p><MapPin size={14} /> {booking.event.venue} <span>·</span> {date.full} at {date.time}</p><small>{booking.tickets} ticket{booking.tickets === 1 ? "" : "s"} · {money(booking.totalPrice)}</small></div>{canCancel && <Button variant="outline" size="sm" onClick={() => void cancel(booking)}>Cancel booking</Button>}</Card>; })}</div> : <div className="empty-state"><div className="empty-icon"><Ticket /></div><h3>No plans on the calendar</h3><p>Find something that feels like you and book your first spot.</p><Link to="/" className="button-link">Explore events <ArrowRight size={16} /></Link></div>}</main>;
}

function PageTitle({ kicker, title, copy }: { kicker: string; title: string; copy: string }) {
  return <div className="page-title"><p className="eyebrow">{kicker}</p><h1>{title}</h1><p className="muted">{copy}</p></div>;
}

function App() { return <Layout />; }
export default App;
