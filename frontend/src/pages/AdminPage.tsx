import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Check, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import { api, getErrorMessage } from "../lib/api";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";

type EventCategory = "CONCERT" | "CONFERENCE" | "SPORTS" | "THEATRE" | "OTHER";
type Event = {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
};
type EventForm = {
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: string;
  seatsAvailable: string;
};
type Dialog = { type: "edit" | "seats" | "delete"; event: Event } | null;
type ToastMessage = { text: string; tone: "success" | "error" };

const categories: EventCategory[] = ["CONCERT", "CONFERENCE", "SPORTS", "THEATRE", "OTHER"];
const blankForm: EventForm = { name: "", venue: "", category: "CONCERT", startsAt: "", ticketPrice: "", seatsAvailable: "" };
const currency = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
const formatDate = (value: string) => new Date(value).toLocaleDateString("en", { weekday: "short", month: "long", day: "numeric" });
const nextLocalMinute = () => {
  const date = new Date(Date.now() + 60_000);
  date.setSeconds(0, 0);
  return toLocalDateTime(date.toISOString());
};
const toLocalDateTime = (value: string) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

function toForm(event: Event): EventForm {
  return {
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toLocalDateTime(event.startsAt),
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: String(event.seatsAvailable),
  };
}

function generatedEventCode(form: EventForm, suffix: string) {
  const year = form.startsAt ? new Date(form.startsAt).getFullYear() : new Date().getFullYear();
  const name = (form.name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 26).replace(/-$/g, "")) || "event";
  return `${form.category.toLowerCase()}-${year}-${name}-${suffix}`;
}

