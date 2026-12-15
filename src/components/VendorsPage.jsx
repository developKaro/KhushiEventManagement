import { useMemo, useState } from "react";
import { formatMoney } from "../utils/formatters.js";

const emptyForm = () => ({
  name: "",
  service: "",
  contactName: "",
  phone: "",
  email: "",
  status: "Active",
  notes: "",
});

export default function VendorsPage({ vendors, events, eventVendors, onSave, onDelete }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [formOpen, setFormOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [form, setForm] = useState(emptyForm());

  const eventById = useMemo(() => new Map(events.map((event) => [String(event.id), event])), [events]);
  const filtered = useMemo(() => vendors.filter((vendor) => {
    const text = `${vendor.name || ""} ${vendor.service || ""} ${vendor.contactName || ""} ${vendor.email || ""} ${vendor.phone || ""}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (statusFilter === "All statuses" || vendor.status === statusFilter);
  }), [vendors, query, statusFilter]);
  const activeCount = vendors.filter((vendor) => vendor.status === "Active").length;

  const openCreate = () => {
    setEditingVendor(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (vendor) => {
    setEditingVendor(vendor);
    setForm({
      name: vendor.name || "",
      service: vendor.service || "",
      contactName: vendor.contactName || "",
      phone: vendor.phone || "",
      email: vendor.email || "",
      status: vendor.status || "Active",
      notes: vendor.notes || "",
    });
    setFormOpen(true);
  };

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const saved = await onSave({ ...form, id: editingVendor?.id });
    if (saved) {
      setFormOpen(false);
      setEditingVendor(null);
      setForm(emptyForm());
    }
  };

  return (
    <section className="client-details-page vendor-directory-page">
      <section className="welcome clients-welcome">
        <div><div className="eyebrow">Partner workspace</div><h1>Vendors</h1><p>Manage your vendor directory and see which events use each vendor.</p></div>
        <button className="primary" type="button" onClick={openCreate}><span className="plus">+</span>Add vendor</button>
      </section>

      <div className="client-summary-row">
        <div className="client-summary"><span>Total vendors</span><strong>{vendors.length}</strong></div>
        <div className="client-summary"><span>Active</span><strong>{activeCount}</strong></div>
        <div className="client-summary"><span>Assigned to events</span><strong>{new Set(eventVendors.map((link) => String(link.vendorId))).size}</strong></div>
      </div>

      <section className="panel clients-panel">
        <div className="panel-head clients-head">
          <div><div className="panel-title">Vendor directory</div><div className="panel-sub">{filtered.length} vendor{filtered.length === 1 ? "" : "s"}</div></div>
          <div className="event-tools">
            <label className="search"><span className="sr-only">Search vendors</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, service, contact" /></label>
            <label className="sr-only" htmlFor="vendors-status-filter">Filter vendors by status</label>
            <select id="vendors-status-filter" className="filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              {["All statuses", "Active", "Inactive"].map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        </div>

        {filtered.length ? <div className="payment-table-wrap"><table className="payment-table">
          <thead><tr><th>Vendor</th><th>Service</th><th>Contact</th><th>Events</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{filtered.map((vendor) => {
            const assignments = eventVendors.filter((link) => String(link.vendorId) === String(vendor.id));
            const linked = assignments.length > 0;
            return <tr key={vendor.id}>
              <td><strong>{vendor.name}</strong>{vendor.notes && <div className="panel-sub">{vendor.notes}</div>}</td>
              <td>{vendor.service}</td>
              <td>{vendor.contactName || "—"}{vendor.phone && <div>{vendor.phone}</div>}{vendor.email && <div>{vendor.email}</div>}</td>
              <td>{assignments.length ? assignments.map((link) => <div key={link.id}>{eventById.get(String(link.eventId))?.name || "Event"} · {formatMoney(link.agreedCost)}</div>) : "—"}</td>
              <td><span className={`client-status ${vendor.status === "Active" ? "active" : "inactive"}`}>{vendor.status || "Active"}</span></td>
              <td><div className="record-actions"><button className="client-action" type="button" onClick={() => openEdit(vendor)}>Edit</button><button className="client-action" type="button" disabled={linked} title={linked ? "Remove this vendor from assigned events before deleting it." : "Delete vendor"} onClick={() => { if (!linked && window.confirm(`Delete vendor ${vendor.name}?`)) onDelete(vendor); }}>Delete</button></div></td>
            </tr>;
          })}</tbody>
        </table></div> : <div className="empty client-empty">{vendors.length ? "No vendors match your search." : "No vendors have been added yet. Add a vendor to use it in an event."}</div>}
      </section>

      {formOpen && <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setFormOpen(false)}>
        <form className="modal wide-modal" onSubmit={submit} aria-labelledby="vendor-form-title">
          <div className="modal-head"><div><h2 id="vendor-form-title">{editingVendor ? "Edit vendor" : "Add vendor"}</h2><p className="modal-subtitle">Vendor details are saved to the directory and can be assigned to events.</p></div><button className="close" type="button" onClick={() => setFormOpen(false)} aria-label="Close">×</button></div>
          <div className="form-grid">
            <div className="field"><label htmlFor="vendor-name">Vendor name *</label><input id="vendor-name" className="control" value={form.name} onChange={update("name")} required /></div>
            <div className="field"><label htmlFor="vendor-service">Service *</label><input id="vendor-service" className="control" value={form.service} onChange={update("service")} placeholder="Catering, decor, photography" required /></div>
            <div className="field"><label htmlFor="vendor-contact-name">Contact name</label><input id="vendor-contact-name" className="control" value={form.contactName} onChange={update("contactName")} /></div>
            <div className="field"><label htmlFor="vendor-phone">Phone</label><input id="vendor-phone" className="control" value={form.phone} onChange={update("phone")} /></div>
            <div className="field"><label htmlFor="vendor-email">Email</label><input id="vendor-email" type="email" className="control" value={form.email} onChange={update("email")} /></div>
            <div className="field"><label htmlFor="vendor-status">Status</label><select id="vendor-status" className="control" value={form.status} onChange={update("status")}><option>Active</option><option>Inactive</option></select></div>
            <div className="field full"><label htmlFor="vendor-notes">Notes</label><textarea id="vendor-notes" className="control quotation-textarea" value={form.notes} onChange={update("notes")} /></div>
          </div>
          <div className="modal-actions"><button className="secondary" type="button" onClick={() => setFormOpen(false)}>Cancel</button><button className="primary" type="submit">{editingVendor ? "Save changes" : "Save vendor"}</button></div>
        </form>
      </div>}
    </section>
  );
}
