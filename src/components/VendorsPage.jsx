import { useMemo, useState } from "react";
import { formatMoneyExact as formatMoney } from "../utils/formatters.js";

const emptyForm = () => ({
  name: "",
  service: "",
  contactName: "",
  phone: "",
  email: "",
  status: "Active",
  notes: "",
});

const formatDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  : "—";

export default function VendorsPage({ vendors, events, eventVendors, expenses = [], onSave, onDelete }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [formOpen, setFormOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [selectedVendorId, setSelectedVendorId] = useState(null);
  const [form, setForm] = useState(emptyForm());

  const eventById = useMemo(() => new Map(events.map((event) => [String(event.id), event])), [events]);
  const selectedVendor = vendors.find((vendor) => String(vendor.id) === String(selectedVendorId));
  const selectedAssignments = selectedVendor
    ? eventVendors.filter((link) => String(link.vendorId) === String(selectedVendor.id))
    : [];
  const selectedAssignmentIds = new Set(selectedAssignments.map((link) => String(link.id)));
  const linkedExpenses = selectedVendor
    ? expenses.filter((expense) => selectedAssignmentIds.has(String(expense.eventVendorId)))
    : [];
  const linkedExpenseIds = new Set(linkedExpenses.map((expense) => String(expense.id)));
  const otherVendorExpenses = selectedVendor
    ? expenses.filter((expense) => !linkedExpenseIds.has(String(expense.id))
      && String(expense.vendorName || "").trim().toLowerCase() === String(selectedVendor.name || "").trim().toLowerCase())
    : [];
  const totalAgreed = selectedAssignments.reduce((sum, link) => sum + (Number(link.agreedCost) || 0), 0);
  const paidByAssignment = (link) => expenses
    .filter((expense) => String(expense.eventVendorId) === String(link.id))
    .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const totalPaid = linkedExpenses.concat(otherVendorExpenses)
    .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const totalPending = Math.max(totalAgreed - linkedExpenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0), 0);
  const activeAssignments = selectedAssignments.filter((link) => {
    const event = eventById.get(String(link.eventId));
    return event && !["Completed", "Cancelled"].includes(event.status);
  });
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

  const renderForm = () => formOpen && <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setFormOpen(false)}>
    <form className="modal wide-modal" onSubmit={submit} aria-labelledby="vendor-form-title">
      <div className="modal-head"><div><h2 id="vendor-form-title">{editingVendor ? "Edit vendor" : "Add vendor"}</h2><p className="modal-subtitle">Vendor details are saved to the directory and can be assigned to events.</p></div><button className="close" type="button" onClick={() => setFormOpen(false)} aria-label="Close">×</button></div>
      <div className="form-grid">
        <div className="field"><label htmlFor="vendor-name">Vendor name *</label><input id="vendor-name" className="control" value={form.name} onChange={update("name")} required /></div>
        <div className="field"><label htmlFor="vendor-service">Service *</label><input id="vendor-service" className="control" value={form.service} onChange={update("service")} placeholder="Catering, decor, photography" required /></div>
        <div className="field"><label htmlFor="vendor-contact-name">Contact name</label><input id="vendor-contact-name" className="control" value={form.contactName} onChange={update("contactName")} /></div>
        <div className="field"><label htmlFor="vendor-phone">Phone</label><input id="vendor-phone" type="tel" className="control" value={form.phone} onChange={update("phone")} /></div>
        <div className="field"><label htmlFor="vendor-email">Email</label><input id="vendor-email" type="email" className="control" value={form.email} onChange={update("email")} /></div>
        <div className="field"><label htmlFor="vendor-status">Status</label><select id="vendor-status" className="control" value={form.status} onChange={update("status")}><option>Active</option><option>Inactive</option></select></div>
        <div className="field full"><label htmlFor="vendor-notes">Notes</label><textarea id="vendor-notes" className="control quotation-textarea" value={form.notes} onChange={update("notes")} /></div>
      </div>
      <div className="modal-actions"><button className="secondary" type="button" onClick={() => setFormOpen(false)}>Cancel</button><button className="primary" type="submit">{editingVendor ? "Save changes" : "Save vendor"}</button></div>
    </form>
  </div>;

  if (selectedVendor) {
    return (
      <section className="client-details-page vendor-directory-page">
        <div className="client-details-heading">
          <button className="secondary back-to-clients" type="button" onClick={() => setSelectedVendorId(null)}>← Back to vendors</button>
          <div className="client-details-title-row">
            <div><div className="eyebrow">Vendor overview</div><h1>{selectedVendor.name}</h1><p>{selectedVendor.service || "Vendor"} · {selectedVendor.status || "Active"}</p></div>
            <div className="top-actions"><button className="secondary" type="button" onClick={() => openEdit(selectedVendor)}>Edit vendor</button></div>
          </div>
        </div>

        <section className="detail-summary-grid" aria-label="Vendor payment summary">
          <div className="detail-summary-card"><span>Total agreed</span><strong>{formatMoney(totalAgreed)}</strong></div>
          <div className="detail-summary-card"><span>Paid</span><strong>{formatMoney(linkedExpenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0))}</strong></div>
          <div className="detail-summary-card pending-summary"><span>Pending payment</span><strong>{formatMoney(totalPending)}</strong></div>
          <div className="detail-summary-card"><span>Events assigned</span><strong>{selectedAssignments.length}</strong></div>
          <div className="detail-summary-card"><span>Active events</span><strong>{activeAssignments.length}</strong></div>
          <div className="detail-summary-card"><span>Recorded vendor expenses</span><strong>{formatMoney(totalPaid)}</strong></div>
        </section>

        <section className="panel client-profile-panel">
          <div className="client-tab-heading"><div><h2>Vendor details</h2><p>Contact information and service details.</p></div></div>
          <div className="client-info-grid">
            <div className="client-info-item"><span>Service</span><strong>{selectedVendor.service || "Not provided"}</strong></div>
            <div className="client-info-item"><span>Contact name</span><strong>{selectedVendor.contactName || "Not provided"}</strong></div>
            <div className="client-info-item"><span>Phone</span><strong>{selectedVendor.phone || "Not provided"}</strong></div>
            <div className="client-info-item"><span>Email</span><strong>{selectedVendor.email || "Not provided"}</strong></div>
            <div className="client-info-item"><span>Status</span><strong>{selectedVendor.status || "Active"}</strong></div>
            {selectedVendor.notes && <div className="client-info-item client-info-notes"><span>Notes</span><strong>{selectedVendor.notes}</strong></div>}
          </div>
        </section>

        <section className="panel clients-panel">
          <div className="panel-head clients-head"><div><div className="panel-title">Assigned events</div><div className="panel-sub">Agreed amounts and payments for each event.</div></div></div>
          {selectedAssignments.length ? <div className="payment-table-wrap"><table className="payment-table vendor-events-table">
            <thead><tr><th>Event</th><th>Date</th><th>Event status</th><th>Agreed</th><th>Paid</th><th>Pending</th><th>Assignment</th></tr></thead>
            <tbody>{selectedAssignments.map((link) => {
              const event = eventById.get(String(link.eventId));
              const paid = paidByAssignment(link);
              const due = Math.max((Number(link.agreedCost) || 0) - paid, 0);
              return <tr key={link.id}><td><strong>{event?.name || "Event"}</strong><div className="panel-sub">{link.service || selectedVendor.service}</div></td><td>{formatDate(event?.date)}</td><td>{event?.status || "—"}</td><td className="payment-amount">{formatMoney(link.agreedCost)}</td><td className="payment-amount">{formatMoney(paid)}</td><td>{formatMoney(due)}</td><td>{link.status || "Planning"}</td></tr>;
            })}</tbody>
          </table></div> : <div className="empty detail-empty">This vendor is not assigned to any events yet.</div>}
        </section>

        <section className="panel clients-panel">
          <div className="panel-head clients-head"><div><div className="panel-title">Payment history</div><div className="panel-sub">Vendor payments recorded as event expenses.</div></div></div>
          {linkedExpenses.length || otherVendorExpenses.length ? <div className="payment-table-wrap"><table className="payment-table vendor-payments-table">
            <thead><tr><th>Date</th><th>Event</th><th>Description</th><th>Category</th><th>Notes</th><th>Amount</th></tr></thead>
            <tbody>{[...linkedExpenses, ...otherVendorExpenses].sort((a, b) => String(b.expenseDate || "").localeCompare(String(a.expenseDate || ""))).map((expense) => <tr key={expense.id}><td>{formatDate(expense.expenseDate)}</td><td>{eventById.get(String(expense.eventId))?.name || "General"}</td><td>{expense.description || "Vendor payment"}</td><td>{expense.category || "—"}</td><td>{expense.notes || "—"}</td><td className="payment-amount">{formatMoney(expense.amount)}</td></tr>)}</tbody>
          </table></div> : <div className="empty detail-empty">No payments or vendor expenses have been recorded yet.</div>}
        </section>
        {renderForm()}
      </section>
    );
  }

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
        <div className="client-summary"><span>Pending vendor payments</span><strong>{formatMoney(eventVendors.reduce((sum, link) => sum + Math.max((Number(link.agreedCost) || 0) - expenses.filter((expense) => String(expense.eventVendorId) === String(link.id)).reduce((paid, expense) => paid + (Number(expense.amount) || 0), 0), 0), 0))}</strong></div>
      </div>

      <section className="panel clients-panel">
        <div className="panel-head clients-head">
          <div><div className="panel-title">Vendor directory</div><div className="panel-sub">{filtered.length} vendor{filtered.length === 1 ? "" : "s"} · select a vendor to open its overview</div></div>
          <div className="event-tools">
            <label className="search"><span className="sr-only">Search vendors</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, service, contact" /></label>
            <label className="sr-only" htmlFor="vendors-status-filter">Filter vendors by status</label>
            <select id="vendors-status-filter" className="filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              {["All statuses", "Active", "Inactive"].map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        </div>

        {filtered.length ? <div className="payment-table-wrap"><table className="payment-table vendor-directory-table">
          <thead><tr><th>Vendor</th><th>Service</th><th>Contact</th><th>Events</th><th>Agreed</th><th>Paid</th><th>Pending</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{filtered.map((vendor) => {
            const assignments = eventVendors.filter((link) => String(link.vendorId) === String(vendor.id));
            const assignmentIds = new Set(assignments.map((link) => String(link.id)));
            const vendorPaid = expenses.filter((expense) => assignmentIds.has(String(expense.eventVendorId))).reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
            const agreed = assignments.reduce((sum, link) => sum + (Number(link.agreedCost) || 0), 0);
            const pending = Math.max(agreed - vendorPaid, 0);
            const linked = assignments.length > 0;
            return <tr key={vendor.id}>
              <td><button className="client-action" type="button" onClick={() => setSelectedVendorId(vendor.id)}><strong>{vendor.name}</strong></button>{vendor.notes && <div className="panel-sub">{vendor.notes}</div>}</td>
              <td>{vendor.service}</td>
              <td>{vendor.contactName || "—"}{vendor.phone && <div>{vendor.phone}</div>}{vendor.email && <div>{vendor.email}</div>}</td>
              <td>{assignments.length ? assignments.map((link) => <div key={link.id}>{eventById.get(String(link.eventId))?.name || "Event"}</div>) : "—"}</td>
              <td className="payment-amount">{formatMoney(agreed)}</td><td className="payment-amount">{formatMoney(vendorPaid)}</td><td>{formatMoney(pending)}</td>
              <td><span className={`client-status ${vendor.status === "Active" ? "active" : "inactive"}`}>{vendor.status || "Active"}</span></td>
              <td><div className="record-actions"><button className="client-action" type="button" onClick={() => openEdit(vendor)}>Edit</button><button className="client-action" type="button" disabled={linked} title={linked ? "Remove this vendor from assigned events before deleting it." : "Delete vendor"} onClick={() => { if (!linked && window.confirm(`Delete vendor ${vendor.name}?`)) onDelete(vendor); }}>Delete</button></div></td>
            </tr>;
          })}</tbody>
        </table></div> : <div className="empty client-empty">{vendors.length ? "No vendors match your search." : "No vendors have been added yet. Add a vendor to use it in an event."}</div>}
      </section>
      {renderForm()}
    </section>
  );
}
