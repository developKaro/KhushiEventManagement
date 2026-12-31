import { useMemo, useState } from "react";
import { formatMoneyExact as money } from "../utils/formatters.js";

const emptyMember = () => ({
  name: "", role: "", department: "", email: "", phone: "", status: "Active", notes: "", authUserId: "",
  employeeDetails: { employeeId: "", joiningDate: "", employmentType: "", address: "", emergencyContact: "" },
  bankInformation: { bankName: "", accountHolderName: "", accountNumber: "", ifsc: "", branch: "" },
  salaryDetails: { monthlySalary: "", currency: "INR", effectiveFrom: "" }, salaryHistory: [], bonusDetails: [],
});
const tabs = ["Employee details", "Bank information", "Salary details", "Bonus details"];
const localToday = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};
const dateText = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not provided";

function Detail({ label, value }) {
  return <div className="client-info-item"><span>{label}</span><strong>{value || "Not provided"}</strong></div>;
}

export default function TeamPage({ members, userId, companyAccessRole = "member", onSave, onDelete }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(null);
  const [formTab, setFormTab] = useState(tabs[0]);
  const [detailTab, setDetailTab] = useState(tabs[0]);
  const [busy, setBusy] = useState(false);
  const isAdmin = ["owner", "admin"].includes(String(companyAccessRole).toLowerCase());
  const visibleMembers = useMemo(() => (isAdmin ? members : members.filter((member) => String(member.authUserId) === String(userId))), [isAdmin, members, userId]);
  const selected = isAdmin ? visibleMembers.find((member) => String(member.id) === String(selectedId)) : visibleMembers[0];
  const filtered = visibleMembers.filter((member) => (
    `${member.name} ${member.role} ${member.department || ""} ${member.email || ""}`.toLowerCase().includes(query.trim().toLowerCase())
    && (status === "All statuses" || member.status === status)
  ));

  const openForm = (member = null) => {
    setForm(member ? { ...emptyMember(), ...member,
      employeeDetails: { ...emptyMember().employeeDetails, ...member.employeeDetails },
      bankInformation: { ...emptyMember().bankInformation, ...member.bankInformation },
      salaryDetails: { ...emptyMember().salaryDetails, ...member.salaryDetails },
      salaryHistory: member.salaryHistory || [], bonusDetails: member.bonusDetails || [],
    } : emptyMember());
    setFormTab(tabs[0]);
  };
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateNested = (group, field, value) => setForm((current) => ({ ...current, [group]: { ...current[group], [field]: value } }));
  const addBonus = () => setForm((current) => ({ ...current, bonusDetails: [...current.bonusDetails, { effectiveDate: "", amount: "", reason: "" }] }));
  const updateBonus = (index, field, value) => setForm((current) => ({
    ...current, bonusDetails: current.bonusDetails.map((item, i) => i === index ? { ...item, [field]: value } : item),
  }));
  const save = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const oldSalary = Number(members.find((member) => String(member.id) === String(form.id))?.salaryDetails?.monthlySalary) || 0;
      const newSalary = Number(form.salaryDetails.monthlySalary) || 0;
      let salaryHistory = form.salaryHistory || [];
      if (newSalary > 0 && newSalary !== oldSalary) {
        salaryHistory = [...salaryHistory, { effectiveDate: form.salaryDetails.effectiveFrom || new Date().toISOString().slice(0, 10), previousSalary: oldSalary, newSalary, reason: "Salary update" }];
      }
      const saved = await onSave({ ...form, salaryHistory });
      if (saved) { setForm(null); setSelectedId(saved.id); setDetailTab(tabs[0]); }
    } finally { setBusy(false); }
  };

  if (!isAdmin && !selected) return <section className="client-details-page"><section className="welcome clients-welcome"><div><div className="eyebrow">Employee workspace</div><h1>My onboarding</h1><p>Your employee details, bank information, salary and bonus records.</p></div></section><div className="panel"><div className="empty detail-empty">Your employee profile is not linked to this login yet. Ask your administrator to link your account.</div></div></section>;

  if (selected) {
    const employee = selected.employeeDetails || {};
    const bank = selected.bankInformation || {};
    const salary = selected.salaryDetails || {};
    return <section className="client-details-page">
      <div className="client-details-heading">{isAdmin && <button className="secondary back-to-clients" type="button" onClick={() => setSelectedId(null)}>← Back to team</button>}
        <div className="client-details-title-row"><div><div className="eyebrow">{isAdmin ? "Employee onboarding overview" : "My onboarding"}</div><h1>{selected.name}</h1><p className="modal-subtitle">{selected.role}{selected.department ? ` · ${selected.department}` : ""}</p></div>
          {isAdmin && <button className="primary" type="button" onClick={() => openForm(selected)}>Edit onboarding</button>}</div>
      </div>
      <section className="panel client-tabs-panel"><div className="client-tab-list" role="tablist" aria-label="Employee onboarding details">
        {tabs.map((tab) => <button key={tab} type="button" className={`client-tab ${detailTab === tab ? "active" : ""}`} role="tab" aria-selected={detailTab === tab} onClick={() => setDetailTab(tab)}>{tab}{tab === "Salary details" ? <span>{selected.salaryHistory?.length || 0} hikes</span> : tab === "Bonus details" ? <span>{selected.bonusDetails?.length || 0}</span> : null}</button>)}
      </div>
      {detailTab === "Employee details" && <div className="client-tab-content"><div className="client-tab-heading"><div><h2>Employee details</h2><p>Onboarding and contact information.</p></div><span className={`client-status ${(selected.status || "Active").toLowerCase()}`}>{selected.status}</span></div><div className="client-info-grid">
        <Detail label="Employee ID" value={employee.employeeId}/><Detail label="Role" value={selected.role}/><Detail label="Department" value={selected.department}/><Detail label="Employment type" value={employee.employmentType}/><Detail label="Date of birth" value={dateText(employee.dateOfBirth)}/><Detail label="Joining date" value={dateText(employee.joiningDate)}/><Detail label="Email" value={selected.email}/><Detail label="Phone" value={selected.phone}/><Detail label="Address" value={employee.address}/><Detail label="Emergency contact" value={employee.emergencyContact}/><Detail label="Onboarding notes" value={selected.notes}/>
      </div></div>}
      {detailTab === "Bank information" && <div className="client-tab-content"><div className="client-tab-heading"><div><h2>Bank information</h2><p>{isAdmin ? "Private payroll details for this employee." : "Your private payroll details."}</p></div></div><div className="client-info-grid"><Detail label="Bank" value={bank.bankName}/><Detail label="Account holder" value={bank.accountHolderName}/><Detail label="Account number" value={bank.accountNumber}/><Detail label="IFSC" value={bank.ifsc}/><Detail label="Branch" value={bank.branch}/></div></div>}
      {detailTab === "Salary details" && <div className="client-tab-content"><div className="client-tab-heading"><div><h2>Salary details</h2><p>Current salary and recorded changes.</p></div></div><div className="client-info-grid"><Detail label="Monthly salary" value={salary.monthlySalary ? money(salary.monthlySalary) : "Not provided"}/><Detail label="Currency" value={salary.currency || "INR"}/><Detail label="Effective from" value={dateText(salary.effectiveFrom)}/></div><h3 className="section-subheading">Salary hike history</h3>{selected.salaryHistory?.length ? <div className="payment-table-wrap"><table className="payment-table"><thead><tr><th>Effective date</th><th>Previous salary</th><th>New salary</th><th>Change</th><th>Reason</th></tr></thead><tbody>{[...selected.salaryHistory].reverse().map((item, i) => <tr key={`${item.effectiveDate}-${i}`}><td>{dateText(item.effectiveDate)}</td><td>{money(item.previousSalary)}</td><td>{money(item.newSalary)}</td><td>{Number(item.previousSalary) ? `${(((Number(item.newSalary) - Number(item.previousSalary)) / Number(item.previousSalary)) * 100).toFixed(1)}%` : "—"}</td><td>{item.reason || "Salary update"}</td></tr>)}</tbody></table></div> : <div className="empty detail-empty">No salary changes recorded.</div>}</div>}
      {detailTab === "Bonus details" && <div className="client-tab-content"><div className="client-tab-heading"><div><h2>Bonus details</h2><p>Bonus awards recorded for this employee.</p></div></div>{selected.bonusDetails?.length ? <div className="payment-table-wrap"><table className="payment-table"><thead><tr><th>Date</th><th>Amount</th><th>Reason</th></tr></thead><tbody>{[...selected.bonusDetails].reverse().map((item, i) => <tr key={`${item.effectiveDate}-${i}`}><td>{dateText(item.effectiveDate)}</td><td className="payment-amount">{money(item.amount)}</td><td>{item.reason || "—"}</td></tr>)}</tbody></table></div> : <div className="empty detail-empty">No bonus records yet.</div>}</div>}
      </section>
      {form && <OnboardingForm form={form} tabs={tabs} activeTab={formTab} setActiveTab={setFormTab} update={update} updateNested={updateNested} updateBonus={updateBonus} addBonus={addBonus} onSave={save} onClose={() => setForm(null)} busy={busy}/>}
    </section>;
  }

  return <section className="client-details-page"><section className="welcome clients-welcome"><div><div className="eyebrow">Workspace</div><h1>Team members</h1><p>Employee onboarding details, payroll information, salary history and bonuses.</p></div><button className="primary" type="button" onClick={() => openForm()}><span className="plus">+</span>Add team member</button></section>
    <div className="client-summary-row"><div className="client-summary"><span>Total members</span><strong>{visibleMembers.length}</strong></div><div className="client-summary"><span>Active</span><strong>{visibleMembers.filter((item) => item.status === "Active").length}</strong></div><div className="client-summary"><span>Inactive</span><strong>{visibleMembers.filter((item) => item.status !== "Active").length}</strong></div></div>
    <section className="panel clients-panel"><div className="panel-head clients-head"><div><div className="panel-title">Team directory</div><div className="panel-sub">{filtered.length} employee{filtered.length === 1 ? "" : "s"}</div></div><div className="event-tools"><label className="search"><span className="sr-only">Search team</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, role, contact" /></label><select className="filter" aria-label="Filter team status" value={status} onChange={(event) => setStatus(event.target.value)}>{["All statuses", "Active", "Inactive"].map((value) => <option key={value}>{value}</option>)}</select></div></div>
    {filtered.length ? <div className="payment-table-wrap"><table className="payment-table"><thead><tr><th>Employee</th><th>Role</th><th>Department</th><th>Joining date</th><th>Status</th><th>Open</th></tr></thead><tbody>{filtered.map((member) => <tr key={member.id}><td><strong>{member.name}</strong><div className="panel-sub">{member.email || "No email"}</div></td><td>{member.role}</td><td>{member.department || "—"}</td><td>{dateText(member.employeeDetails?.joiningDate)}</td><td>{member.status}</td><td><button className="client-action" type="button" onClick={() => { setSelectedId(member.id); setDetailTab(tabs[0]); }}>Overview →</button><button className="client-action" type="button" onClick={() => openForm(member)}>Edit</button><button className="client-action danger-action" type="button" onClick={() => onDelete(member)}>Delete</button></td></tr>)}</tbody></table></div> : <div className="empty detail-empty">No team members yet. Add an employee onboarding profile.</div>}</section>
    {form && <OnboardingForm form={form} tabs={tabs} activeTab={formTab} setActiveTab={setFormTab} update={update} updateNested={updateNested} updateBonus={updateBonus} addBonus={addBonus} onSave={save} onClose={() => setForm(null)} busy={busy}/>}
  </section>;
}

