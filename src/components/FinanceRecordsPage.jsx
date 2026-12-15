import { useMemo, useState } from "react";
import { formatMoney } from "../utils/formatters.js";

const today = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

const displayDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  : "—";

const emptyExpense = () => ({ description: "", category: "General", vendorName: "", amount: "", expenseDate: today(), eventId: "", notes: "" });
const emptyInvestorTransaction = (investor) => ({ investorId: investor?.id || "", investorName: investor?.name || "", transactionType: "Investment", amount: "", transactionDate: today(), eventId: "", notes: "" });

export default function FinanceRecordsPage({
  events,
  investors,
  expenses,
  investorTransactions,
  investorEventSettlements = [],
  investorWithdrawals = [],
  onNavigate,
  onSaveExpense,
  onDeleteExpense,
  onSaveInvestorTransaction,
}) {
  const [activeTab, setActiveTab] = useState("Expenses");
  const [modalType, setModalType] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState("");

  const invested = investorTransactions.filter((item) => (item.transactionType === "Investment" || item.transactionType === "Top-up")).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const principalAdjustments = investorTransactions.filter((item) => item.transactionType === "Principal Adjustment").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const returned = investorTransactions.filter((item) => item.transactionType === "Return").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const principalWithdrawn = investorWithdrawals.reduce((sum, item) => sum + Number(item.principalComponent || 0), 0);
  const interestEarned = investorEventSettlements.reduce((sum, item) => sum + Number(item.interestEarned || 0), 0);
  const interestWithdrawn = investorWithdrawals.reduce((sum, item) => sum + Number(item.interestComponent || 0), 0);
  const returnable = Math.max(invested + principalAdjustments - returned - principalWithdrawn + interestEarned - interestWithdrawn, 0);
  const totalExpenses = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const eventNames = useMemo(() => new Map(events.map((event) => [String(event.id), event.name])), [events]);
  const investorGroups = useMemo(() => {
    const groups = new Map();
    for (const item of investorTransactions) {
      const key = item.investorName.trim().toLowerCase();
      const group = groups.get(key) || { invested: 0, returned: 0 };
      if (item.transactionType === "Investment" || item.transactionType === "Top-up") group.invested += Number(item.amount || 0);
      if (item.transactionType === "Return") group.returned += Number(item.amount || 0);
      groups.set(key, group);
    }
    return groups;
  }, [investorTransactions]);

  const startAdd = (type) => {
    setModalType(type);
    setEditingRecord(null);
    setForm(type === "expense" ? emptyExpense() : emptyInvestorTransaction(investors.find((investor) => investor.status === "Active")));
    setError("");
  };

  const startEdit = (type, record) => {
    setModalType(type);
    setEditingRecord(record);
    setForm(type === "expense" ? { ...emptyExpense(), ...record } : { ...emptyInvestorTransaction(), ...record });
    setError("");
  };

  const closeModal = () => {
    setModalType(null);
    setEditingRecord(null);
    setError("");
  };

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    if (modalType === "expense") {
      const saved = await onSaveExpense({ ...form, id: editingRecord?.id, amount });
      if (saved) closeModal();
      return;
    }

    const selectedInvestor = investors.find((investor) => String(investor.id) === String(form.investorId));
    if (!selectedInvestor) {
      setError("Add an investor profile before recording an investment.");
      return;
    }
    if ((form.transactionType === "Investment" || form.transactionType === "Top-up") && amount < 100000) {
      setError("Each investment and top-up must be at least ₹1,00,000.");
      return;
    }
    if ((form.transactionType === "Investment" || form.transactionType === "Top-up") && selectedInvestor.status !== "Active") {
      setError("Only Active investors can add an investment or top-up.");
      return;
    }
    const key = selectedInvestor.name.trim().toLowerCase();
    const group = investorGroups.get(key) || { invested: 0, returned: 0 };
    const currentAmount = editingRecord ? Number(editingRecord.amount || 0) : 0;
    if (form.transactionType !== "Return") {
      const otherInvested = group.invested - (editingRecord?.transactionType === "Investment" ? currentAmount : 0);
      const otherReturned = group.returned - (editingRecord?.transactionType === "Return" ? currentAmount : 0);
      if (otherInvested + amount < otherReturned) {
        setError("Investment amount cannot be below the amount already returned.");
        return;
      }
    }
    const saved = await onSaveInvestorTransaction({ ...form, investorId: selectedInvestor.id, investorName: selectedInvestor.name, amount });
    if (saved) closeModal();
  };

  const removeExpense = async (record) => {
    if (!window.confirm("Delete this expense record?")) return;
    await onDeleteExpense(record);
  };

  return (
    <section className="client-details-page finance-records-page">
      <section className="welcome clients-welcome">
        <div><div className="eyebrow">Financial records</div><h1>Budget &amp; payments</h1><p>Record business expenses, investor contributions, and returns to keep dashboard figures current.</p></div>
      </section>

      <div className="client-summary-row finance-summary-row">
        <div className="client-summary"><span>Recorded expenses</span><strong>{formatMoney(totalExpenses)}</strong></div>
        <div className="client-summary"><span>Investor principal invested</span><strong>{formatMoney(invested)}</strong></div>
        <div className="client-summary"><span>Principal returned</span><strong>{formatMoney(returned + principalWithdrawn)}</strong></div>
        <div className="client-summary"><span>Principal corrections</span><strong>{formatMoney(principalAdjustments)}</strong></div>
        <div className="client-summary"><span>Interest earned</span><strong>{formatMoney(interestEarned)}</strong></div>
        <div className="client-summary"><span>Investor balance due</span><strong>{formatMoney(returnable)}</strong></div>
      </div>

      <section className="panel client-tabs-panel">
        <div className="client-tab-list" role="tablist" aria-label="Financial records">
          {["Expenses", "Investor funds"].map((tab) => (
            <button
              key={tab}
              className={`client-tab ${activeTab === tab ? "active" : ""}`}
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
            >{tab}<span>{tab === "Expenses" ? expenses.length : investorTransactions.length}</span></button>
          ))}
        </div>

        {activeTab === "Expenses" ? (
          <div className="client-tab-content">
            <div className="client-tab-heading"><div><h2>Expenses</h2><p>Profit on the dashboard is receipts minus recorded expenses.</p></div><button className="primary" type="button" onClick={() => startAdd("expense")}><span className="plus">+</span>Add expense</button></div>
            {expenses.length ? (
              <div className="payment-table-wrap"><table className="payment-table">
                <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Event</th><th>Vendor</th><th>Amount</th><th>Actions</th></tr></thead>
                <tbody>{[...expenses].sort((a, b) => String(b.expenseDate).localeCompare(String(a.expenseDate))).map((item) => (
                  <tr key={item.id}><td>{displayDate(item.expenseDate)}</td><td>{item.description}</td><td>{item.category}</td><td>{eventNames.get(String(item.eventId)) || "General"}</td><td>{item.vendorName || "—"}</td><td className="payment-amount">{formatMoney(item.amount)}</td><td><button className="client-action" type="button" onClick={() => startEdit("expense", item)}>Edit</button> <button className="client-action danger-action" type="button" onClick={() => removeExpense(item)}>Delete</button></td></tr>
                ))}</tbody>
              </table></div>
            ) : <div className="empty detail-empty">No expense records yet. Add an expense to include it in the profit calculation.</div>}
          </div>
        ) : (
          <div className="client-tab-content">
            <div className="client-tab-heading"><div><h2>Investor funds</h2><p>Event completion releases allocated principal and records interest earned.</p></div><button className="primary" type="button" onClick={() => investors.length ? startAdd("investor") : onNavigate("Investors")}><span className="plus">+</span>{investors.length ? "Record transaction" : "Add investor"}</button></div>
            {investorTransactions.length ? (
              <div className="payment-table-wrap"><table className="payment-table">
                <thead><tr><th>Date</th><th>Investor</th><th>Transaction</th><th>Event</th><th>Notes</th><th>Amount</th></tr></thead>
                <tbody>{[...investorTransactions].sort((a, b) => String(b.transactionDate).localeCompare(String(a.transactionDate))).map((item) => (
                  <tr key={item.id}><td>{displayDate(item.transactionDate)}</td><td>{item.investorName}</td><td><span className={`quotation-status ${item.transactionType === "Return" ? "status-rejected" : "status-confirmed"}`}>{item.transactionType}</span></td><td>{eventNames.get(String(item.eventId)) || "General"}</td><td>{item.notes || "—"}</td><td className="payment-amount">{formatMoney(item.amount)}</td></tr>
                ))}</tbody>
              </table></div>
            ) : <div className="empty detail-empty">{investors.length ? "No investor transactions yet. Record an investment to track the investor balance." : <>Add an investor profile before recording investor funds. <button type="button" className="client-action" onClick={() => onNavigate("Investors")}>Open Investors</button></>}</div>}
          </div>
        )}
      </section>

      {modalType && (
        <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeModal()}>
          <form className="modal wide-modal" onSubmit={submit} aria-labelledby="finance-modal-title">
            <div className="modal-head"><div><h2 id="finance-modal-title">{editingRecord ? "Edit" : "Add"} {modalType === "expense" ? "expense" : "investor transaction"}</h2><p className="modal-subtitle">Record the amount and date for accurate dashboard totals.</p></div><button className="close" type="button" onClick={closeModal} aria-label="Close">×</button></div>
            {modalType === "expense" ? (
              <div className="form-grid">
                <div className="field full"><label htmlFor="expense-description">Description *</label><input className="control" id="expense-description" value={form.description || ""} onChange={update("description")} required /></div>
                <div className="field"><label htmlFor="expense-category">Category</label><select className="control" id="expense-category" value={form.category || "General"} onChange={update("category")}>{["General", "Vendor", "Venue", "Travel", "Food", "Marketing", "Equipment", "Staff", "Other"].map((value) => <option key={value}>{value}</option>)}</select></div>
                <div className="field"><label htmlFor="expense-amount">Amount (₹) *</label><input className="control" id="expense-amount" type="number" min="0.01" step="0.01" value={form.amount || ""} onChange={update("amount")} required /></div>
                <div className="field"><label htmlFor="expense-date">Date *</label><input className="control" id="expense-date" type="date" value={form.expenseDate || today()} onChange={update("expenseDate")} required /></div>
                <div className="field"><label htmlFor="expense-vendor">Vendor (optional)</label><input className="control" id="expense-vendor" value={form.vendorName || ""} onChange={update("vendorName")} /></div>
                <div className="field"><label htmlFor="expense-event">Event (optional)</label><select className="control" id="expense-event" value={form.eventId || ""} onChange={update("eventId")}><option value="">General / no event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}</select></div>
                <div className="field full"><label htmlFor="expense-notes">Notes</label><textarea className="control quotation-textarea" id="expense-notes" value={form.notes || ""} onChange={update("notes")} /></div>
              </div>
            ) : (
              <div className="form-grid">
                <div className="field"><label htmlFor="investor-name">Investor *</label><select className="control" id="investor-name" value={form.investorId || ""} onChange={(event) => { const selected = investors.find((investor) => String(investor.id) === String(event.target.value)); setForm((current) => ({ ...current, investorId: event.target.value, investorName: selected?.name || "" })); }} required><option value="">Select investor</option>{investors.map((investor) => <option key={investor.id} value={investor.id}>{investor.investorCode} · {investor.name}</option>)}</select></div>
                <div className="field"><label htmlFor="investor-transaction-type">Transaction type *</label><select className="control" id="investor-transaction-type" value={form.transactionType || "Investment"} onChange={update("transactionType")}><option>Investment</option><option>Top-up</option><option>Return</option><option>Principal Adjustment</option></select></div>
                <div className="field"><label htmlFor="investor-amount">Amount (₹) *</label><input className="control" id="investor-amount" type="number" min={form.transactionType === "Investment" || form.transactionType === "Top-up" ? "100000" : "0.01"} step="0.01" value={form.amount || ""} onChange={update("amount")} required /></div>
                <div className="field"><label htmlFor="investor-date">Date *</label><input className="control" id="investor-date" type="date" value={form.transactionDate || today()} onChange={update("transactionDate")} required /></div>
                <div className="field"><label htmlFor="investor-event">Event (optional)</label><select className="control" id="investor-event" value={form.eventId || ""} onChange={update("eventId")}><option value="">General / no event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}</select></div>
                <div className="field full"><label htmlFor="investor-notes">Notes</label><textarea className="control quotation-textarea" id="investor-notes" value={form.notes || ""} onChange={update("notes")} /></div>
              </div>
            )}
            {error && <div className="auth-alert" role="alert">{error}</div>}
            <div className="modal-actions"><button className="secondary" type="button" onClick={closeModal}>Cancel</button><button className="primary" type="submit">Save record</button></div>
          </form>
        </div>
      )}
    </section>
  );
}
