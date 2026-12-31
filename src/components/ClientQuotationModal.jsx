import { useState } from "react";
import { createQuotationNumber, QUOTATION_STATUSES } from "../models/Quotation.js";

const makeForm = (quotation) => ({
  quotationNumber: quotation?.quotationNumber || createQuotationNumber(),
  eventId: quotation?.eventId || "",
  title: quotation?.title || "",
  description: quotation?.description || "",
  amount: quotation?.amount ?? "",
  validUntil: quotation?.validUntil || "",
  status: quotation?.status || "Open",
  notes: quotation?.notes || "",
});

export default function ClientQuotationModal({ client, events, quotation, onClose, onSave }) {
  const [form, setForm] = useState(() => makeForm(quotation));
  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    onSave({ ...form, id: quotation?.id, clientId: client.id, amount: Number(form.amount) || 0 });
  };

  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal wide-modal quotation-modal" onSubmit={submit} aria-labelledby="quotation-modal-title">
        <div className="modal-head">
          <div><h2 id="quotation-modal-title">{quotation ? "Edit quotation" : "Create quotation"}</h2><p className="modal-subtitle">For {client.name}</p></div>
          <button className="close" type="button" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="form-grid">
          <div className="field"><label htmlFor="quotation-number">Quotation ID</label><input id="quotation-number" className="control" value={form.quotationNumber} readOnly /></div>
          <div className="field"><label htmlFor="quotation-event">Event *</label><select id="quotation-event" className="control" value={form.eventId} onChange={update("eventId")} required><option value="">Select an event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}</select></div>
          <div className="field full"><label htmlFor="quotation-title">Quotation title *</label><input id="quotation-title" className="control" value={form.title} onChange={update("title")} required placeholder="e.g. Wedding event package" /></div>
          <div className="field full"><label htmlFor="quotation-description">Description</label><textarea id="quotation-description" className="control quotation-textarea" value={form.description} onChange={update("description")} rows="3" placeholder="Services or scope included in this quotation" /></div>
          <div className="field"><label htmlFor="quotation-amount">Quotation amount (₹) *</label><input id="quotation-amount" className="control" type="number" min="0.01" step="0.01" value={form.amount} onChange={update("amount")} required /></div>
          <div className="field"><label htmlFor="quotation-valid-until">Valid until</label><input id="quotation-valid-until" className="control" type="date" value={form.validUntil} onChange={update("validUntil")} /></div>
          <div className="field"><label htmlFor="quotation-status">Status</label><select id="quotation-status" className="control" value={form.status} onChange={update("status")}>{QUOTATION_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select></div>
          <div className="field full"><label htmlFor="quotation-notes">Notes</label><textarea id="quotation-notes" className="control quotation-textarea" value={form.notes} onChange={update("notes")} rows="3" placeholder="Internal or client notes" /></div>
        </div>
        <div className="modal-actions"><button className="secondary" type="button" onClick={onClose}>Cancel</button><button className="primary" type="submit">{quotation ? "Save changes" : "Save quotation"}</button></div>
      </form>
    </div>
  );
}
