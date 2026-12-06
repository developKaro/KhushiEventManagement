import { useEffect, useState } from "react";

const blankClient = { name: "", email: "", phone: "", source: "Referral", status: "Active", notes: "" };

export default function ClientModal({ client, onClose, onSave }) {
  const [form, setForm] = useState(client ?? blankClient);
  useEffect(() => setForm(client ?? blankClient), [client]);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    onSave({ ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() });
  };

  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} aria-labelledby="client-modal-title">
        <div className="modal-head"><h2 id="client-modal-title">{client ? "Edit client" : "Add a client"}</h2><button className="close" type="button" onClick={onClose} aria-label="Close">×</button></div>
        <div className="form-grid">
          <div className="field full"><label htmlFor="client-name">Client name *</label><input className="control" id="client-name" value={form.name} onChange={update("name")} required autoFocus /></div>
          <div className="field"><label htmlFor="client-phone">Phone</label><input className="control" id="client-phone" value={form.phone} onChange={update("phone")} /></div>
          <div className="field"><label htmlFor="client-email">Email</label><input className="control" id="client-email" type="email" value={form.email} onChange={update("email")} /></div>
          <div className="field"><label htmlFor="client-source">Source</label><select className="control" id="client-source" value={form.source} onChange={update("source")}>{["Referral", "Website", "Instagram", "Walk-in", "Partner", "Other"].map((source) => <option key={source}>{source}</option>)}</select></div>
          <div className="field"><label htmlFor="client-status">Status</label><select className="control" id="client-status" value={form.status} onChange={update("status")}><option>Active</option><option>Inactive</option></select></div>
          <div className="field full"><label htmlFor="client-notes">Notes</label><textarea className="control client-notes-input" id="client-notes" value={form.notes} onChange={update("notes")} rows="3" /></div>
        </div>
        <div className="modal-actions"><button className="secondary" type="button" onClick={onClose}>Cancel</button><button className="primary" type="submit">Save client</button></div>
      </form>
    </div>
  );
}