function OnboardingForm({ form, tabs: formTabs, activeTab, setActiveTab, update, updateNested, updateBonus, addBonus, onSave, onClose, busy }) {
  const field = (label, value, onChange, options = {}) => <div className={`field ${options.full ? "full" : ""}`} key={label}><label>{label}{options.required ? " *" : ""}</label>{options.select ? <select aria-label={`${label}${options.required ? " *" : ""}`} className="control" value={value || ""} required={options.required} onChange={(event) => onChange(event.target.value)}>{options.select.map((item) => <option key={item}>{item}</option>)}</select> : options.multiline ? <textarea aria-label={label} className="control quotation-textarea" value={value || ""} onChange={(event) => onChange(event.target.value)}/> : <input aria-label={`${label}${options.required ? " *" : ""}`} className="control" type={options.type || "text"} value={value || ""} required={options.required} min={options.min} step={options.step} onChange={(event) => onChange(event.target.value)}/>}</div>;
  return <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}><form className="modal wide-modal" onSubmit={onSave} aria-labelledby="onboarding-form-title"><div className="modal-head"><div><h2 id="onboarding-form-title">{form.id ? "Edit employee onboarding" : "Add employee onboarding"}</h2><p className="modal-subtitle">Only this employee and authorized workspace administrators can view this record.</p></div><button className="close" type="button" disabled={busy} onClick={onClose} aria-label="Close">×</button></div>
  <div className="client-tab-list" role="tablist" aria-label="Onboarding form sections">{formTabs.map((tab) => <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={`client-tab ${activeTab === tab ? "active" : ""}`} onClick={() => setActiveTab(tab)}>{tab}</button>)}</div>
  <div className="form-grid onboarding-form-grid">{activeTab === "Employee details" && <>{field("Full name",form.name,(v)=>update("name",v),{required:true})}{field("Role",form.role,(v)=>update("role",v),{required:true})}{field("Department",form.department,(v)=>update("department",v))}{field("Employee ID",form.employeeDetails.employeeId,(v)=>updateNested("employeeDetails","employeeId",v))}{field("Date of birth",form.employeeDetails.dateOfBirth,(v)=>updateNested("employeeDetails","dateOfBirth",v),{type:"date"})}{field("Email",form.email,(v)=>update("email",v),{type:"email"})}{field("Phone",form.phone,(v)=>update("phone",v),{type:"tel"})}{field("Joining date",form.employeeDetails.joiningDate,(v)=>updateNested("employeeDetails","joiningDate",v),{type:"date"})}{field("Employment type",form.employeeDetails.employmentType,(v)=>updateNested("employeeDetails","employmentType",v),{select:["","Full-time","Part-time","Contract","Temporary"]})}{field("Address",form.employeeDetails.address,(v)=>updateNested("employeeDetails","address",v),{full:true,multiline:true})}{field("Emergency contact",form.employeeDetails.emergencyContact,(v)=>updateNested("employeeDetails","emergencyContact",v),{type:"tel"})}{field("Login user ID",form.authUserId,(v)=>update("authUserId",v))}<p className="modal-subtitle full">Enter the employee’s Supabase Auth user UUID to let that login view this profile.</p>{field("Status",form.status,(v)=>update("status",v),{select:["Active","Inactive"]})}{field("Notes",form.notes,(v)=>update("notes",v),{full:true,multiline:true})}</>}
  {activeTab === "Bank information" && <>{field("Bank name",form.bankInformation.bankName,(v)=>updateNested("bankInformation","bankName",v))}{field("Account holder",form.bankInformation.accountHolderName,(v)=>updateNested("bankInformation","accountHolderName",v))}{field("Account number",form.bankInformation.accountNumber,(v)=>updateNested("bankInformation","accountNumber",v))}{field("IFSC",form.bankInformation.ifsc,(v)=>updateNested("bankInformation","ifsc",v))}{field("Branch",form.bankInformation.branch,(v)=>updateNested("bankInformation","branch",v))}<p className="modal-subtitle full">Bank information is visible only to this employee and authorized workspace administrators.</p></>}
  {activeTab === "Salary details" && <>{field("Monthly salary (₹)",form.salaryDetails.monthlySalary,(v)=>updateNested("salaryDetails","monthlySalary",v),{type:"number",min:"0",step:"0.01"})}{field("Currency",form.salaryDetails.currency,(v)=>updateNested("salaryDetails","currency",v))}{field("Effective from",form.salaryDetails.effectiveFrom,(v)=>updateNested("salaryDetails","effectiveFrom",v),{type:"date"})}<div className="full"><h3 className="section-subheading">Salary changes</h3>{form.salaryHistory.length ? <div className="payment-table-wrap"><table className="payment-table"><thead><tr><th>Effective date</th><th>Previous salary</th><th>New salary</th><th>Reason</th></tr></thead><tbody>{form.salaryHistory.map((item,i)=><tr key={`${item.effectiveDate}-${i}`}><td>{dateText(item.effectiveDate)}</td><td>{money(item.previousSalary)}</td><td>{money(item.newSalary)}</td><td>{item.reason}</td></tr>)}</tbody></table></div>:<p className="modal-subtitle">The first salary entry will be recorded when saved. Later salary changes are appended to history.</p>}</div></>}
  {activeTab === "Bonus details" && <><div className="field full"><div className="client-tab-heading"><div><h3>Bonus history</h3><p>Record each award with its date, amount and reason.</p></div><button className="secondary" type="button" onClick={addBonus}>+ Add bonus</button></div></div>{form.bonusDetails.map((item,i)=><section className="client-profile-panel full" key={`bonus-${i}`}><h3>Bonus {i+1}</h3><div className="form-grid">{field("Bonus date",item.effectiveDate,(v)=>updateBonus(i,"effectiveDate",v),{type:"date"})}{field("Amount (₹)",item.amount,(v)=>updateBonus(i,"amount",v),{type:"number",min:"0",step:"0.01"})}{field("Reason",item.reason,(v)=>updateBonus(i,"reason",v),{full:true})}</div></section>)}</>}
  </div><div className="modal-actions"><button className="secondary" type="button" disabled={busy} onClick={onClose}>Cancel</button><button className="primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save onboarding"}</button></div></form></div>;
}
