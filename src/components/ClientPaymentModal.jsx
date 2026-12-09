import { useEffect, useMemo, useState } from "react";

const money = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
}).format(amount || 0);

const today = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

export default function ClientPaymentModal({ client, payment, events, payments, initialEventId, onClose, onSave }) {
  const [form, setForm] = useState({
    eventId: String(payment?.eventId || initialEventId || events[0]?.id || ""),
    amount: payment?.amount ?? "",
    date: payment?.date || today(),
    method: payment?.method || "UPI",
    reference: payment?.reference || "",
    notes: payment?.notes || "",
  });

  useEffect(() => {
    setForm({
      eventId: String(payment?.eventId || initialEventId || events[0]?.id || ""),
      amount: payment?.amount ?? "",
      date: payment?.date || today(),
      method: payment?.method || "UPI",
      reference: payment?.reference || "",
      notes: payment?.notes || "",
    });
  }, [client.id, events, initialEventId, payment]);

  const selectedEvent = events.find((event) => String(event.id) === String(form.eventId));
  const currentPending = useMemo(() => {
    if (!selectedEvent) return 0;
    const paid = payments
      .filter((item) => String(item.eventId) === String(selectedEvent.id) && String(item.id) !== String(payment?.id || ""))
      .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
    return Math.max((Number(selectedEvent.budget) || 0) - paid, 0);
  }, [payments, selectedEvent]);
  const amount = Number(form.amount) || 0;
  const remainingAfter = Math.max(currentPending - amount, 0);
  const exceedsBalance = amount > currentPending;

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    if (!selectedEvent || amount <= 0 || exceedsBalance) return;
    onSave({
      id: payment?.id,
      clientId: client.id,
      eventId: selectedEvent.id,
      amount,
      date: form.date,
      method: form.method,
      reference: form.reference.trim(),
      notes: form.notes.trim(),
    });
  };

  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal wide-modal" onSubmit={submit} aria-labelledby="client-payment-modal-title">
        <div className="modal-head"><div><h2 id="client-payment-modal-title">{payment ? "Edit payment" : "Record payment"}</h2><p className="modal-subtitle">{client.name}</p></div><button className="close" type="button" onClick={onClose} aria-label="Close">×</button></div>
        <div className="payment-balance-preview">
          <div><span>Pending now</span><strong>{money(currentPending)}</strong></div>
          <div className="balance-after"><span>Pending after this payment</span><strong>{money(remainingAfter)}</strong></div>
        </div>
        <div className="form-grid">
          <div className="field full"><label htmlFor="payment-event">Event *</label><select className="control" id="payment-event" value={form.eventId} onChange={update("eventId")} required>{events.map((event) => <option key={event.id} value={String(event.id)}>{event.name} · {money(event.budget)}</option>)}</select></div>
          <div className="field"><label htmlFor="payment-amount">Amount received (₹) *</label><input className="control" id="payment-amount" type="number" min="0.01" max={currentPending || undefined} step="0.01" value={form.amount} onChange={update("amount")} required /></div>
          <div className="field"><label htmlFor="payment-date">Payment date *</label><input className="control" id="payment-date" type="date" value={form.date} onChange={update("date")} required /></div>
          <div className="field"><label htmlFor="payment-method">Payment method</label><select className="control" id="payment-method" value={form.method} onChange={update("method")}><option>UPI</option><option>Bank transfer</option><option>Cash</option><option>Card</option><option>Cheque</option><option>Other</option></select></div>
          <div className="field"><label htmlFor="payment-reference">Transaction reference</label><input className="control" id="payment-reference" value={form.reference} onChange={update("reference")} /></div>
          <div className="field full"><label htmlFor="payment-notes">Notes</label><textarea className="control client-notes-input" id="payment-notes" rows="2" value={form.notes} onChange={update("notes")} /></div>
        </div>
        {exceedsBalance && <p className="payment-validation">Payment amount cannot be more than the pending balance.</p>}
        <div className="modal-actions"><button className="secondary" type="button" onClick={onClose}>Cancel</button><button className="primary" type="submit" disabled={!selectedEvent || amount <= 0 || exceedsBalance}>{payment ? "Save changes" : "Save payment"}</button></div>
      </form>
    </div>
  );
}
