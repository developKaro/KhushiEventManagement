import { useMemo, useState } from "react";
import { formatMoney } from "../utils/formatters.js";

const today = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

const formatDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  : "—";

const investorKey = (value) => String(value || "").trim().toLowerCase();

export default function InvestorsPage({ events, investorTransactions, onSaveInvestorTransaction, onDeleteInvestorTransaction }) {
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState(null);
  const [activeTab, setActiveTab] = useState("Overview");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState("");

  const investors = useMemo(() => {
    const grouped = new Map();
    for (const record of investorTransactions) {
      const key = investorKey(record.investorName);
      if (!key) continue;
      const investor = grouped.get(key) || {
        key,
        name: record.investorName.trim(),
        invested: 0,
        returned: 0,
        transactions: [],
      };
      if (record.transactionType === "Investment") investor.invested += Number(record.amount) || 0;
      if (record.transactionType === "Return") investor.returned += Number(record.amount) || 0;
      investor.transactions.push(record);
      grouped.set(key, investor);
    }
    return [...grouped.values()]
      .map((investor) => ({ ...investor, returnable: Math.max(investor.invested - investor.returned, 0) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [investorTransactions]);

  const totalInvested = investorTransactions
    .filter((record) => record.transactionType === "Investment")
    .reduce((sum, record) => sum + (Number(record.amount) || 0), 0);
  const totalReturned = investorTransactions
    .filter((record) => record.transactionType === "Return")
    .reduce((sum, record) => sum + (Number(record.amount) || 0), 0);
  const selectedInvestor = investors.find((investor) => investor.key === selectedKey) || null;
  const filteredInvestors = investors.filter((investor) => (
    `${investor.name} ${investor.transactions.map((record) => record.notes || "").join(" ")}`
      .toLowerCase().includes(query.toLowerCase())
  ));
  const eventNames = useMemo(() => new Map(events.map((event) => [String(event.id), event.name])), [events]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      investorName: selectedInvestor?.name || "",
      transactionType: "Investment",
      amount: "",
      transactionDate: today(),
      eventId: "",
      notes: "",
    });
    setError("");
    setShowModal(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    setForm({
      investorName: record.investorName,
      transactionType: record.transactionType,
      amount: record.amount,
      transactionDate: record.transactionDate || today(),
      eventId: record.eventId || "",
      notes: record.notes || "",
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    setError("");
  };

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const name = form.investorName.trim();
    const amount = Number(form.amount);
    if (!name) return setError("Investor name is required.");
    if (!Number.isFinite(amount) || amount <= 0) return setError("Enter an amount greater than zero.");

    const key = investorKey(name);
    const grouped = investors.find((item) => item.key === key) || { invested: 0, returned: 0 };
    const editingIsSameInvestor = editing && investorKey(editing.investorName) === key;
    const investedBefore = grouped.invested - (editingIsSameInvestor && editing.transactionType === "Investment" ? Number(editing.amount) : 0);
    const returnedBefore = grouped.returned - (editingIsSameInvestor && editing.transactionType === "Return" ? Number(editing.amount) : 0);

    if (form.transactionType === "Return" && amount > investedBefore - returnedBefore) {
      return setError(`Return exceeds the available balance of ${formatMoney(Math.max(investedBefore - returnedBefore, 0))}.`);
    }
    if (form.transactionType === "Investment" && investedBefore + amount < returnedBefore) {
      return setError("Investment cannot be lower than the amount already returned.");
    }

    const saved = await onSaveInvestorTransaction({
      ...form,
      id: editing?.id,
      investorName: name,
      amount,
      eventId: form.eventId || null,
    });
    if (saved) closeModal();
  };

  const remove = async (record) => {
    if (!window.confirm("Delete this investor transaction?")) return;
    await onDeleteInvestorTransaction(record);
  };

  const selectInvestor = (investor) => {
    setSelectedKey(investor.key);
    setActiveTab("Overview");
  };

  return (
    <section className="client-details-page investors-page">
      {selectedInvestor ? (
        <>
          <div className="client-details-heading">
            <button className="secondary back-to-clients" type="button" onClick={() => setSelectedKey(null)}>← Back to investors</button>
            <div className="client-details-title-row">
              <div><div className="eyebrow">Investor profile</div><h1>{selectedInvestor.name}</h1></div>
              <button className="primary" type="button" onClick={openAdd}><span className="plus">+</span>Record transaction</button>
            </div>
          </div>
          <section className="detail-summary-grid" aria-label="Investor balance">
            <div className="detail-summary-card"><span>Total investment</span><strong>{formatMoney(selectedInvestor.invested)}</strong></div>
            <div className="detail-summary-card"><span>Returned</span><strong>{formatMoney(selectedInvestor.returned)}</strong></div>
            <div className="detail-summary-card pending-summary"><span>Returnable</span><strong>{formatMoney(selectedInvestor.returnable)}</strong></div>
          </section>

          <section className="panel client-tabs-panel">
            <div className="client-tab-list" role="tablist" aria-label="Investor information">
              {["Overview", "Transactions"].map((tab) => (
                <button
                  key={tab}
                  className={`client-tab ${activeTab === tab ? "active" : ""}`}
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                >{tab}{tab === "Transactions" && <span>{selectedInvestor.transactions.length}</span>}</button>
              ))}
            </div>

            {activeTab === "Overview" ? (
              <div className="client-tab-content">
                <div className="client-tab-heading"><div><h2>Investment overview</h2><p>Contribution and return summary for this investor.</p></div></div>
                <div className="client-profile-panel">
                  <div className="client-profile-top"><div><div className="panel-title">{selectedInvestor.name}</div><div className="panel-sub">{selectedInvestor.transactions.length} recorded transaction{selectedInvestor.transactions.length === 1 ? "" : "s"}</div></div></div>
                  <div className="client-info-grid">
                    <div className="client-info-item"><span>Total invested</span><strong>{formatMoney(selectedInvestor.invested)}</strong></div>
                    <div className="client-info-item"><span>Total returned</span><strong>{formatMoney(selectedInvestor.returned)}</strong></div>
                    <div className="client-info-item"><span>Amount returnable</span><strong>{formatMoney(selectedInvestor.returnable)}</strong></div>
                    <div className="client-info-item"><span>Latest transaction</span><strong>{formatDate([...selectedInvestor.transactions].sort((a, b) => String(b.transactionDate).localeCompare(String(a.transactionDate)))[0]?.transactionDate)}</strong></div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="client-tab-content">
                <div className="client-tab-heading"><div><h2>Transactions</h2><p>Investments and returns recorded for {selectedInvestor.name}.</p></div><button className="primary" type="button" onClick={openAdd}><span className="plus">+</span>Record transaction</button></div>
                <InvestorTransactionsTable records={selectedInvestor.transactions} eventNames={eventNames} onEdit={openEdit} onDelete={remove} />
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <section className="welcome clients-welcome">
            <div><div className="eyebrow">Finance workspace</div><h1>Investors</h1><p>Track investor contributions, returns, and outstanding balances.</p></div>
            <button className="primary" type="button" onClick={openAdd}><span className="plus">+</span>Record transaction</button>
          </section>
          <div className="client-summary-row">
            <div className="client-summary"><span>Investors</span><strong>{investors.length}</strong></div>
            <div className="client-summary"><span>Total investment</span><strong>{formatMoney(totalInvested)}</strong></div>
            <div className="client-summary"><span>Returned</span><strong>{formatMoney(totalReturned)}</strong></div>
            <div className="client-summary"><span>Returnable</span><strong>{formatMoney(Math.max(totalInvested - totalReturned, 0))}</strong></div>
          </div>
          <section className="panel clients-panel">
            <div className="panel-head clients-head">
              <div><div className="panel-title">Investor directory</div><div className="panel-sub">{filteredInvestors.length} investor{filteredInvestors.length === 1 ? "" : "s"}</div></div>
              <label className="search"><span className="sr-only">Search investors</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search investors" /></label>
            </div>
            {filteredInvestors.length ? (
              <div className="payment-table-wrap"><table className="payment-table investor-table">
                <thead><tr><th>Investor</th><th>Transactions</th><th>Invested</th><th>Returned</th><th>Returnable</th><th>Open</th></tr></thead>
                <tbody>{filteredInvestors.map((investor) => (
                  <tr key={investor.key}>
                    <td><button type="button" className="client-name-link" onClick={() => selectInvestor(investor)}>{investor.name}</button></td>
                    <td>{investor.transactions.length}</td>
                    <td className="payment-amount">{formatMoney(investor.invested)}</td>
                    <td>{formatMoney(investor.returned)}</td>
                    <td>{formatMoney(investor.returnable)}</td>
                    <td><button type="button" className="client-action" onClick={() => selectInvestor(investor)}>Overview →</button></td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : <div className="empty client-empty">{investors.length ? "No investors match your search." : "No investor transactions yet. Record an investment to create the first investor profile."}</div>}
          </section>
        </>
      )}

      {showModal && (
        <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeModal()}>
          <form className="modal wide-modal" onSubmit={submit} aria-labelledby="investor-record-title">
            <div className="modal-head"><div><h2 id="investor-record-title">{editing ? "Edit" : "Record"} investor transaction</h2><p className="modal-subtitle">Returnable balance is calculated per investor.</p></div><button className="close" type="button" onClick={closeModal} aria-label="Close">×</button></div>
            <div className="form-grid">
              <div className="field"><label htmlFor="investor-record-name">Investor name *</label><input className="control" id="investor-record-name" value={form.investorName || ""} onChange={update("investorName")} required /></div>
              <div className="field"><label htmlFor="investor-record-type">Transaction type *</label><select className="control" id="investor-record-type" value={form.transactionType || "Investment"} onChange={update("transactionType")}><option>Investment</option><option>Return</option></select></div>
              <div className="field"><label htmlFor="investor-record-amount">Amount (₹) *</label><input className="control" id="investor-record-amount" type="number" min="0.01" step="0.01" value={form.amount || ""} onChange={update("amount")} required /></div>
              <div className="field"><label htmlFor="investor-record-date">Date *</label><input className="control" id="investor-record-date" type="date" value={form.transactionDate || today()} onChange={update("transactionDate")} required /></div>
              <div className="field"><label htmlFor="investor-record-event">Event (optional)</label><select className="control" id="investor-record-event" value={form.eventId || ""} onChange={update("eventId")}><option value="">General / no event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}</select></div>
              <div className="field full"><label htmlFor="investor-record-notes">Notes</label><textarea className="control quotation-textarea" id="investor-record-notes" value={form.notes || ""} onChange={update("notes")} /></div>
            </div>
            {error && <div className="auth-alert" role="alert">{error}</div>}
            <div className="modal-actions"><button className="secondary" type="button" onClick={closeModal}>Cancel</button><button className="primary" type="submit">Save transaction</button></div>
          </form>
        </div>
      )}
    </section>
  );
}

function InvestorTransactionsTable({ records, eventNames, onEdit, onDelete }) {
  const sorted = [...records].sort((a, b) => String(b.transactionDate || "").localeCompare(String(a.transactionDate || "")));
  return sorted.length ? (
    <div className="payment-table-wrap"><table className="payment-table">
      <thead><tr><th>Date</th><th>Type</th><th>Event</th><th>Notes</th><th>Amount</th><th>Actions</th></tr></thead>
      <tbody>{sorted.map((record) => (
        <tr key={record.id}>
          <td>{formatDate(record.transactionDate)}</td>
          <td><span className={`quotation-status ${record.transactionType === "Return" ? "status-rejected" : "status-confirmed"}`}>{record.transactionType}</span></td>
          <td>{eventNames.get(String(record.eventId)) || "General"}</td>
          <td>{record.notes || "—"}</td>
          <td className="payment-amount">{formatMoney(record.amount)}</td>
          <td><button className="client-action" type="button" onClick={() => onEdit(record)}>Edit</button> <button className="client-action danger-action" type="button" onClick={() => onDelete(record)}>Delete</button></td>
        </tr>
      ))}</tbody>
    </table></div>
  ) : <div className="empty detail-empty">No transactions recorded yet.</div>;
}
