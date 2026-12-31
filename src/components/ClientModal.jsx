import { useEffect, useState } from "react";

const blankClient = {
  type: "Individual",
  name: "",
  companyName: "",
  gstDetails: "",
  email: "",
  phone: "",
  source: "Referral",
  status: "Active",
  notes: "",
};

const getClientForm = (client) => {
  if (!client) return { ...blankClient };
  return {
    ...blankClient,
    ...client,
    type: client.type ?? (client.companyName ? "Company" : "Individual"),
    companyName: client.companyName ?? (client.type === "Company" ? client.name : ""),
    gstDetails: client.gstDetails ?? "",
    email: client.email ?? "",
    phone: client.phone ?? "",
    notes: client.notes ?? "",
    name: client.name ?? "",
  };
};

export default function ClientModal({ client, onClose, onSave }) {
  const [form, setForm] = useState(() => getClientForm(client));
  useEffect(() => setForm(getClientForm(client)), [client]);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const isCompany = form.type === "Company";

  const submit = (event) => {
    event.preventDefault();
    const clientName = (isCompany ? form.companyName : form.name).trim();
    if (!clientName) return;
    onSave({
      ...form,
      name: clientName,
      companyName: isCompany ? clientName : "",
      gstDetails: isCompany ? form.gstDetails.trim() : "",
      email: form.email.trim(),
      phone: form.phone.trim(),
    });
  };

  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} aria-labelledby="client-modal-title">
        <div className="modal-head"><h2 id="client-modal-title">{client ? "Edit client" : "Add a client"}</h2><button className="close" type="button" onClick={onClose} aria-label="Close">×</button></div>
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="client-type">Client type</label>
            <select className="control" id="client-type" value={form.type} onChange={update("type")}>
              <option>Individual</option>
              <option>Company</option>
            </select>
          </div>

          {isCompany ? (
            <section className="field full company-details" aria-labelledby="company-details-title">
              <h3 id="company-details-title">Company details</h3>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="client-company-name">Company Name *</label>
                  <input className="control" id="client-company-name" value={form.companyName} onChange={update("companyName")} required autoFocus />
                </div>
                <div className="field">
                  <label htmlFor="client-gst-details">GST details</label>
                  <input className="control" id="client-gst-details" value={form.gstDetails} onChange={update("gstDetails")} placeholder="GSTIN or other GST details" />
                </div>
              </div>
            </section>
          ) : (
            <div className="field full"><label htmlFor="client-name">Client name *</label><input className="control" id="client-name" value={form.name} onChange={update("name")} required autoFocus /></div>
          )}

          <div className="field"><label htmlFor="client-phone">Phone</label><input className="control" id="client-phone" type="tel" value={form.phone} onChange={update("phone")} /></div>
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
