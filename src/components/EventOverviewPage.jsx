import { useState } from "react";
import { formatMoney } from "../utils/formatters.js";

const formatDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
  : "Date not set";

export default function EventOverviewPage({ event, client, payments, expenses, quotations, onBack, onEdit }) {
  const [activeTab, setActiveTab] = useState("Overview");
  const totalCost = Number(event.budget) || 0;
  const totalPaid = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const totalExpenses = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const pending = Math.max(totalCost - totalPaid, 0);
  const estimatedProfit = totalCost - totalExpenses;
  const cashProfit = totalPaid - totalExpenses;
  const formatAmount = (value) => Number(value) === 0 ? "₹0" : formatMoney(value);
  const sortedPayments = [...payments].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const sortedQuotations = [...quotations].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

  const tabs = [
    { name: "Overview", count: null },
    { name: "Payments", count: payments.length },
    { name: "Quotations", count: quotations.length },
  ];

  return (
    <section className="client-details-page event-overview-page">
      <div className="client-details-heading">
        <button className="secondary back-to-clients" type="button" onClick={onBack}>← Back to events</button>
        <div className="client-details-title-row">
          <div><div className="eyebrow">Event overview</div><h1>{event.name}</h1></div>
          <div className="top-actions"><button className="secondary" type="button" onClick={onEdit}>Edit event</button><span className={`event-status-badge ${(event.status || "Planning").toLowerCase().replaceAll(" ", "-")}`}>{event.status || "Planning"}</span></div>
        </div>
      </div>

      <section className="detail-summary-grid" aria-label="Event financial summary">
        <div className="detail-summary-card"><span>Approved quotation total</span><strong>{formatMoney(totalCost)}</strong></div>
        <div className="detail-summary-card"><span>Amount received</span><strong>{formatAmount(totalPaid)}</strong></div>
        <div className="detail-summary-card pending-summary"><span>Pending amount</span><strong>{formatAmount(pending)}</strong></div>
        <div className="detail-summary-card"><span>Recorded expenses</span><strong>{formatAmount(totalExpenses)}</strong></div>
        <div className="detail-summary-card"><span>Estimated event profit</span><strong>{formatAmount(estimatedProfit)}</strong></div>
        <div className="detail-summary-card"><span>Cash profit to date</span><strong>{formatAmount(cashProfit)}</strong></div>
      </section>
      <p className="modal-subtitle">Estimated profit = approved quotation total − recorded expenses. Cash profit to date = payments received − recorded expenses.</p>

      <section className="panel client-tabs-panel">
        <div className="client-tab-list" role="tablist" aria-label="Event records">
          {tabs.map(({ name, count }) => (
            <button
              key={name}
              id={`event-tab-${name.toLowerCase()}`}
              className={`client-tab ${activeTab === name ? "active" : ""}`}
              role="tab"
              aria-selected={activeTab === name}
              aria-controls={`event-panel-${name.toLowerCase()}`}
              onClick={() => setActiveTab(name)}
            >
              {name}
              {count !== null && <span>{count}</span>}
            </button>
          ))}
        </div>

        {activeTab === "Overview" ? (
          <div id="event-panel-overview" className="client-tab-content" role="tabpanel" aria-labelledby="event-tab-overview">
            <div className="client-tab-heading"><div><h2>Event and client details</h2><p>Key information and contacts linked to this event.</p></div></div>
            <div className="client-profile-panel event-profile-panel">
              <div className="client-profile-top"><div><div className="panel-title">{event.name}</div><div className="panel-sub">{event.type || "Event"} · {formatDate(event.date)}</div></div><span className={`event-status-badge ${(event.status || "Planning").toLowerCase().replaceAll(" ", "-")}`}>{event.status || "Planning"}</span></div>
              <div className="client-info-grid">
                <div className="client-info-item"><span>Client</span><strong>{client?.name || event.client || "Not linked"}</strong></div>
                <div className="client-info-item"><span>Client type</span><strong>{client?.type || "Not provided"}</strong></div>
                <div className="client-info-item"><span>Event type</span><strong>{event.type || "Not provided"}</strong></div>
                <div className="client-info-item"><span>Event date</span><strong>{formatDate(event.date)}</strong></div>
                <div className="client-info-item"><span>Venue / city</span><strong>{event.venue || "Not provided"}</strong></div>
                <div className="client-info-item"><span>Client phone</span><strong>{client?.phone || "Not provided"}</strong></div>
                <div className="client-info-item"><span>Client email</span><strong>{client?.email || "Not provided"}</strong></div>
                {client?.type === "Company" && <>
                  <div className="client-info-item"><span>Company name</span><strong>{client.companyName || client.name}</strong></div>
                  <div className="client-info-item"><span>GST details</span><strong>{client.gstDetails || "Not provided"}</strong></div>
                </>}
                {client?.notes && <div className="client-info-item client-info-notes"><span>Client notes</span><strong>{client.notes}</strong></div>}
              </div>
            </div>
          </div>
        ) : activeTab === "Payments" ? (
          <div id="event-panel-payments" className="client-tab-content" role="tabpanel" aria-labelledby="event-tab-payments">
            <div className="client-tab-heading"><div><h2>Payments</h2><p>Payments received for this event.</p></div></div>
            {sortedPayments.length ? (
              <div className="payment-table-wrap">
                <table className="payment-table">
                  <thead><tr><th>Date</th><th>Amount received</th><th>Method</th><th>Reference</th><th>Notes</th></tr></thead>
                  <tbody>{sortedPayments.map((payment) => (
                    <tr key={payment.id}><td>{formatDate(payment.date)}</td><td className="payment-amount">{formatMoney(payment.amount)}</td><td>{payment.method || "—"}</td><td>{payment.reference || "—"}</td><td>{payment.notes || "—"}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <div className="empty detail-empty">No payments have been recorded for this event.</div>}
          </div>
        ) : (
          <div id="event-panel-quotations" className="client-tab-content" role="tabpanel" aria-labelledby="event-tab-quotations">
            <div className="client-tab-heading"><div><h2>Quotations</h2><p>Quotations associated with this event.</p></div></div>
            {sortedQuotations.length ? (
              <div className="payment-table-wrap">
                <table className="payment-table quotation-table">
                  <thead><tr><th>Quotation ID</th><th>Title</th><th>Amount</th><th>Status</th><th>Valid until</th></tr></thead>
                  <tbody>{sortedQuotations.map((quotation) => (
                    <tr key={quotation.id}>
                      <td>{quotation.quotationNumber}</td><td>{quotation.title}</td><td className="payment-amount">{formatMoney(quotation.amount)}</td>
                      <td><span className={`quotation-status status-${quotation.status.toLowerCase().replaceAll(" ", "-")}`}>{quotation.status}</span></td>
                      <td>{quotation.validUntil ? formatDate(quotation.validUntil) : "—"}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <div className="empty detail-empty">No quotations have been created for this event.</div>}
          </div>
        )}
      </section>
    </section>
  );
}
