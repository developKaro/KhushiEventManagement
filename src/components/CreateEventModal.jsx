import { useEffect, useRef, useState } from "react";

const emptyForm = { name: "", clientId: "", type: "Wedding", date: "", venue: "", budget: 0, status: "Planning" };

export default function CreateEventModal({ open, event = null, clients, eventTypes = [], onClose, onSave }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setForm(event ? {
      ...emptyForm,
      ...event,
      clientId: String(event.clientId || ""),
      budget: Number(event.budget) || 0,
    } : emptyForm);
    setSaving(false);
    nameRef.current?.focus();
  }, [open, event]);

  useEffect(() => {
    const handleKey = (keyEvent) => { if (keyEvent.key === "Escape" && open) onClose(); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (submitEvent) => {
    submitEvent.preventDefault();
    setSaving(true);
    try {
      const saved = await onSave({ ...form, id: event?.id, budget: Number(form.budget) || 0 });
      if (saved) {
        setForm(emptyForm);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form className="modal" onSubmit={submit} aria-labelledby="modal-title">
        <div className="modal-head"><h2 id="modal-title">{event ? "Edit event" : "Create a new event"}</h2><button className="close" type="button" onClick={onClose} aria-label="Close">x</button></div>
        <div className="form-grid">
          <div className="field full"><label htmlFor="event-name">Event name</label><input ref={nameRef} id="event-name" className="control" name="name" value={form.name} onChange={update} required placeholder="e.g. Meera & Arjun's Wedding" /></div>
          <div className="field"><label htmlFor="event-client">Client</label><select id="event-client" className="control" name="clientId" value={form.clientId} onChange={update} required><option value="">Select a client</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></div>
          <div className="field"><label htmlFor="event-type">Event type</label><select id="event-type" className="control" name="type" value={form.type} onChange={update}>{!eventTypes.some((item) => item.name === form.type) && <option value={form.type}>{form.type}</option>}{eventTypes.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="event-date">Event date</label><input id="event-date" className="control" name="date" type="date" value={form.date} onChange={update} required /></div>
          <div className="field"><label htmlFor="event-venue">Venue / city</label><input id="event-venue" className="control" name="venue" value={form.venue} onChange={update} placeholder="Venue or location" /></div>
          <div className="field"><label htmlFor="event-budget">Total event cost (₹)</label><input id="event-budget" className="control" name="budget" type="number" min="0" value={form.budget} readOnly aria-describedby="event-budget-help" /><small id="event-budget-help" className="modal-subtitle">Updated automatically from confirmed quotations.</small></div>
          <div className="field"><label htmlFor="event-status">Status</label><select id="event-status" className="control" name="status" value={form.status} onChange={update}><option>Planning</option><option>Confirmed</option><option>Pending</option><option>Completed</option></select></div>
        </div>
        {!clients.length && <p className="auth-copy">Add a client first, then create an event.</p>}
        <div className="modal-actions"><button className="secondary" type="button" onClick={onClose}>Cancel</button><button className="primary" type="submit" disabled={!clients.length || saving}>{saving ? "Saving…" : event ? "Save changes" : "Save event"}</button></div>
      </form>
    </div>
  );
}

