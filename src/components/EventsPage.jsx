import { useMemo, useState } from "react";
import { formatMoney } from "../utils/formatters.js";

const formatDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  : "—";

export default function EventsPage({ events, clients, payments, currentYear, onOpenEvent, onEditEvent, onCreateEvent }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");

  const filtered = useMemo(() => events.filter((event) => {
    const client = clients.find((item) => String(item.id) === String(event.clientId));
    const searchText = `${event.name} ${event.client || ""} ${client?.name || ""} ${event.venue || ""} ${event.type || ""}`.toLowerCase();
    return searchText.includes(query.toLowerCase())
      && (statusFilter === "All statuses" || event.status === statusFilter);
  }), [events, clients, query, statusFilter]);

  const activeCount = events.filter((event) => event.status !== "Completed").length;
  const completedThisYear = events.filter((event) => event.status === "Completed" && String(event.date || "").slice(0, 4) === String(currentYear)).length;
  const totalReceived = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);

  return (
    <section className="client-details-page event-directory-page">
      <section className="welcome clients-welcome">
        <div><div className="eyebrow">Event workspace</div><h1>Events</h1><p>Find an event and open its overview.</p></div>
        <button className="primary" type="button" onClick={onCreateEvent}><span className="plus">+</span>Create new event</button>
      </section>

      <div className="client-summary-row">
        <div className="client-summary"><span>Total events</span><strong>{events.length}</strong></div>
        <div className="client-summary"><span>Active events</span><strong>{activeCount}</strong></div>
        <div className="client-summary"><span>Completed in {currentYear}</span><strong>{completedThisYear}</strong></div>
        <div className="client-summary"><span>Payments received</span><strong>{formatMoney(totalReceived)}</strong></div>
      </div>

      <section className="panel clients-panel">
        <div className="panel-head clients-head">
          <div><div className="panel-title">All events</div><div className="panel-sub">{filtered.length} event{filtered.length === 1 ? "" : "s"}</div></div>
          <div className="event-tools">
            <label className="search"><span className="sr-only">Search events</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search event, client, venue" /></label>
            <label className="sr-only" htmlFor="events-status-filter">Filter events by status</label>
            <select id="events-status-filter" className="filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              {["All statuses", "Planning", "Confirmed", "Pending", "Completed"].map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        </div>

        <div className="payment-table-wrap">
          <table className="payment-table">
            <thead><tr><th>Event</th><th>Client</th><th>Date</th><th>Venue</th><th>Status</th><th>Total event cost</th><th>Actions</th></tr></thead>
            <tbody>{filtered.map((event) => {
              const client = clients.find((item) => String(item.id) === String(event.clientId));
              return (
                <tr key={event.id}>
                  <td><button type="button" className="client-name-link" onClick={() => onOpenEvent(event.id)}>{event.name}</button></td>
                  <td>{client?.name || event.client || "Client"}</td><td>{formatDate(event.date)}</td><td>{event.venue || "—"}</td>
                  <td><span className={`event-status-badge ${(event.status || "Planning").toLowerCase().replaceAll(" ", "-")}`}>{event.status || "Planning"}</span></td>
                  <td className="payment-amount">{formatMoney(event.budget)}</td>
                  <td><div className="record-actions"><button type="button" className="client-action" onClick={() => onOpenEvent(event.id)}>Overview →</button><button type="button" className="client-action" onClick={() => onEditEvent(event)}>Edit</button></div></td>
                </tr>
              );
            })}</tbody>
          </table>
          {filtered.length === 0 && <div className="empty client-empty">{events.length ? "No events match your search." : "No events have been added yet."}</div>}
        </div>
      </section>
    </section>
  );
}
