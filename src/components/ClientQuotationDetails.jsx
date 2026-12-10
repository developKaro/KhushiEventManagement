const money = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(amount) || 0);
const date = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
const labels = { quotation_number: "Quotation ID", event_id: "Event", client_id: "Client", title: "Title", description: "Description", amount: "Amount", valid_until: "Valid until", status: "Status", notes: "Notes" };
const display = (value) => value == null || value === "" ? "—" : value;

export default function ClientQuotationDetails({ client, event, quotation, audit, onBack, onEdit, backLabel = "← Back to client" }) {
  return (
    <section className="client-details-page">
      <div className="client-details-heading">
        <button className="secondary back-to-clients" onClick={onBack}>{backLabel}</button>
        <div className="client-details-title-row">
          <div><div className="eyebrow">Quotation overview</div><h1>{quotation.quotationNumber}</h1></div>
          <button className="primary" onClick={onEdit}>Edit quotation</button>
        </div>
      </div>

      <section className="quotation-detail-grid">
        <article className="panel quotation-detail-card">
          <div className="panel-title">Client details</div>
          <div className="quotation-detail-list">
            <div><span>Client type</span><strong>{client.type || "Individual"}</strong></div>
            <div><span>Name</span><strong>{client.name || "—"}</strong></div>
            {client.type === "Company" && <><div><span>Company name</span><strong>{client.companyName || client.name}</strong></div><div><span>GST details</span><strong>{client.gstDetails || "—"}</strong></div></>}
            <div><span>Phone</span><strong>{client.phone || "—"}</strong></div>
            <div><span>Email</span><strong>{client.email || "—"}</strong></div>
            <div><span>Source</span><strong>{client.source || "—"}</strong></div>
            <div><span>Status</span><strong>{client.status || "—"}</strong></div>
            <div><span>Notes</span><strong>{client.notes || "—"}</strong></div>
          </div>
        </article>
        <article className="panel quotation-detail-card">
          <div className="panel-title">Event details</div>
          {event ? <div className="quotation-detail-list">
            <div><span>Event name</span><strong>{event.name}</strong></div>
            <div><span>Type</span><strong>{event.type || "—"}</strong></div>
            <div><span>Date</span><strong>{date(event.date)}</strong></div>
            <div><span>Venue</span><strong>{event.venue || "—"}</strong></div>
            <div><span>Event cost</span><strong>{money(event.budget)}</strong></div>
            <div><span>Status</span><strong>{event.status || "—"}</strong></div>
          </div> : <p className="panel-sub">Event details are unavailable.</p>}
        </article>
        <article className="panel quotation-detail-card quotation-full-width">
          <div className="quotation-detail-header">
            <div><div className="panel-title">Quotation</div><div className="panel-sub">Created {date(quotation.createdAt?.slice(0, 10))}</div></div>
            <span className={`quotation-status status-${quotation.status.toLowerCase().replaceAll(" ", "-")}`}>{quotation.status}</span>
          </div>
          <div className="quotation-detail-list quotation-fields">
            {[
              ["Quotation ID", quotation.quotationNumber],
              ["Title", quotation.title],
              ["Description", quotation.description],
              ["Amount", money(quotation.amount)],
              ["Valid until", date(quotation.validUntil)],
              ["Status", quotation.status],
              ["Notes", quotation.notes],
            ].map(([label, value]) => <div key={label}><span>{label}</span><strong>{display(value)}</strong></div>)}
          </div>
        </article>
      </section>

      <section className="panel quotation-audit-panel">
        <div className="panel-head"><div><div className="panel-title">Edit history</div><div className="panel-sub">Who changed which quotation fields</div></div></div>
        {audit.length === 0 ? <div className="empty detail-empty">No edits have been recorded yet.</div> : (
          <div className="payment-table-wrap">
            <table className="payment-table quotation-table">
              <thead><tr><th>Edited by</th><th>Field</th><th>Previous value</th><th>New value</th><th>Edited at</th></tr></thead>
              <tbody>{audit.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.editorEmail || "Unknown user"}</td>
                  <td>{labels[entry.fieldName] || entry.fieldName}</td>
                  <td>{display(entry.oldValue)}</td>
                  <td>{display(entry.newValue)}</td>
                  <td>{new Date(entry.editedAt).toLocaleString("en-IN")}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
