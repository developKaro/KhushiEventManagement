import { useMemo, useState } from "react";
import ClientQuotationDetails from "./ClientQuotationDetails.jsx";
import ClientQuotationModal from "./ClientQuotationModal.jsx";

const money = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(amount) || 0);
const date = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

export default function QuotationsPage({ clients, events, quotations, onSaveQuotation, onLoadQuotationAudit }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const [audit, setAudit] = useState([]);
  const [editingQuotation, setEditingQuotation] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const filtered = useMemo(() => quotations.filter((quotation) => {
    const client = clients.find((item) => String(item.id) === String(quotation.clientId));
    const event = events.find((item) => String(item.id) === String(quotation.eventId));
    const text = `${quotation.quotationNumber} ${quotation.title} ${client?.name || ""} ${event?.name || ""}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (statusFilter === "All statuses" || quotation.status === statusFilter);
  }), [quotations, clients, events, query, statusFilter]);

  const selectedClient = selectedQuotation
    ? clients.find((client) => String(client.id) === String(selectedQuotation.clientId))
    : null;
  const selectedEvent = selectedQuotation
    ? events.find((event) => String(event.id) === String(selectedQuotation.eventId))
    : null;

  const openQuotation = async (quotation) => {
    setSelectedQuotation(quotation);
    setAudit(await onLoadQuotationAudit(quotation.id));
  };

  const editQuotation = (quotation) => {
    setEditingQuotation(quotation);
    setSelectedQuotation(null);
    setShowModal(true);
  };

  const saveQuotation = async (data) => {
    const saved = await onSaveQuotation(data);
    if (saved) {
      setShowModal(false);
      setEditingQuotation(null);
      setSelectedQuotation(saved);
      setAudit(await onLoadQuotationAudit(saved.id));
    }
  };

  if (selectedQuotation && selectedClient) {
    return <>
      <ClientQuotationDetails
        client={selectedClient}
        event={selectedEvent}
        quotation={selectedQuotation}
        audit={audit}
        backLabel="← Back to quotations"
        onBack={() => setSelectedQuotation(null)}
        onEdit={() => editQuotation(selectedQuotation)}
      />
      {showModal && <ClientQuotationModal
        client={selectedClient}
        events={events.filter((event) => String(event.clientId) === String(selectedClient.id))}
        quotation={editingQuotation}
        onClose={() => { setShowModal(false); setEditingQuotation(null); }}
        onSave={saveQuotation}
      />}
    </>;
  }

  const totalValue = quotations.reduce((sum, quotation) => sum + Number(quotation.amount || 0), 0);

  return (
    <section className="client-details-page quotation-overview-page">
      <section className="welcome clients-welcome">
        <div><div className="eyebrow">Client and event records</div><h1>Quotation overview</h1><p>View every client quotation, its event, value, and current status.</p></div>
      </section>
      <div className="client-summary-row quotation-overview-summary">
        <div className="client-summary"><span>Total quotations</span><strong>{quotations.length}</strong></div>
        <div className="client-summary"><span>Open quotations</span><strong>{quotations.filter((item) => item.status === "Open").length}</strong></div>
        <div className="client-summary"><span>Submitted to client</span><strong>{quotations.filter((item) => item.status === "Submitted to Client").length}</strong></div>
        <div className="client-summary"><span>Total quoted value</span><strong>{money(totalValue)}</strong></div>
      </div>
      <section className="panel clients-panel">
        <div className="panel-head clients-head">
          <div><div className="panel-title">All quotations</div><div className="panel-sub">{filtered.length} quotation{filtered.length === 1 ? "" : "s"}</div></div>
          <div className="event-tools">
            <label className="search"><span className="sr-only">Search quotations</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search ID, client, event" /></label>
            <select className="filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter quotations by status">
              {["All statuses", "Open", "InProgress", "Rejected", "Confirmed", "Need Update", "Submitted to Client"].map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        </div>
        <div className="payment-table-wrap">
          <table className="payment-table quotation-table">
            <thead><tr><th>Quotation ID</th><th>Client</th><th>Event</th><th>Title</th><th>Amount</th><th>Status</th><th>Valid until</th></tr></thead>
            <tbody>{filtered.map((quotation) => {
              const client = clients.find((item) => String(item.id) === String(quotation.clientId));
              const event = events.find((item) => String(item.id) === String(quotation.eventId));
              return <tr key={quotation.id}>
                <td><button className="client-name-link" onClick={() => openQuotation(quotation)}>{quotation.quotationNumber}</button></td>
                <td>{client?.name || "Client"}</td><td>{event?.name || "Event"}</td><td>{quotation.title}</td>
                <td className="payment-amount">{money(quotation.amount)}</td>
                <td><span className={`quotation-status status-${quotation.status.toLowerCase().replaceAll(" ", "-")}`}>{quotation.status}</span></td>
                <td>{date(quotation.validUntil)}</td>
              </tr>;
            })}</tbody>
          </table>
          {filtered.length === 0 && <div className="empty client-empty">{quotations.length ? "No quotations match your search." : "No quotations created yet. Create a quotation from a client’s Quotations tab."}</div>}
        </div>
      </section>
    </section>
  );
}
