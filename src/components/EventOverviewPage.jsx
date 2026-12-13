import { formatMoney } from "../utils/formatters.js";

const formatDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
  : "Date not set";

export default function EventOverviewPage({ event, client, payments, quotations, onBack }) {
  const totalCost = Number(event.budget) || 0;
  const totalPaid = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const pending = Math.max(totalCost - totalPaid, 0);
  const sortedPayments = [...payments].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const sortedQuotations = [...quotations].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

  return (
    <section className="event-overview-page">
      <div className="event-overview-heading">
        <div>
          <button className="text-btn" type="button" onClick={onBack}>← Back to dashboard</button>
          <div className="event-overview-title">
            <h1>{event.name}</h1>
            <span className={`event-overview-status ${event.status === "Completed" ? "completed" : ""}`}>{event.status}</span>
          </div>
          <p className="event-overview-subtitle">{event.type || "Event"} · {client?.name || event.client || "Client"}</p>
        </div>
      </div>

      <div className="event-overview-metrics" aria-label="Event financial overview">
        <div className="event-overview-metric"><span>Total event cost</span><strong>{formatMoney(totalCost)}</strong></div>
        <div className="event-overview-metric"><span>Amount received</span><strong>{formatMoney(totalPaid)}</strong></div>
        <div className="event-overview-metric"><span>Pending balance</span><strong>{formatMoney(pending)}</strong></div>
      </div>

      <section className="panel event-overview-section">
        <div className="panel-head"><div><div className="panel-title">Event details</div><div className="panel-sub">Event and client information</div></div></div>
        <div className="event-overview-details">
          <div className="event-overview-detail"><span>Client</span><strong>{client?.name || event.client || "—"}</strong></div>
          <div className="event-overview-detail"><span>Client type</span><strong>{client?.type || "—"}</strong></div>
          <div className="event-overview-detail"><span>Event type</span><strong>{event.type || "—"}</strong></div>
          <div className="event-overview-detail"><span>Event date</span><strong>{formatDate(event.date)}</strong></div>
          <div className="event-overview-detail"><span>Venue / city</span><strong>{event.venue || "—"}</strong></div>
          <div className="event-overview-detail"><span>Client email</span><strong>{client?.email || "—"}</strong></div>
          <div className="event-overview-detail"><span>Client phone</span><strong>{client?.phone || "—"}</strong></div>
          {client?.type === "Company" && <>
            <div className="event-overview-detail"><span>Company name</span><strong>{client.companyName || "—"}</strong></div>
            <div className="event-overview-detail"><span>GST details</span><strong>{client.gstDetails || "—"}</strong></div>
          </>}
        </div>
      </section>

      <section className="panel event-overview-section">
        <div className="panel-head"><div><div className="panel-title">Payments</div><div className="panel-sub">{payments.length} payment{payments.length === 1 ? "" : "s"} recorded</div></div></div>
        {sortedPayments.length ? (
          <div className="payment-table-wrap">
            <table className="payment-table">
              <thead><tr><th>Date</th><th>Amount received</th><th>Method</th><th>Reference</th><th>Notes</th></tr></thead>
              <tbody>{sortedPayments.map((payment) => (
                <tr key={payment.id}><td>{formatDate(payment.date)}</td><td className="payment-amount">{formatMoney(payment.amount)}</td><td>{payment.method || "—"}</td><td>{payment.reference || "—"}</td><td>{payment.notes || "—"}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="all-events-empty">No payments have been recorded for this event.</div>}
      </section>

      <section className="panel event-overview-section">
        <div className="panel-head"><div><div className="panel-title">Quotations</div><div className="panel-sub">{quotations.length} quotation{quotations.length === 1 ? "" : "s"} linked to this event</div></div></div>
        {sortedQuotations.length ? (
          <div className="payment-table-wrap">
            <table className="payment-table">
              <thead><tr><th>Quotation ID</th><th>Title</th><th>Amount</th><th>Status</th><th>Created</th></tr></thead>
              <tbody>{sortedQuotations.map((quotation) => (
                <tr key={quotation.id}><td>{quotation.quotationNumber}</td><td>{quotation.title}</td><td className="payment-amount">{formatMoney(quotation.amount)}</td><td><span className={`quotation-status status-${quotation.status.toLowerCase().replaceAll(" ", "-")}`}>{quotation.status}</span></td><td>{formatDate(String(quotation.createdAt || "").slice(0, 10))}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="all-events-empty">No quotations have been created for this event.</div>}
      </section>
    </section>
  );
}
