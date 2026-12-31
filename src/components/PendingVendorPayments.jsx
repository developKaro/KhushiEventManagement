import { formatMoneyExact as formatMoney } from "../utils/formatters.js";

export default function PendingVendorPayments({ vendors, events, eventVendors, expenses, onOpenEvent, onViewVendors }) {
  const vendorById = new Map(vendors.map((vendor) => [String(vendor.id), vendor]));
  const eventById = new Map(events.map((event) => [String(event.id), event]));
  const paidByAssignment = new Map();
  for (const expense of expenses) {
    if (!expense.eventVendorId) continue;
    const key = String(expense.eventVendorId);
    paidByAssignment.set(key, (paidByAssignment.get(key) || 0) + (Number(expense.amount) || 0));
  }
  const pending = eventVendors.map((link) => {
    const agreed = Number(link.agreedCost) || 0;
    const paid = paidByAssignment.get(String(link.id)) || 0;
    return { link, agreed, paid, due: Math.max(agreed - paid, 0),
      vendor: vendorById.get(String(link.vendorId)), event: eventById.get(String(link.eventId)) };
  }).filter((item) => item.due > 0).sort((a, b) => b.due - a.due);
  const total = pending.reduce((sum, item) => sum + item.due, 0);

  return <section className="panel pending-vendors-panel">
    <div className="panel-head">
      <div><div className="panel-title">Pending vendor payments</div><div className="panel-sub">{pending.length} event assignment{pending.length === 1 ? "" : "s"} with a balance</div></div>
      <button type="button" className="text-btn" onClick={onViewVendors}>View vendors</button>
    </div>
    <div className="pending-vendors-total"><span>Total pending</span><strong>{formatMoney(total)}</strong></div>
    {pending.length ? <div className="pending-vendors-list">
      {pending.map(({ link, vendor, event, agreed, paid, due }) => <div className="pending-vendor-row" key={link.id}>
        <div className="pending-vendor-info"><strong>{vendor?.name || "Vendor"}</strong>
          {event ? <button type="button" className="pending-event-link" onClick={() => onOpenEvent(event.id)}>{event.name}</button> : <span>Event unavailable</span>}
          <small>Agreed {formatMoney(agreed)} · Paid {formatMoney(paid)}</small>
        </div>
        <strong className="pending-vendor-amount">{formatMoney(due)}</strong>
      </div>)}
    </div> : <div className="empty">No pending vendor payments.</div>}
  </section>;
}
