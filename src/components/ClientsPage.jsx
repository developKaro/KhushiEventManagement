import { useMemo, useState } from "react";
import ClientModal from "./ClientModal.jsx";

const money = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

export default function ClientsPage({ clients, events, onSave, onNotify }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All clients");
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState(null);
  const filtered = useMemo(() => clients.filter((client) => {
    const searchText = `${client.name} ${client.companyName ?? ""} ${client.gstDetails ?? ""} ${client.email} ${client.phone} ${client.source}`.toLowerCase();
    return searchText.includes(query.toLowerCase()) && (status === "All clients" || client.status === status);
  }), [clients, query, status]);
  const countEvents = (client) => events.filter((event) => event.client.toLowerCase().includes(client.name.toLowerCase()) || client.name.toLowerCase().includes(event.client.toLowerCase())).length;
  const save = (client) => {
    onSave(client);
    setAdding(false);
    setEditing(null);
    onNotify("Client saved");
  };

  return (
    <>
      <section className="welcome clients-welcome">
        <div><div className="eyebrow">Client relationships</div><h1>Clients</h1><p>Keep contact details and event history together.</p></div>
        <button className="primary" onClick={() => setAdding(true)}><span className="plus">+</span>Add client</button>
      </section>
      <div className="client-summary-row">
        <div className="client-summary"><span>Total clients</span><strong>{clients.length}</strong></div>
        <div className="client-summary"><span>Active clients</span><strong>{clients.filter((client) => client.status === "Active").length}</strong></div>
        <div className="client-summary"><span>Events booked</span><strong>{events.length}</strong></div>
        <div className="client-summary"><span>Event value</span><strong>{money(events.reduce((sum, event) => sum + event.budget, 0))}</strong></div>
      </div>
      <section className="panel clients-panel">
        <div className="panel-head clients-head"><div><div className="panel-title">Client directory</div><div className="panel-sub">{filtered.length} client{filtered.length === 1 ? "" : "s"}</div></div>
          <div className="event-tools"><label className="search"><span className="sr-only">Search clients</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search clients" /></label><select className="filter" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status"><option>All clients</option><option>Active</option><option>Inactive</option></select></div>
        </div>
        <div className="client-table-wrap"><table className="client-table"><thead><tr><th>Client</th><th>Contact</th><th>Events</th><th>Lifetime value</th><th>Source</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{filtered.map((client) => {
            const related = events.filter((event) => event.client.toLowerCase().includes(client.name.toLowerCase()) || client.name.toLowerCase().includes(event.client.toLowerCase()));
            const value = related.reduce((sum, event) => sum + event.budget, 0);
            const clientSummary = client.type === "Company"
              ? `Company${client.gstDetails ? ` · GST: ${client.gstDetails}` : ""}`
              : client.notes || "No notes added";
            return <tr key={client.id}><td><button className="client-name-link" onClick={() => setSelected(client)}>{client.name}</button><small>{clientSummary}</small></td><td><span>{client.phone || "—"}</span><small>{client.email || "—"}</small></td><td>{related.length}</td><td>{money(value)}</td><td>{client.source}</td><td><span className={`client-status ${client.status.toLowerCase()}`}>{client.status}</span></td><td><button className="client-action" onClick={() => setEditing(client)}>Edit</button></td></tr>;
          })}</tbody></table>
          {filtered.length === 0 && <div className="empty client-empty">No clients match your search.</div>}
        </div>
      </section>
      {adding && <ClientModal onClose={() => setAdding(false)} onSave={save} />}
      {editing && <ClientModal client={editing} onClose={() => setEditing(null)} onSave={save} />}
      {selected && <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}><section className="modal client-detail-modal"><div className="modal-head"><h2>{selected.name}</h2><button className="close" onClick={() => setSelected(null)} aria-label="Close">×</button></div><p>{selected.phone || "No phone"} · {selected.email || "No email"}</p><p><strong>{selected.status}</strong> · Source: {selected.source}</p>{selected.type === "Company" && <div className="company-summary"><h3>Company details</h3><p><strong>Company Name:</strong> {selected.companyName || selected.name}</p><p><strong>GST details:</strong> {selected.gstDetails || "Not provided"}</p></div>}<h3>Events</h3>{events.filter((event) => event.client.toLowerCase().includes(selected.name.toLowerCase()) || selected.name.toLowerCase().includes(event.client.toLowerCase())).map((event) => <div className="client-event-row" key={event.id}><span>{event.name}</span><strong>{new Date(`${event.date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</strong></div>)}{!countEvents(selected) && <p>No events linked yet.</p>}<div className="modal-actions"><button className="secondary" onClick={() => setSelected(null)}>Close</button><button className="primary" onClick={() => { setEditing(selected); setSelected(null); }}>Edit client</button></div></section></div>}
    </>
  );
}
