import { useMemo, useState } from "react";

const empty = () => ({ name: "", role: "", department: "", email: "", phone: "", status: "Active", notes: "" });

export default function TeamPage({ members, onSave, onDelete }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [form, setForm] = useState(null);
  const [deleteMember, setDeleteMember] = useState(null);
  const [busy, setBusy] = useState(false);
  const filtered = useMemo(() => members.filter((member) => {
    const text = [member.name, member.role, member.department, member.email, member.phone].join(" ").toLowerCase();
    return text.includes(query.trim().toLowerCase()) && (status === "All statuses" || member.status === status);
  }), [members, query, status]);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const saved = await onSave(form);
      if (saved) setForm(null);
    } finally { setBusy(false); }
  };
  const confirmDelete = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (await onDelete(deleteMember)) setDeleteMember(null);
    } finally { setBusy(false); }
  };

  return <section className="client-details-page">
    <section className="welcome clients-welcome">
      <div><div className="eyebrow">Workspace</div><h1>Team members</h1><p>Manage your team directory and contact details.</p></div>
      <button className="primary" type="button" onClick={() => setForm(empty())}><span className="plus">+</span>Add team member</button>
    </section>
    <div className="client-summary-row">
      <div className="client-summary"><span>Total members</span><strong>{members.length}</strong></div>
      <div className="client-summary"><span>Active</span><strong>{members.filter((m) => m.status === "Active").length}</strong></div>
      <div className="client-summary"><span>Inactive</span><strong>{members.filter((m) => m.status === "Inactive").length}</strong></div>
    </div>
    <section className="panel clients-panel">
      <div className="panel-head clients-head">
        <div><div className="panel-title">Team directory</div><div className="panel-sub">{filtered.length} member{filtered.length === 1 ? "" : "s"}</div></div>
        <div className="event-tools">
          <label className="search"><span className="sr-only">Search team</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, role, contact" /></label>
          <select className="filter" aria-label="Filter team status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {["All statuses", "Active", "Inactive"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {filtered.length ? <div className="payment-table-wrap"><table className="payment-table">
        <thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Contact</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{filtered.map((member) => <tr key={member.id}>
          <td><strong>{member.name}</strong>{member.notes && <div className="panel-sub">{member.notes}</div>}</td>
          <td>{member.role}</td><td>{member.department || "—"}</td>
          <td>{member.email || "—"}{member.phone && <div className="panel-sub">{member.phone}</div>}</td><td>{member.status}</td>
          <td><div className="top-actions"><button type="button" className="secondary" onClick={() => setForm({ ...empty(), ...member })}>Edit</button>
          <button type="button" className="secondary" onClick={() => setDeleteMember(member)}>Delete</button></div></td>
        </tr>)}</tbody>
      </table></div> : <div className="empty detail-empty">{members.length ? "No members match your filters." : "No team members yet. Add your first team member."}</div>}
    </section>
    {form && <div className="overlay"><form className="modal wide-modal" onSubmit={submit} aria-labelledby="team-form-title">
      <div className="modal-head"><div><h2 id="team-form-title">{form.id ? "Edit team member" : "Add team member"}</h2></div>
      <button type="button" className="close" aria-label="Close" disabled={busy} onClick={() => setForm(null)}>×</button></div>
      <div className="form-grid">
        {[
          ["name", "Full name", "text", true], ["role", "Role", "text", true],
          ["department", "Department", "text", false], ["phone", "Phone", "tel", false], ["email", "Email", "email", false],
        ].map(([field, label, type, required]) => <div className="field" key={field}>
          <label htmlFor={"team-" + field}>{label}{required ? " *" : ""}</label>
          <input id={"team-" + field} className="control" type={type} required={required} value={form[field] || ""} onChange={update(field)} />
        </div>)}
        <div className="field"><label htmlFor="team-status">Status</label><select id="team-status" className="control" value={form.status} onChange={update("status")}><option>Active</option><option>Inactive</option></select></div>
        <div className="field full"><label htmlFor="team-notes">Notes</label><textarea id="team-notes" className="control quotation-textarea" value={form.notes || ""} onChange={update("notes")} /></div>
      </div>
      <div className="modal-actions"><button className="secondary" type="button" disabled={busy} onClick={() => setForm(null)}>Cancel</button><button className="primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save member"}</button></div>
    </form></div>}
    {deleteMember && <div className="overlay"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-team-title">
      <div className="modal-head"><h2 id="delete-team-title">Delete team member?</h2></div>
      <p>Remove {deleteMember.name} from the directory? This cannot be undone.</p>
      <div className="modal-actions"><button className="secondary" type="button" disabled={busy} onClick={() => setDeleteMember(null)}>Cancel</button>
      <button className="primary" type="button" disabled={busy} onClick={confirmDelete}>Delete member</button></div>
    </div></div>}
  </section>;
}
