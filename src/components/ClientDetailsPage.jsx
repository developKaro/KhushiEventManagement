import { useMemo, useState } from "react";
import ClientEventModal from "./ClientEventModal.jsx";
import ClientPaymentModal from "./ClientPaymentModal.jsx";
import ClientQuotationModal from "./ClientQuotationModal.jsx";
import ClientQuotationDetails from "./ClientQuotationDetails.jsx";

const money = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
}).format(amount || 0);

const formatDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  : "Date not set";

const belongsToClient = (event, client) => {
  if (event.clientId) return String(event.clientId) === String(client.id);
  const eventClient = (event.client || "").trim().toLowerCase();
  return eventClient === (client.name || "").trim().toLowerCase()
    || (client.companyName && eventClient === client.companyName.trim().toLowerCase());
};

export default function ClientDetailsPage({
  client,
  events,
  payments,
  eventTypes = [],
  quotations = [],
  onSaveQuotation,
  onLoadQuotationAudit,
  onBack,
  onEdit,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddPayment,
  onUpdatePayment,
  onDeletePayment,
}) {
  const [activeTab, setActiveTab] = useState("Events");
  const [showEventModal, setShowEventModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentEventId, setPaymentEventId] = useState("");
  const [editingEvent, setEditingEvent] = useState(null);
  const [editingPayment, setEditingPayment] = useState(null);
  const [showQuotationModal, setShowQuotationModal] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState(null);
  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const [quotationAudit, setQuotationAudit] = useState([]);

  const clientEvents = useMemo(
    () => events.filter((event) => belongsToClient(event, client)),
    [events, client],
  );
  const eventIds = useMemo(() => new Set(clientEvents.map((event) => String(event.id))), [clientEvents]);
  const clientPayments = useMemo(
    () => payments.filter((payment) => (
      String(payment.clientId || "") === String(client.id)
      || eventIds.has(String(payment.eventId))
    )),
    [payments, client.id, eventIds],
  );
  const clientQuotations = quotations;
  const totalCost = clientEvents.reduce((sum, event) => sum + (Number(event.budget) || 0), 0);
  const totalPaid = clientPayments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const pending = Math.max(totalCost - totalPaid, 0);

  const openPayment = (eventId = "") => {
    setPaymentEventId(String(eventId || ""));
    setShowPaymentModal(true);
  };

  const saveEvent = async (eventData) => {
    const saved = eventData.id ? await onUpdateEvent(eventData) : await onAddEvent(eventData);
    if (saved) { setShowEventModal(false); setEditingEvent(null); }
  };

  const savePayment = async (paymentData) => {
    const saved = paymentData.id ? await onUpdatePayment(paymentData) : await onAddPayment(paymentData);
    if (saved) { setShowPaymentModal(false); setEditingPayment(null); setActiveTab("Payments"); }
  };

  const viewQuotation = async (quotation) => {
    setSelectedQuotation(quotation);
    setQuotationAudit(await onLoadQuotationAudit(quotation.id));
  };

  const saveQuotation = async (data) => {
    const saved = await onSaveQuotation({ ...data, clientId: client.id });
    if (saved) {
      setShowQuotationModal(false);
      setEditingQuotation(null);
      setSelectedQuotation(saved);
      setQuotationAudit(await onLoadQuotationAudit(saved.id));
    }
  };

  const editQuotation = (quotation) => {
    setEditingQuotation(quotation);
    setSelectedQuotation(null);
    setShowQuotationModal(true);
  };

  const editPayment = (payment) => {
    setEditingPayment(payment);
    setPaymentEventId(String(payment.eventId));
    setShowPaymentModal(true);
  };

  const activeQuotation = selectedQuotation && (clientQuotations.find((item) => String(item.id) === String(selectedQuotation.id)) || selectedQuotation);
  if (activeQuotation && !showQuotationModal) {
    return <ClientQuotationDetails
      client={client}
      event={clientEvents.find((item) => String(item.id) === String(activeQuotation.eventId))}
      quotation={activeQuotation}
      audit={quotationAudit}
      onBack={() => { setSelectedQuotation(null); setQuotationAudit([]); setActiveTab("Quotations"); }}
      onEdit={() => editQuotation(activeQuotation)}
    />;
  }

  return (
    <section className="client-details-page">
      <div className="client-details-heading">
        <button className="secondary back-to-clients" onClick={onBack}>← Back to clients</button>
        <div className="client-details-title-row">
          <div>
            <div className="eyebrow">Client profile</div>
            <h1>{client.name}</h1>
          </div>
          <button className="secondary" onClick={() => onEdit(client)}>Edit client</button>
        </div>
      </div>

      <section className="panel client-profile-panel">
        <div className="client-profile-top">
          <div>
            <div className="panel-title">Client details</div>
            <div className="panel-sub">{client.type || "Individual"} client</div>
          </div>
          <span className={`client-status ${(client.status || "Active").toLowerCase()}`}>{client.status || "Active"}</span>
        </div>
        <div className="client-info-grid">
          {client.type === "Company" && <>
            <div className="client-info-item"><span>Company Name</span><strong>{client.companyName || client.name}</strong></div>
            <div className="client-info-item"><span>GST details</span><strong>{client.gstDetails || "Not provided"}</strong></div>
          </>}
          <div className="client-info-item"><span>Phone</span><strong>{client.phone || "Not provided"}</strong></div>
          <div className="client-info-item"><span>Email</span><strong>{client.email || "Not provided"}</strong></div>
          <div className="client-info-item"><span>Source</span><strong>{client.source || "Not provided"}</strong></div>
          <div className="client-info-item client-info-notes"><span>Notes</span><strong>{client.notes || "No notes added"}</strong></div>
        </div>
      </section>

      <section className="detail-summary-grid" aria-label="Client event balance">
        <div className="detail-summary-card"><span>Total event cost</span><strong>{money(totalCost)}</strong></div>
        <div className="detail-summary-card"><span>Total paid</span><strong>{money(totalPaid)}</strong></div>
        <div className="detail-summary-card pending-summary"><span>Pending amount</span><strong>{money(pending)}</strong></div>
      </section>

      <section className="panel client-tabs-panel">
        <div className="client-tab-list" role="tablist" aria-label="Client records">
          {["Events", "Payments", "Quotations"].map((tab) => (
            <button
              key={tab}
              id={`client-tab-${tab.toLowerCase()}`}
              className={`client-tab ${activeTab === tab ? "active" : ""}`}
              role="tab"
              aria-selected={activeTab === tab}
              aria-controls={`client-panel-${tab.toLowerCase()}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
              <span>{tab === "Events" ? clientEvents.length : tab === "Payments" ? clientPayments.length : clientQuotations.length}</span>
            </button>
          ))}
        </div>

        {activeTab === "Events" ? (
          <div id="client-panel-events" className="client-tab-content" role="tabpanel" aria-labelledby="client-tab-events">
            <div className="client-tab-heading">
              <div><h2>Events</h2><p>Events and balances linked to this client.</p></div>
              <button className="primary" onClick={() => { setEditingEvent(null); setShowEventModal(true); }}><span className="plus">+</span>Add event</button>
            </div>
            {clientEvents.length === 0 ? (
              <div className="empty detail-empty">No events linked to this client yet.</div>
            ) : (
              <div className="client-event-list">
                {clientEvents.map((event) => {
                  const paid = clientPayments
                    .filter((payment) => String(payment.eventId) === String(event.id))
                    .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
                  const cost = Number(event.budget) || 0;
                  return (
                    <article className="client-event-card" key={event.id}>
                      <div className="client-event-card-heading">
                        <div><h3>{event.name}</h3><p>{formatDate(event.date)}{event.venue ? ` · ${event.venue}` : ""}</p></div>
                        <span className={`event-status-badge ${(event.status || "Planning").toLowerCase().replaceAll(" ", "-")}`}>{event.status || "Planning"}</span>
                      </div>
                      <div className="client-event-finances">
                        <div><span>Event cost</span><strong>{money(cost)}</strong></div>
                        <div><span>Paid</span><strong>{money(paid)}</strong></div>
                        <div><span>Pending</span><strong className="pending-text">{money(Math.max(cost - paid, 0))}</strong></div>
                      </div>
                      <div className="client-event-card-actions">
                        <span>{event.type || "Event"}</span>
                        <div className="record-actions"><button className="client-action" onClick={() => { setEditingEvent(event); setShowEventModal(true); }}>Edit event</button><button className="client-action danger-action" onClick={() => { if (window.confirm("Delete this event and its payments? This cannot be undone.")) onDeleteEvent(event); }}>Delete</button><button className="client-action" onClick={() => openPayment(event.id)}>Add payment</button></div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === "Payments" ? (
          <div id="client-panel-payments" className="client-tab-content" role="tabpanel" aria-labelledby="client-tab-payments">
            <div className="client-tab-heading">
              <div><h2>Payments</h2><p>Payments received and the remaining client balance.</p></div>
              <button className="primary" onClick={() => openPayment()} disabled={clientEvents.length === 0}><span className="plus">+</span>Add payment</button>
            </div>
            {clientPayments.length === 0 ? (
              <div className="empty detail-empty">{clientEvents.length ? "No payments recorded yet." : "Add an event before recording a payment."}</div>
            ) : (
              <div className="payment-table-wrap">
                <table className="payment-table">
                  <thead><tr><th>Date</th><th>Event</th><th>Method</th><th>Reference</th><th>Amount</th><th>Actions</th></tr></thead>
                  <tbody>{[...clientPayments].sort((a, b) => (b.date || "").localeCompare(a.date || "")).map((payment) => {
                    const event = clientEvents.find((item) => String(item.id) === String(payment.eventId));
                    return <tr key={payment.id}>
                      <td>{formatDate(payment.date)}</td><td>{event?.name || "Event"}</td><td>{payment.method || "—"}</td><td>{payment.reference || "—"}</td>
                      <td className="payment-amount">{money(payment.amount)}</td>
                      <td><button className="client-action" onClick={() => editPayment(payment)}>Edit</button> <button className="client-action danger-action" onClick={() => { if (window.confirm("Delete this payment? This cannot be undone.")) onDeletePayment(payment); }}>Delete</button></td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div id="client-panel-quotations" className="client-tab-content" role="tabpanel" aria-labelledby="client-tab-quotations">
            <div className="client-tab-heading">
              <div><h2>Quotations</h2><p>Create, submit, and track quotations for this client’s events.</p></div>
              <button className="primary" disabled={clientEvents.length === 0} onClick={() => { setEditingQuotation(null); setShowQuotationModal(true); }}><span className="plus">+</span>Create quotation</button>
            </div>
            {clientEvents.length === 0 ? (
              <div className="empty detail-empty">Add an event before creating a quotation.</div>
            ) : clientQuotations.length === 0 ? (
              <div className="empty detail-empty">No quotations for this client yet.</div>
            ) : (
              <div className="payment-table-wrap">
                <table className="payment-table quotation-table">
                  <thead><tr><th>Quotation ID</th><th>Title</th><th>Event</th><th>Amount</th><th>Status</th><th>Valid until</th><th>Actions</th></tr></thead>
                  <tbody>{clientQuotations.map((quotation) => {
                    const event = clientEvents.find((item) => String(item.id) === String(quotation.eventId));
                    return <tr key={quotation.id}>
                      <td><button className="client-name-link" onClick={() => viewQuotation(quotation)}>{quotation.quotationNumber}</button></td>
                      <td>{quotation.title}</td><td>{event?.name || "Event"}</td><td className="payment-amount">{money(quotation.amount)}</td>
                      <td><span className={`quotation-status status-${quotation.status.toLowerCase().replaceAll(" ", "-")}`}>{quotation.status}</span></td>
                      <td>{formatDate(quotation.validUntil)}</td>
                      <td><button className="client-action" onClick={() => editQuotation(quotation)}>Edit</button></td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {showEventModal && <ClientEventModal client={client} event={editingEvent} eventTypes={eventTypes} onClose={() => { setShowEventModal(false); setEditingEvent(null); }} onSave={saveEvent} />}
      {showQuotationModal && <ClientQuotationModal
        client={client}
        events={clientEvents}
        quotation={editingQuotation}
        onClose={() => { setShowQuotationModal(false); setEditingQuotation(null); }}
        onSave={saveQuotation}
      />}
      {showPaymentModal && <ClientPaymentModal
        client={client}
        payment={editingPayment}
        events={clientEvents}
        payments={clientPayments}
        initialEventId={paymentEventId}
        onClose={() => { setShowPaymentModal(false); setEditingPayment(null); }}
        onSave={savePayment}
      />}
    </section>
  );
}
