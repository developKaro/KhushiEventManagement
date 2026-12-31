import { useMemo, useState } from "react";
import ClientPaymentModal from "./ClientPaymentModal.jsx";
import EventInvestorsTab from "./EventInvestorsTab.jsx";
import { allocationReturn } from "../utils/investorFunding.js";
import { formatMoneyExact as formatMoney } from "../utils/formatters.js";

const formatDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
  : "Date not set";

export default function EventOverviewPage({ event, client, payments, expenses, quotations, vendors, eventVendors, onAddVendorToEvent, onRecordVendorPayment, onRemoveEventVendor, investors, investorTransactions, investorEventAllocations, investorEventSettlements, investorWithdrawals, onSaveInvestorEventAllocation, onVoidInvestorEventAllocation, voidedInvestorEventAllocations, onViewInvestors, onAddPayment, onUpdatePayment, onDeletePayment, onBack, onEdit }) {
  const [activeTab, setActiveTab] = useState("Overview");
  const [paymentEditor, setPaymentEditor] = useState(null);
  const paymentEvents = useMemo(() => [event], [event]);
  const [vendorFormOpen, setVendorFormOpen] = useState(false);
  const [payingVendorId, setPayingVendorId] = useState(null);
  const [vendorPaymentForm, setVendorPaymentForm] = useState({ amount: "", expenseDate: new Date().toISOString().slice(0, 10), notes: "" });
  const [vendorPaymentError, setVendorPaymentError] = useState("");
  const [vendorMode, setVendorMode] = useState(vendors.length ? "existing" : "new");
  const [vendorForm, setVendorForm] = useState({ vendorId: "", name: "", service: "", contactName: "", phone: "", email: "", agreedCost: "", status: "Planning", notes: "" });
  const totalCost = Number(event.budget) || 0;
  const totalPaid = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const hasClientPayment = payments.some((payment) => Number(payment.amount) > 0);
  const totalExpenses = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const vendorCommitments = eventVendors.reduce((sum, link) => sum + (Number(link.agreedCost) || 0), 0);
  const otherCommittedExpenses = expenses.filter((expense) => !expense.eventVendorId).reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const committedEventCosts = vendorCommitments + otherCommittedExpenses;
  const pending = Math.max(totalCost - totalPaid, 0);
  const eventAllocations = investorEventAllocations.filter((item) => String(item.eventId) === String(event.id));
  const settlementsById = new Map(investorEventSettlements.map((item) => [String(item.allocationId), item]));
  const investorPrincipal = eventAllocations.reduce((sum, item) => sum + (Number(item.allocatedAmount) || 0), 0);
  const investorInterest = eventAllocations.reduce((sum, item) => sum + allocationReturn(item, settlementsById.get(String(item.id))), 0);
  const vendorPaid = expenses.filter((item) => item.eventVendorId).reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const vendorPending = eventVendors.reduce((sum, link) => {
    const paid = expenses.filter((item) => String(item.eventVendorId) === String(link.id)).reduce((total, item) => total + (Number(item.amount) || 0), 0);
    return sum + Math.max((Number(link.agreedCost) || 0) - paid, 0);
  }, 0);
  const totalInvestorRepayment = investorPrincipal + investorInterest;
  const investorSettled = eventAllocations.reduce((sum, item) => {
    const settlement = settlementsById.get(String(item.id));
    return sum + (settlement ? (Number(settlement.principalReleased) || 0) + (Number(settlement.interestEarned) || 0) : 0);
  }, 0);
  const investorPendingSettlement = eventAllocations.reduce((sum, item) => settlementsById.has(String(item.id)) ? sum : sum + (Number(item.allocatedAmount) || 0) + allocationReturn(item), 0);
  const clientFullyPaid = totalCost > 0 && totalPaid >= totalCost;
  const finalised = event.status === "Completed" && clientFullyPaid && vendorPending === 0 && eventAllocations.every((item) => settlementsById.has(String(item.id)));
  // Investor funding is tracked separately from operating profit.
  const estimatedProfit = totalCost - committedEventCosts;
  const finalProfitAfterReturn = estimatedProfit - investorInterest;
  const cashProfit = totalPaid - totalExpenses;
  const formatAmount = (value) => Number(value) === 0 ? "₹0" : formatMoney(value);
  const sortedPayments = [...payments].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const sortedQuotations = [...quotations].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const vendorById = new Map(vendors.map((vendor) => [String(vendor.id), vendor]));
  const updateVendorForm = (field) => (inputEvent) => setVendorForm((current) => ({ ...current, [field]: inputEvent.target.value }));
  const recordVendorPayment = async (submitEvent) => {
    submitEvent.preventDefault();
    setVendorPaymentError("");
    if (!hasClientPayment) { setVendorPaymentError("Record the first client payment for this event before recording a vendor payment."); return; }
    const link = eventVendors.find((item) => String(item.id) === String(payingVendorId));
    const vendor = link ? vendorById.get(String(link.vendorId)) : null;
    const amount = Number(vendorPaymentForm.amount);
    if (!link || !vendor) { setVendorPaymentError("Select a vendor assignment first."); return; }
    if (!Number.isFinite(amount) || amount <= 0) { setVendorPaymentError("Enter a payment amount greater than zero."); return; }
    const paidSoFar = expenses.filter((expense) => String(expense.eventVendorId) === String(link.id)).reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
    const remaining = Math.max((Number(link.agreedCost) || 0) - paidSoFar, 0);
    if (Number(link.agreedCost) > 0 && amount > remaining) { setVendorPaymentError(`Payment exceeds the remaining agreed amount of ${formatAmount(remaining)}.`); return; }
    const saved = await onRecordVendorPayment({ eventId: event.id, eventVendorId: link.id, vendorName: vendor.name, description: `Vendor payment — ${vendor.name}`, category: "Vendor payment", amount, expenseDate: vendorPaymentForm.expenseDate, notes: vendorPaymentForm.notes });
    if (saved) {
      setPayingVendorId(null);
      setVendorPaymentForm({ amount: "", expenseDate: new Date().toISOString().slice(0, 10), notes: "" });
    }
  };
  const addVendor = async (submitEvent) => {
    submitEvent.preventDefault();
    const selectedVendor = vendors.find((vendor) => String(vendor.id) === String(vendorForm.vendorId));
    const result = await onAddVendorToEvent({
      eventId: event.id,
      vendorId: vendorMode === "existing" ? vendorForm.vendorId : "",
      vendorData: vendorMode === "new" ? { name: vendorForm.name, service: vendorForm.service, contactName: vendorForm.contactName, phone: vendorForm.phone, email: vendorForm.email, status: "Active" } : null,
      service: vendorForm.service || selectedVendor?.service || "",
      agreedCost: Number(vendorForm.agreedCost) || 0,
      status: vendorForm.status,
      notes: vendorForm.notes,
    });
    if (result) {
      setVendorFormOpen(false);
      setVendorForm({ vendorId: "", name: "", service: "", contactName: "", phone: "", email: "", agreedCost: "", status: "Planning", notes: "" });
    }
  };

  const saveClientPayment = async (data) => {
    const saved = data.id ? await onUpdatePayment(data) : await onAddPayment(data);
    if (saved) setPaymentEditor(null);
  };

  const tabs = [
    { name: "Overview", count: null },
    { name: "Vendors", count: eventVendors.length },
    { name: "Payments", count: payments.length },
    { name: "Investors", count: eventAllocations.length },
    { name: "Quotations", count: quotations.length },
  ];

  return (
    <section className="client-details-page event-overview-page">
      <div className="client-details-heading">
        <button className="secondary back-to-clients" type="button" onClick={onBack}>← Back to events</button>
        <div className="client-details-title-row">
          <div><div className="eyebrow">Event overview</div><h1>{event.name}</h1></div>
          <div className="top-actions"><button className="secondary" type="button" onClick={onEdit}>Edit event</button><span className={`event-status-badge ${(event.status || "Planning").toLowerCase().replaceAll(" ", "-")}`}>{event.status || "Planning"}</span></div>
        </div>
      </div>

      <section className="detail-summary-grid" aria-label="Event financial summary">
        <div className="detail-summary-card"><span>Approved quotation total</span><strong>{formatMoney(totalCost)}</strong></div>
        <div className="detail-summary-card"><span>Amount received</span><strong>{formatAmount(totalPaid)}</strong></div>
        <div className="detail-summary-card pending-summary"><span>Pending amount</span><strong>{formatAmount(pending)}</strong></div>
        <div className="detail-summary-card"><span>Committed event costs</span><strong>{formatAmount(committedEventCosts)}</strong></div>
        <div className="detail-summary-card"><span>Paid expenses</span><strong>{formatAmount(totalExpenses)}</strong></div>
        <div className="detail-summary-card"><span>Vendor payment pending</span><strong>{formatAmount(vendorPending)}</strong></div>
        <div className="detail-summary-card"><span>Investor principal for event</span><strong>{formatAmount(investorPrincipal)}</strong></div>
        <div className="detail-summary-card"><span>Investor interest / return</span><strong>{formatAmount(investorInterest)}</strong></div>
        <div className="detail-summary-card"><span>Investor total at settlement</span><strong>{formatAmount(investorPrincipal + investorInterest)}</strong></div>
        <div className="detail-summary-card"><span>Investor amount settled</span><strong>{formatAmount(investorSettled)}</strong></div>
        <div className="detail-summary-card"><span>Investor settlement pending</span><strong>{formatAmount(investorPendingSettlement)}</strong></div>
        <div className="detail-summary-card"><span>Projected profit</span><strong>{formatAmount(estimatedProfit)}</strong></div>
        {finalised && <div className="detail-summary-card"><span>Final profit after investor return</span><strong>{formatAmount(finalProfitAfterReturn)}</strong></div>}
        <div className="detail-summary-card"><span>Client receipts less expenses</span><strong>{formatAmount(cashProfit)}</strong></div>
      </section>
      <p className="modal-subtitle">Projected profit = approved quotation total − vendor agreed costs − other event expenses. Investor principal and returns are tracked separately and do not reduce projected profit. Final profit after investor return deducts only the investor interest once settlement is complete.</p>

      <section className="panel client-tabs-panel">
        <div className="client-tab-list" role="tablist" aria-label="Event records">
          {tabs.map(({ name, count }) => (
            <button
              key={name}
              id={`event-tab-${name.toLowerCase()}`}
              className={`client-tab ${activeTab === name ? "active" : ""}`}
              role="tab"
              aria-selected={activeTab === name}
              aria-controls={`event-panel-${name.toLowerCase()}`}
              onClick={() => setActiveTab(name)}
            >
              {name}
              {count !== null && <span>{count}</span>}
            </button>
          ))}
        </div>

        {activeTab === "Overview" ? (
          <div id="event-panel-overview" className="client-tab-content" role="tabpanel" aria-labelledby="event-tab-overview">
            <div className="client-tab-heading"><div><h2>Event and client details</h2><p>Key information and contacts linked to this event.</p></div></div>
            <div className="client-profile-panel event-profile-panel">
              <div className="client-profile-top"><div><div className="panel-title">{event.name}</div><div className="panel-sub">{event.type || "Event"} · {formatDate(event.date)}</div></div><span className={`event-status-badge ${(event.status || "Planning").toLowerCase().replaceAll(" ", "-")}`}>{event.status || "Planning"}</span></div>
              <div className="client-info-grid">
                <div className="client-info-item"><span>Client</span><strong>{client?.name || event.client || "Not linked"}</strong></div>
                <div className="client-info-item"><span>Client type</span><strong>{client?.type || "Not provided"}</strong></div>
                <div className="client-info-item"><span>Event type</span><strong>{event.type || "Not provided"}</strong></div>
                <div className="client-info-item"><span>Event date</span><strong>{formatDate(event.date)}</strong></div>
                <div className="client-info-item"><span>Venue / city</span><strong>{event.venue || "Not provided"}</strong></div>
                <div className="client-info-item"><span>Client phone</span><strong>{client?.phone || "Not provided"}</strong></div>
                <div className="client-info-item"><span>Client email</span><strong>{client?.email || "Not provided"}</strong></div>
                {client?.type === "Company" && <>
                  <div className="client-info-item"><span>Company name</span><strong>{client.companyName || client.name}</strong></div>
                  <div className="client-info-item"><span>GST details</span><strong>{client.gstDetails || "Not provided"}</strong></div>
                </>}
                {client?.notes && <div className="client-info-item client-info-notes"><span>Client notes</span><strong>{client.notes}</strong></div>}
              </div>
            </div>
            <section className="client-profile-panel event-profile-panel">
              <div className="client-tab-heading"><div><h2>Event financial breakdown</h2><p>Client collections, vendor obligations and investor funding.</p></div></div>
              <div className="client-info-grid">
                <div className="client-info-item"><span>Client balance to collect</span><strong>{formatAmount(pending)}</strong></div>
                <div className="client-info-item"><span>Vendor costs agreed</span><strong>{formatAmount(vendorCommitments)}</strong></div>
                <div className="client-info-item"><span>Vendor payments recorded</span><strong>{formatAmount(vendorPaid)}</strong></div>
                <div className="client-info-item"><span>Vendor balance to pay</span><strong>{formatAmount(vendorPending)}</strong></div>
                <div className="client-info-item"><span>Other event expenses</span><strong>{formatAmount(otherCommittedExpenses)}</strong></div>
                <div className="client-info-item"><span>Investor principal (allocated)</span><strong>{formatAmount(investorPrincipal)}</strong></div>
                <div className="client-info-item"><span>Investor return (interest)</span><strong>{formatAmount(investorInterest)}</strong></div>
                <div className="client-info-item"><span>Total investor repayment</span><strong>{formatAmount(totalInvestorRepayment)}</strong></div>
                <div className="client-info-item"><span>Projected profit</span><strong>{formatAmount(estimatedProfit)}</strong></div>
                {finalised && <div className="client-info-item"><span>Final profit after investor return</span><strong>{formatAmount(finalProfitAfterReturn)}</strong></div>}
              </div>
            </section>
          </div>
        ) : activeTab === "Vendors" ? (
          <div id="event-panel-vendors" className="client-tab-content" role="tabpanel" aria-labelledby="event-tab-vendors">
            <div className="client-tab-heading"><div><h2>Event vendors</h2><p>Track agreed amounts and vendor payments as event expenses.</p>{!["Confirmed", "Inprogress"].includes(event.status) && <p className="modal-subtitle">A confirmed quotation is required before adding vendors.</p>}</div><button className="primary" type="button" disabled={!["Confirmed", "Inprogress"].includes(event.status)} onClick={() => setVendorFormOpen((open) => !open)}><span className="plus">+</span>{vendorFormOpen ? "Close form" : "Add vendor"}</button></div>
            {!hasClientPayment && <p className="modal-subtitle" role="status">Record the first client payment for this event in the Payments tab to enable vendor payments.</p>}
            {vendorFormOpen && <form className="client-profile-panel" onSubmit={addVendor}>
              <div className="form-grid">
                <div className="field full"><label>Vendor source</label><div className="top-actions"><button className={vendorMode === "existing" ? "primary" : "secondary"} type="button" onClick={() => setVendorMode("existing")}>Choose existing vendor</button><button className={vendorMode === "new" ? "primary" : "secondary"} type="button" onClick={() => setVendorMode("new")}>Create new vendor</button></div></div>
                {vendorMode === "existing" ? <div className="field full"><label htmlFor="event-vendor-select">Vendor *</label><select id="event-vendor-select" className="control" value={vendorForm.vendorId} onChange={(inputEvent) => { const vendor = vendors.find((item) => String(item.id) === inputEvent.target.value); setVendorForm((current) => ({ ...current, vendorId: inputEvent.target.value, service: vendor?.service || "" })); }} required><option value="">Select a vendor</option>{vendors.filter((vendor) => vendor.status === "Active" && !eventVendors.some((link) => String(link.vendorId) === String(vendor.id))).map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name} · {vendor.service}</option>)}</select>{!vendors.some((vendor) => vendor.status === "Active" && !eventVendors.some((link) => String(link.vendorId) === String(vendor.id))) && <small className="modal-subtitle">No unassigned active vendors are available. Create a new vendor or add one in the Vendors workspace.</small>}</div> : <>
                  <div className="field"><label htmlFor="event-vendor-name">Vendor name *</label><input id="event-vendor-name" className="control" value={vendorForm.name} onChange={updateVendorForm("name")} required /></div>
                  <div className="field"><label htmlFor="event-vendor-service">Service *</label><input id="event-vendor-service" className="control" value={vendorForm.service} onChange={updateVendorForm("service")} placeholder="Catering, decor, photography" required /></div>
                  <div className="field"><label htmlFor="event-vendor-contact">Contact name</label><input id="event-vendor-contact" className="control" value={vendorForm.contactName} onChange={updateVendorForm("contactName")} /></div>
                  <div className="field"><label htmlFor="event-vendor-phone">Phone</label><input id="event-vendor-phone" type="tel" className="control" value={vendorForm.phone} onChange={updateVendorForm("phone")} /></div>
                  <div className="field full"><label htmlFor="event-vendor-email">Email</label><input id="event-vendor-email" type="email" className="control" value={vendorForm.email} onChange={updateVendorForm("email")} /></div>
                </>}
                <div className="field"><label htmlFor="event-vendor-cost">Agreed amount (₹) *</label><input id="event-vendor-cost" type="number" min="0.01" step="0.01" className="control" value={vendorForm.agreedCost} onChange={updateVendorForm("agreedCost")} required /></div>
                <div className="field"><label htmlFor="event-vendor-status">Status</label><select id="event-vendor-status" className="control" value={vendorForm.status} onChange={updateVendorForm("status")}><option>Planning</option><option>Confirmed</option><option>Completed</option><option>Cancelled</option></select></div>
                <div className="field full"><label htmlFor="event-vendor-notes">Notes</label><textarea id="event-vendor-notes" className="control quotation-textarea" value={vendorForm.notes} onChange={updateVendorForm("notes")} /></div>
              </div>
              <div className="modal-actions"><button className="secondary" type="button" onClick={() => setVendorFormOpen(false)}>Cancel</button><button className="primary" type="submit">Add to event</button></div>
            </form>}
            {hasClientPayment && payingVendorId && (() => { const link = eventVendors.find((item) => String(item.id) === String(payingVendorId)); const vendor = link ? vendorById.get(String(link.vendorId)) : null; const paid = link ? expenses.filter((expense) => String(expense.eventVendorId) === String(link.id)).reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0) : 0; const due = Math.max((Number(link?.agreedCost) || 0) - paid, 0); return link && vendor ? <form className="client-profile-panel" onSubmit={recordVendorPayment}><div className="client-tab-heading"><div><h3>Record payment · {vendor.name}</h3><p>Payments are added to this event’s Expenses.</p></div></div><div className="form-grid"><div className="field"><label>Agreed amount</label><div className="control investor-allocation-preview">{formatAmount(link.agreedCost)}</div></div><div className="field"><label>Paid so far</label><div className="control investor-allocation-preview">{formatAmount(paid)}</div></div><div className="field"><label>Remaining</label><div className="control investor-allocation-preview">{formatAmount(due)}</div></div><div className="field"><label htmlFor="vendor-payment-amount">Payment amount (₹) *</label><input id="vendor-payment-amount" className="control" type="number" min="0.01" step="0.01" value={vendorPaymentForm.amount} onChange={(inputEvent) => setVendorPaymentForm((current) => ({ ...current, amount: inputEvent.target.value }))} required /></div><div className="field"><label htmlFor="vendor-payment-date">Payment date *</label><input id="vendor-payment-date" className="control" type="date" value={vendorPaymentForm.expenseDate} onChange={(inputEvent) => setVendorPaymentForm((current) => ({ ...current, expenseDate: inputEvent.target.value }))} required /></div><div className="field full"><label htmlFor="vendor-payment-notes">Notes</label><textarea id="vendor-payment-notes" className="control quotation-textarea" value={vendorPaymentForm.notes} onChange={(inputEvent) => setVendorPaymentForm((current) => ({ ...current, notes: inputEvent.target.value }))} /></div></div>{vendorPaymentError && <div className="auth-alert" role="alert">{vendorPaymentError}</div>}<div className="modal-actions"><button className="secondary" type="button" onClick={() => { setPayingVendorId(null); setVendorPaymentError(""); }}>Cancel</button><button className="primary" type="submit">Save payment</button></div></form> : null; })()}
            {eventVendors.length ? <div className="payment-table-wrap"><table className="payment-table"><thead><tr><th>Vendor</th><th>Service</th><th>Agreed amount</th><th>Paid</th><th>Remaining</th><th>Status</th><th>Actions</th></tr></thead><tbody>{eventVendors.map((link) => { const vendor = vendorById.get(String(link.vendorId)); const paid = expenses.filter((expense) => String(expense.eventVendorId) === String(link.id)).reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0); const due = Math.max((Number(link.agreedCost) || 0) - paid, 0); const hasPayments = paid > 0; return <tr key={link.id}><td>{vendor?.name || "Vendor"}{hasPayments && <div className="panel-sub">{expenses.filter((expense) => String(expense.eventVendorId) === String(link.id)).map((expense) => `${formatDate(expense.expenseDate)}: ${formatAmount(expense.amount)}`).join(" · ")}</div>}</td><td>{link.service || vendor?.service || "—"}</td><td className="payment-amount">{formatAmount(link.agreedCost)}</td><td className="payment-amount">{formatAmount(paid)}</td><td>{formatAmount(due)}</td><td>{link.status}</td><td><div className="record-actions"><button className="client-action" type="button" disabled={!hasClientPayment || (Number(link.agreedCost) > 0 && due <= 0)} title={!hasClientPayment ? "Record the first client payment to enable vendor payments." : due <= 0 ? "Vendor balance is already paid." : "Record vendor payment"} onClick={() => { setVendorPaymentError(""); setVendorPaymentForm({ amount: "", expenseDate: new Date().toISOString().slice(0, 10), notes: "" }); setPayingVendorId(link.id); }}>Record payment</button><button className="client-action" type="button" disabled={hasPayments} title={hasPayments ? "Keep this assignment to preserve its payment history." : "Remove from event"} onClick={() => onRemoveEventVendor(link)}>Remove</button></div></td></tr>; })}</tbody></table></div> : !vendorFormOpen && <div className="empty detail-empty">No vendors are assigned to this event yet.</div>}
          </div>
        ) : activeTab === "Investors" ? (
          <div id="event-panel-investors" className="client-tab-content" role="tabpanel" aria-labelledby="event-tab-investors">
            <EventInvestorsTab event={event} investors={investors} transactions={investorTransactions}
              allocations={investorEventAllocations} settlements={investorEventSettlements}
              withdrawals={investorWithdrawals} voidedAllocations={voidedInvestorEventAllocations.filter((item) => String(item.eventId) === String(event.id))} onSave={onSaveInvestorEventAllocation} onVoid={onVoidInvestorEventAllocation} onViewInvestors={onViewInvestors} />
          </div>
        ) : activeTab === "Payments" ? (
          <div id="event-panel-payments" className="client-tab-content" role="tabpanel" aria-labelledby="event-tab-payments">
            <div className="client-tab-heading"><div><h2>Payments</h2><p>Client payments received for this event.</p></div><button className="primary" type="button" disabled={!event.clientId} onClick={() => setPaymentEditor({ payment: null })}><span className="plus">+</span> Add payment</button></div>
            <div className="payment-balance-preview">
              <div><span>Event total</span><strong>{formatAmount(totalCost)}</strong></div>
              <div><span>Received</span><strong>{formatAmount(totalPaid)}</strong></div>
              <div className="balance-after"><span>Pending</span><strong>{formatAmount(pending)}</strong></div>
            </div>
            {!event.clientId && <p className="modal-subtitle">Link a client to this event before recording a payment.</p>}
            {sortedPayments.length ? (
              <div className="payment-table-wrap">
                <table className="payment-table">
                  <thead><tr><th>Date</th><th>Amount received</th><th>Method</th><th>Reference</th><th>Notes</th><th>Actions</th></tr></thead>
                  <tbody>{sortedPayments.map((payment) => (
                    <tr key={payment.id}><td>{formatDate(payment.date)}</td><td className="payment-amount">{formatMoney(payment.amount)}</td><td>{payment.method || "—"}</td><td>{payment.reference || "—"}</td><td>{payment.notes || "—"}</td><td><div className="record-actions"><button className="client-action" type="button" onClick={() => setPaymentEditor({ payment })}>Edit</button><button className="client-action danger-action" type="button" onClick={() => { if (window.confirm("Delete this payment? This cannot be undone.")) onDeletePayment(payment); }}>Delete</button></div></td></tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <div className="empty detail-empty">No payments have been recorded for this event.</div>}
          </div>
        ) : (
          <div id="event-panel-quotations" className="client-tab-content" role="tabpanel" aria-labelledby="event-tab-quotations">
            <div className="client-tab-heading"><div><h2>Quotations</h2><p>Quotations associated with this event.</p></div></div>
            {sortedQuotations.length ? (
              <div className="payment-table-wrap">
                <table className="payment-table quotation-table">
                  <thead><tr><th>Quotation ID</th><th>Title</th><th>Amount</th><th>Status</th><th>Valid until</th></tr></thead>
                  <tbody>{sortedQuotations.map((quotation) => (
                    <tr key={quotation.id}>
                      <td>{quotation.quotationNumber}</td><td>{quotation.title}</td><td className="payment-amount">{formatMoney(quotation.amount)}</td>
                      <td><span className={`quotation-status status-${quotation.status.toLowerCase().replaceAll(" ", "-")}`}>{quotation.status}</span></td>
                      <td>{quotation.validUntil ? formatDate(quotation.validUntil) : "—"}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <div className="empty detail-empty">No quotations have been created for this event.</div>}
          </div>
        )}
      </section>
      {paymentEditor && event.clientId && <ClientPaymentModal
        client={client || { id: event.clientId, name: event.client || "Client" }}
        payment={paymentEditor.payment}
        events={paymentEvents}
        payments={payments}
        initialEventId={event.id}
        onClose={() => setPaymentEditor(null)}
        onSave={saveClientPayment}
      />}
    </section>
  );
}