export default function AdminPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [form, setForm] = useState<EventForm>(blankForm);
  const [editForm, setEditForm] = useState<EventForm>(blankForm);
  const [codeSuffix, setCodeSuffix] = useState(() => crypto.randomUUID().slice(0, 6));
  const [dialog, setDialog] = useState<Dialog>(null);
  const [seatCount, setSeatCount] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadEvents() {
    try {
      const { data } = await api.get<{ events: Event[] }>("/events");
      setEvents(data.events);
    } catch (error) {
      showToast(getErrorMessage(error), "error");
    }
  }

  useEffect(() => { void loadEvents(); }, []);
  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function showToast(text: string, tone: ToastMessage["tone"] = "success") {
    setToast({ text, tone });
  }

  function openEdit(event: Event) {
    setEditForm(toForm(event));
    setDialog({ type: "edit", event });
  }

  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (new Date(form.startsAt).getTime() <= Date.now()) {
      showToast("Event start date and time must be in the future. Choose a later time.", "error");
      return;
    }
    setSaving(true);
    try {
      await api.post("/events", { ...toPayload(form), eventCode: generatedEventCode(form, codeSuffix) });
      setForm(blankForm);
      setCodeSuffix(crypto.randomUUID().slice(0, 6));
      showToast("Event created.");
      await loadEvents();
    } catch (error) {
      showToast(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function updateEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || dialog.type !== "edit") return;
    setSaving(true);
    try {
      await api.patch(`/events/${dialog.event.id}`, toPayload(editForm));
      setDialog(null);
      setEditForm(blankForm);
      showToast("Event updated.");
      await loadEvents();
    } catch (error) {
      showToast(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function addSeats(event: EventFormEvent) {
    const amount = Number(seatCount);
    if (!Number.isInteger(amount) || amount < 1) return;
    setSaving(true);
    try {
      await api.patch(`/events/${event.id}`, { seatsAvailable: event.seatsAvailable + amount });
      setDialog(null);
      setSeatCount("");
      showToast(`${amount} seat${amount === 1 ? "" : "s"} added.`);
      await loadEvents();
    } catch (error) {
      showToast(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent(event: Event) {
    setSaving(true);
    try {
      await api.delete(`/events/${event.id}`);
      setDialog(null);
      showToast("Event deleted.");
      await loadEvents();
    } catch (error) {
      setDialog(null);
      showToast(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  return <main className="shell dashboard-page">
    <div className="page-title"><p className="eyebrow">HOST TOGETHER</p><h1>Event desk</h1><p className="muted">Put a good plan on the calendar.</p></div>
    <div className="admin-grid">
      <Card className="admin-form-card"><p className="eyebrow">NEW LISTING</p><h2>Create an event</h2>
        <form onSubmit={(event) => void createEvent(event)} className="admin-form">
          <div className="generated-code"><span>Generated event code</span><code>{generatedEventCode(form, codeSuffix)}</code><small>Created from category, start year, and event name.</small></div>
          <EventFields form={form} setForm={setForm} creating />
          <Button type="submit" disabled={saving}>Publish event <ArrowRight size={16} /></Button>
        </form>
      </Card>
      <section className="admin-events"><p className="eyebrow">UPCOMING</p><h2>Your events</h2>
        {events.map((event) => <Card key={event.id} className="admin-event-row"><div className="admin-event-details"><span className="category-pill">{event.category.toLowerCase()}</span><h3>{event.name}</h3><p>{event.venue} · {formatDate(event.startsAt)}</p><small>{event.seatsAvailable} seats · {currency(event.ticketPrice)}</small></div>
          <div className="admin-controls"><Button variant="outline" size="sm" onClick={() => openEdit(event)}><Pencil size={14} /> Edit</Button><Button variant="outline" size="sm" onClick={() => { setSeatCount(""); setDialog({ type: "seats", event }); }}><Users size={15} /> Add seats</Button><Button variant="ghost" size="sm" onClick={() => setDialog({ type: "delete", event })}><Trash2 size={15} /> Delete</Button></div>
        </Card>)}
        {!events.length && <p className="admin-empty">No upcoming events yet.</p>}
      </section>
    </div>

    {dialog && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialog(null); }}>
      {dialog.type === "edit" && <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-event-title"><button className="modal-close" onClick={() => setDialog(null)} aria-label="Close"><X /></button><p className="eyebrow">EVENT DETAILS</p><h2 id="edit-event-title">Edit event</h2><p className="generated-code compact"><span>Event code</span><code>{dialog.event.eventCode}</code></p><form className="admin-form" onSubmit={(event) => void updateEvent(event)}><EventFields form={editForm} setForm={setEditForm} /><div className="dialog-actions"><Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button></div></form></section>}
      {dialog.type === "seats" && <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="add-seats-title"><button className="modal-close" onClick={() => setDialog(null)} aria-label="Close"><X /></button><p className="eyebrow">UPDATE CAPACITY</p><h2 id="add-seats-title">Add seats</h2><p className="muted">{dialog.event.name} currently has {dialog.event.seatsAvailable} available seats.</p><form className="admin-form" onSubmit={(event) => { event.preventDefault(); void addSeats(dialog.event); }}><label>Seats to add<Input type="number" min="1" step="1" required autoFocus value={seatCount} onChange={(event) => setSeatCount(event.target.value)} /></label><div className="dialog-actions"><Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit" disabled={saving}><Plus size={15} /> Add seats</Button></div></form></section>}
      {dialog.type === "delete" && <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-event-title"><button className="modal-close" onClick={() => setDialog(null)} aria-label="Close"><X /></button><p className="eyebrow">REMOVE LISTING</p><h2 id="delete-event-title">Delete this event?</h2><p className="muted">Delete “{dialog.event.name}” from the event list?</p><div className="dialog-actions"><Button variant="outline" onClick={() => setDialog(null)}>Keep event</Button><Button variant="accent" disabled={saving} onClick={() => void deleteEvent(dialog.event)}>{saving ? "Deleting…" : "Delete event"}</Button></div></section>}
    </div>}
    {toast && <div className={`toast toast-${toast.tone}`} role={toast.tone === "error" ? "alert" : "status"}><span className="toast-icon">{toast.tone === "success" ? <Check size={17} /> : <X size={17} />}</span><span>{toast.text}</span><button onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={16} /></button></div>}
  </main>;
}

type EventFormEvent = Event;
function toPayload(form: EventForm) {
  return { ...form, startsAt: new Date(form.startsAt).toISOString(), ticketPrice: Number(form.ticketPrice), seatsAvailable: Number(form.seatsAvailable) };
}

function EventFields({ form, setForm, creating = false }: { form: EventForm; setForm: (form: EventForm) => void; creating?: boolean }) {
  const startIsPast = creating && Boolean(form.startsAt) && new Date(form.startsAt).getTime() <= Date.now();
  return <>
    <label>Event name<Input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
    <label>Venue<Input required value={form.venue} onChange={(event) => setForm({ ...form, venue: event.target.value })} /></label>
    <label>Category<select required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as EventCategory })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
    <label>Start date &amp; time<Input type="datetime-local" required min={creating ? nextLocalMinute() : undefined} value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} />{creating && <small className={startIsPast ? "field-error" : ""}>{startIsPast ? "Event start date and time must be in the future. Choose a later time." : "Choose a future date and time."}</small>}</label>
    <div className="form-pair"><label>Ticket price (₹)<Input type="number" min="1" step="1" required value={form.ticketPrice} onChange={(event) => setForm({ ...form, ticketPrice: event.target.value })} /></label><label>{creating ? "Available seats" : "Seats available"}<Input type="number" min="0" step="1" required value={form.seatsAvailable} onChange={(event) => setForm({ ...form, seatsAvailable: event.target.value })} /></label></div>
  </>;
}
