import { useState } from "react";

const today = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

export default function ClientEventModal({ client, event, eventTypes = [], onClose, onSave }) {
  const [form, setForm] = useState({
    name: event?.name || "",
    type: event?.type || "Wedding",
    date: event?.date || today(),
    venue: event?.venue || "",
    budget: event?.budget ?? 0,
    status: event?.status || "Planning",
  });

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const submit = (submitEvent) => {
    submitEvent.preventDefault();
    onSave({
      ...form,
      id: event?.id,
      client: client.name,
      clientId: client.id,
      budget: Number(form.budget) || 0,
    });
  };

  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal wide-modal" onSubmit={submit} aria-labelledby="client-event-modal-title">
        <div className="modal-head"><div><h2 id="client-event-modal-title">{event ? "Edit event" : "Add event"}</h2><p className="modal-subtitle">For {client.name}</p></div><button className="close" type="button" onClick={onClose} aria-label="Close">×</button></div>
        <div className="form-grid">
          <div className="field full"><label htmlFor="client-event-name">Event name *</label><input className="control" id="client-event-name" value={form.name} onChange={update("name")} required autoFocus placeholder="e.g. Wedding reception" /></div>
          <div className="field"><label htmlFor="client-event-type">Event type</label><select className="control" id="client-event-type" value={form.type} onChange={update("type")}>{!eventTypes.some((item) => item.name === form.type) && <option value={form.type}>{form.type}</option>}{eventTypes.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="client-event-date">Event date *</label><input className="control" id="client-event-date" type="date" value={form.date} onChange={update("date")} required /></div>
          <div className="field"><label htmlFor="client-event-venue">Venue / city</label><input className="control" id="client-event-venue" value={form.venue} onChange={update("venue")} /></div>
          <div className="field"><label htmlFor="client-event-cost">Total event cost (₹)</label><input className="control" id="client-event-cost" type="number" min="0" step="0.01" value={form.budget} readOnly aria-describedby="client-event-cost-help" /><small id="client-event-cost-help" className="modal-subtitle">Updated automatically from confirmed quotations.</small></div>
          <div className="field"><label htmlFor="client-event-status">Status</label><select className="control" id="client-event-status" value={form.status} onChange={update("status")}><option>Planning</option><option>Confirmed</option><option>Pending</option><option>Completed</option></select></div>
        </div>
        <div className="modal-actions"><button className="secondary" type="button" onClick={onClose}>Cancel</button><button className="primary" type="submit">{event ? "Save changes" : "Save event"}</button></div>
      </form>
    </div>
  );
}
