import { useMemo, useState } from "react";
import { formatMoneyExact as formatMoney } from "../utils/formatters.js";
import { allocationReturn, allocationSettlementStatus } from "../utils/investorFunding.js";
import VoidAllocationDialog from "./VoidAllocationDialog.jsx";

const today = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};
const moneyDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  : "—";
const keyOf = (value) => String(value || "").trim().toLowerCase();
const formatBalance = (value) => Number(value) === 0 ? "₹0" : formatMoney(value);
const emptyProfile = () => ({
  name: "", phone: "", email: "", address: "", idProofType: "", idProofLast4: "",
  bankName: "", accountHolderName: "", ifsc: "", accountLast4: "", agreementDetails: "",
  status: "Active", kycStatus: "Pending",
});
const emptyTransaction = (investorId, investorName) => ({
  investorId, investorName, transactionType: "Investment", amount: "",
  transactionDate: today(), eventId: "", notes: "",
});

export default function InvestorsPage({ investors, events, investorTransactions, investorEventAllocations, investorEventSettlements, investorWithdrawals, onSaveInvestor, onLoadAudit, onSaveInvestorTransaction, onSaveInvestorEventAllocation, onVoidInvestorEventAllocation, voidedAllocations, onSaveInvestorWithdrawal }) {
  const [query, setQuery] = useState("");
  const [selectedInvestorId, setSelectedInvestorId] = useState(null);
  const [activeTab, setActiveTab] = useState("Overview");
  const [modalType, setModalType] = useState(null);
  const [editingInvestor, setEditingInvestor] = useState(null);
  const [profileForm, setProfileForm] = useState(emptyProfile());
  const [transactionForm, setTransactionForm] = useState({});
  const [editingAllocation, setEditingAllocation] = useState(null);
  const [voidingAllocation, setVoidingAllocation] = useState(null);
  const [allocationForm, setAllocationForm] = useState({});
  const [withdrawalForm, setWithdrawalForm] = useState({});
  const [profileError, setProfileError] = useState("");
  const [transactionError, setTransactionError] = useState("");
  const [allocationError, setAllocationError] = useState("");
  const [withdrawalError, setWithdrawalError] = useState("");
  const [auditRows, setAuditRows] = useState([]);

  const transactionsByInvestor = useMemo(() => {
    const grouped = new Map();
    for (const item of investorTransactions) {
      const investorId = String(item.investorId || "");
      if (!investorId) continue;
      const records = grouped.get(investorId) || [];
      records.push(item);
      grouped.set(investorId, records);
    }
    return grouped;
  }, [investorTransactions]);

  const settlementsByAllocation = useMemo(
    () => new Map(investorEventSettlements.map((item) => [String(item.allocationId), item])),
    [investorEventSettlements],
  );

  const summaries = useMemo(() => investors.map((investor) => {
    const transactions = transactionsByInvestor.get(String(investor.id)) || [];
    const invested = transactions
      .filter((item) => item.transactionType === "Investment" || item.transactionType === "Top-up")
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const principalAdjustments = transactions
      .filter((item) => item.transactionType === "Principal Adjustment")
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const returned = transactions
      .filter((item) => item.transactionType === "Return")
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const allocations = investorEventAllocations
      .filter((item) => String(item.investorId) === String(investor.id))
      .map((item) => ({ ...item, settlement: settlementsByAllocation.get(String(item.id)) || null }));
    const allocated = allocations
      .filter((item) => !item.settlement)
      .reduce((sum, item) => sum + (Number(item.allocatedAmount) || 0), 0);
    const withdrawals = investorWithdrawals.filter((item) => String(item.investorId) === String(investor.id));
    const principalWithdrawn = withdrawals.reduce((sum, item) => sum + (Number(item.principalComponent) || 0), 0);
    const interestEarned = investorEventSettlements
      .filter((item) => String(item.investorId) === String(investor.id))
      .reduce((sum, item) => sum + (Number(item.interestEarned) || 0), 0);
    const interestWithdrawn = withdrawals.reduce((sum, item) => sum + (Number(item.interestComponent) || 0), 0);
    const agreedReturn = allocations.reduce((sum, item) => sum + allocationReturn(item, item.settlement), 0);
    const available = Math.max(invested + principalAdjustments - returned - principalWithdrawn - allocated, 0);
    const interestAvailable = Math.max(interestEarned - interestWithdrawn, 0);
    const returnable = Math.max(invested + principalAdjustments - returned - principalWithdrawn + agreedReturn - interestWithdrawn, 0);
    return {
      investor, transactions, invested, returned, allocations, allocated, withdrawals,
      principalAdjustments, principalWithdrawn, interestEarned, interestWithdrawn, interestAvailable,
      agreedReturn, returnable, available, withdrawableTotal: available + interestAvailable,
    };
  }), [investors, transactionsByInvestor, investorEventAllocations, investorEventSettlements, investorWithdrawals]);

  const selectedSummary = summaries.find((item) => String(item.investor.id) === String(selectedInvestorId)) || null;
  const filtered = summaries.filter(({ investor }) => (
    `${investor.name} ${investor.investorCode} ${investor.email || ""} ${investor.phone || ""}`
      .toLowerCase().includes(query.toLowerCase())
  ));
  const eventById = useMemo(() => new Map(events.map((event) => [String(event.id), event])), [events]);
  const eventNames = useMemo(() => new Map(events.map((event) => [String(event.id), event.name])), [events]);

  const totals = summaries.reduce((result, item) => ({
    invested: result.invested + item.invested,
    returned: result.returned + item.returned,
    available: result.available + item.available,
    interestEarned: result.interestEarned + item.interestEarned,
    withdrawable: result.withdrawable + item.withdrawableTotal,
    returnable: result.returnable + item.returnable,
  }), { invested: 0, returned: 0, available: 0, interestEarned: 0, withdrawable: 0, returnable: 0 });

  const openCreateProfile = () => {
    setEditingInvestor(null);
    setProfileForm(emptyProfile());
    setProfileError("");
    setModalType("profile");
  };

  const openEditProfile = () => {
    if (!selectedSummary) return;
    const { investor } = selectedSummary;
    setEditingInvestor(investor);
    setProfileForm({
      name: investor.name || "", phone: investor.phone || "", email: investor.email || "",
      address: investor.address || "", idProofType: investor.idProofType || "",
      idProofLast4: investor.idProofLast4 || "", bankName: investor.bankName || "",
      accountHolderName: investor.accountHolderName || "", ifsc: investor.ifsc || "",
      accountLast4: investor.accountLast4 || "", agreementDetails: investor.agreementDetails || "",
      status: investor.status || "Active", kycStatus: investor.kycStatus || "Pending",
    });
    setProfileError("");
    setModalType("profile");
  };

  const openAllocation = (allocation = null) => {
    setEditingAllocation(allocation);
    setAllocationForm(allocation ? {
      investorId: allocation.investorId,
      eventId: allocation.eventId,
      allocationPercentage: String(allocation.allocationPercentage),
      allocationAmount: String(allocation.allocatedAmount),
      returnPercentage: String(allocation.returnPercentage ?? 0),
      notes: allocation.notes || "",
    } : {
      investorId: selectedSummary?.investor.id || "",
      eventId: "",
      allocationPercentage: "",
      allocationAmount: "",
      returnPercentage: "",
      notes: "",
    });
    setAllocationError("");
    setModalType("allocation");
  };

  const openTransaction = () => {
    setTransactionForm(emptyTransaction(selectedSummary?.investor.id || "", selectedSummary?.investor.name || ""));
    setTransactionError("");
    setModalType("transaction");
  };

  const openWithdrawal = () => {
    setWithdrawalForm({
      investorId: selectedSummary?.investor.id || "",
      amount: selectedSummary?.withdrawableTotal ? String(selectedSummary.withdrawableTotal) : "",
      withdrawalDate: today(),
      notes: "",
    });
    setWithdrawalError("");
    setModalType("withdrawal");
  };

  const closeModal = () => {
    setModalType(null);
    setEditingInvestor(null);
    setProfileError("");
    setTransactionError("");
    setAllocationError("");
    setWithdrawalError("");
    setEditingAllocation(null);
  };

  const selectInvestor = async (investor) => {
    setSelectedInvestorId(investor.id);
    setActiveTab("Overview");
    setAuditRows(await onLoadAudit(investor.id));
  };

  const updateProfile = (field) => (event) => setProfileForm((current) => ({ ...current, [field]: event.target.value }));
  const updateTransaction = (field) => (event) => setTransactionForm((current) => ({ ...current, [field]: event.target.value }));
  const updateWithdrawal = (field) => (event) => setWithdrawalForm((current) => ({ ...current, [field]: event.target.value }));
  const updateAllocation = (field) => (event) => {
    const value = event.target.value;
    setAllocationForm((current) => {
      const next = { ...current, [field]: value };
      const eventId = field === "eventId" ? value : current.eventId;
      const budget = Number(eventById.get(String(eventId))?.budget) || 0;
      if ((field === "eventId" || field === "allocationAmount") && budget > 0 && next.allocationAmount) {
        next.allocationPercentage = (Number(next.allocationAmount) / budget * 100).toFixed(8);
      }
      return next;
    });
  };

  const submitProfile = async (event) => {
    event.preventDefault();
    setProfileError("");
    if (profileForm.idProofLast4 && !/^[A-Za-z0-9]{4}$/.test(profileForm.idProofLast4.trim())) {
      setProfileError("Enter only the last four characters of the ID proof reference.");
      return;
    }
    if (profileForm.accountLast4 && !/^\d{4}$/.test(profileForm.accountLast4.trim())) {
      setProfileError("Enter only the last four digits of the bank account.");
      return;
    }
    if (editingInvestor && profileForm.status === "Closed" && (selectedSummary?.available > 0 || selectedSummary?.allocated > 0 || selectedSummary?.interestAvailable > 0)) {
      setProfileError("An investor with outstanding principal or earned interest cannot be closed.");
      return;
    }
    const saved = await onSaveInvestor({ ...profileForm, id: editingInvestor?.id });
    if (saved) {
      closeModal();
      if (!editingInvestor) setSelectedInvestorId(saved.id);
    }
  };

  const submitTransaction = async (event) => {
    event.preventDefault();
    setTransactionError("");
    const amount = Number(transactionForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setTransactionError("Enter an amount greater than zero.");
      return;
    }
    if (transactionForm.transactionType === "Principal Adjustment" && !String(transactionForm.notes || "").trim()) {
      setTransactionError("Add a reason for this principal correction.");
      return;
    }
    if ((transactionForm.transactionType === "Investment" || transactionForm.transactionType === "Top-up") && amount < 100000) {
      setTransactionError("Each investment and top-up must be at least ₹1,00,000.");
      return;
    }

    const investorId = transactionForm.investorId || selectedSummary?.investor.id;
    const investor = investors.find((item) => String(item.id) === String(investorId));
    if (!investor) {
      setTransactionError("Select an investor profile first.");
      return;
    }
    if ((transactionForm.transactionType === "Investment" || transactionForm.transactionType === "Top-up") && investor.status !== "Active") {
      setTransactionError("Only Active investors can add an investment or top-up.");
      return;
    }
    if (transactionForm.transactionType === "Return" && amount > (selectedSummary?.available ?? summaries.find((item) => String(item.investor.id) === String(investorId))?.available ?? 0)) {
      setTransactionError("Return amount cannot exceed the available investor balance.");
      return;
    }

    const saved = await onSaveInvestorTransaction({ ...transactionForm, investorId, amount });
    if (saved) closeModal();
  };

  const submitAllocation = async (event) => {
    event.preventDefault();
    setAllocationError("");
    const selectedEvent = eventById.get(String(allocationForm.eventId));
    if (!selectedEvent) {
      setAllocationError("Select an event.");
      return;
    }
    const allocationInvestorSummary = selectedSummary || summaries.find(({ investor }) => String(investor.id) === String(allocationForm.investorId));
    if (!allocationInvestorSummary) {
      setAllocationError("Open an investor profile before allocating funds.");
      return;
    }
    const eventBudget = Number(selectedEvent.budget) || 0;
    if (eventBudget <= 0) {
      setAllocationError("Set the event total before allocating investor funds.");
      return;
    }
    const amount = Number(allocationForm.allocationAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setAllocationError("Enter an investor amount greater than zero.");
      return;
    }
    if (amount > eventBudget) {
      setAllocationError("Investor amount cannot exceed the event total.");
      return;
    }
    const returnPercentage = Number(allocationForm.returnPercentage);
    if (!Number.isFinite(returnPercentage) || returnPercentage <= 0 || returnPercentage > 100) {
      setAllocationError("Enter an agreed return percentage greater than 0 and no more than 100.");
      return;
    }
    const availableForAllocation = (Number(allocationInvestorSummary.available) || 0) + (Number(editingAllocation?.allocatedAmount) || 0);
    if (availableForAllocation <= 0) {
      setAllocationError("No available principal to allocate. Record an investment or top-up transaction first.");
      return;
    }
    if (amount > availableForAllocation) {
      setAllocationError(`The investor amount ${formatMoney(amount)} exceeds the available balance of ${formatBalance(availableForAllocation)}.`);
      return;
    }
    const saved = await onSaveInvestorEventAllocation({
      ...allocationForm,
      id: editingAllocation?.id,
      investorId: allocationInvestorSummary.investor.id,
      returnPercentage,
      allocatedAmount: amount,
    });
    if (saved) closeModal();
  };

  const submitWithdrawal = async (event) => {
    event.preventDefault();
    setWithdrawalError("");
    const amount = Number(withdrawalForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setWithdrawalError("Enter a withdrawal amount greater than zero.");
      return;
    }
    if (amount > (selectedSummary?.withdrawableTotal || 0)) {
      setWithdrawalError(`Withdrawal cannot exceed the total withdrawable amount of ${formatMoney(selectedSummary?.withdrawableTotal || 0)}.`);
      return;
    }
    const saved = await onSaveInvestorWithdrawal({ ...withdrawalForm, amount });
    if (saved) closeModal();
  };

  const renderWithdrawals = (records) => records.length ? (
    <div className="payment-table-wrap">
      <table className="payment-table">
        <thead><tr><th>Date</th><th>Total paid</th><th>Interest component</th><th>Principal component</th><th>Notes</th></tr></thead>
        <tbody>{[...records].sort((a, b) => String(b.withdrawalDate || "").localeCompare(String(a.withdrawalDate || ""))).map((item) => (
          <tr key={item.id}><td>{moneyDate(item.withdrawalDate)}</td><td className="payment-amount">{formatMoney(item.amount)}</td><td>{formatMoney(item.interestComponent)}</td><td>{formatMoney(item.principalComponent)}</td><td>{item.notes || "—"}</td></tr>
        ))}</tbody>
      </table>
    </div>
  ) : <div className="empty detail-empty">No withdrawals recorded.</div>;

  const renderTransactions = (records) => {
    const sorted = [...records].sort((a, b) => String(b.transactionDate || "").localeCompare(String(a.transactionDate || "")));
    return sorted.length ? (
      <div className="payment-table-wrap">
        <table className="payment-table">
          <thead><tr><th>Date</th><th>Type</th><th>Event</th><th>Notes</th><th>Amount</th></tr></thead>
          <tbody>{sorted.map((record) => (
            <tr key={record.id}>
              <td>{moneyDate(record.transactionDate)}</td>
              <td><span className={`quotation-status ${record.transactionType === "Return" ? "status-rejected" : "status-confirmed"}`}>{record.transactionType}</span></td>
              <td>{eventNames.get(String(record.eventId)) || "General"}</td>
              <td>{record.notes || "—"}</td>
              <td className="payment-amount">{formatMoney(record.amount)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    ) : <div className="empty detail-empty">No investment history has been recorded.</div>;
  };

  return (
    <section className="client-details-page investors-page">
      {selectedSummary ? (
        <>
          <div className="client-details-heading">
            <button className="secondary back-to-clients" type="button" onClick={() => setSelectedInvestorId(null)}>← Back to investors</button>
            <div className="client-details-title-row">
              <div><div className="eyebrow">Investor profile · {selectedSummary.investor.investorCode}</div><h1>{selectedSummary.investor.name}</h1></div>
              <div className="investor-page-actions">
                <button className="secondary" type="button" onClick={openEditProfile}>Edit profile</button>
                <button className="secondary" type="button" disabled={selectedSummary.investor.status !== "Active"} onClick={() => openAllocation()}><span className="plus">+</span>Allocate to event</button><button className="secondary" type="button" disabled={selectedSummary.withdrawableTotal <= 0} onClick={openWithdrawal}><span className="plus">+</span>Record withdrawal</button><button className="primary" type="button" onClick={openTransaction}><span className="plus">+</span>Record transaction</button>
              </div>
            </div>
          </div>
          <div className="detail-summary-grid" aria-label="Investor balances">
            <div className="detail-summary-card"><span>Principal invested</span><strong>{formatMoney(selectedSummary.invested)}</strong></div>
            <div className="detail-summary-card"><span>Available principal</span><strong>{formatMoney(selectedSummary.available)}</strong></div>
            <div className="detail-summary-card"><span>Allocated to active events</span><strong>{formatMoney(selectedSummary.allocated)}</strong></div>
            <div className="detail-summary-card"><span>Interest earned</span><strong>{formatMoney(selectedSummary.interestEarned)}</strong></div>
            <div className="detail-summary-card"><span>Interest available</span><strong>{formatMoney(selectedSummary.interestAvailable)}</strong></div>
            <div className="detail-summary-card pending-summary"><span>Total withdrawable</span><strong>{formatMoney(selectedSummary.withdrawableTotal)}</strong></div>
            <div className="detail-summary-card pending-summary"><span>Total returnable incl. return</span><strong>{formatMoney(selectedSummary.returnable)}</strong></div>
          </div>

          <section className="panel client-tabs-panel">
            <div className="client-tab-list" role="tablist" aria-label="Investor profile sections">
              {["Overview", "Transactions", "Withdrawals", "History"].map((tab) => (
                <button key={tab} className={`client-tab ${activeTab === tab ? "active" : ""}`} role="tab" aria-selected={activeTab === tab} onClick={() => setActiveTab(tab)}>
                  {tab}{tab === "Transactions" && <span>{selectedSummary.transactions.length}</span>}{tab === "Withdrawals" && <span>{selectedSummary.withdrawals.length}</span>}
                </button>
              ))}
            </div>
            {activeTab === "Overview" ? (
              <div className="client-tab-content">
                <div className="client-tab-heading"><div><h2>Investor details</h2><p>Identity references and banking details are stored as masked values in this basic module.</p></div></div>
                <div className="client-profile-panel">
                  <div className="client-profile-top"><div><div className="panel-title">{selectedSummary.investor.name}</div><div className="panel-sub">{selectedSummary.investor.status} · KYC {selectedSummary.investor.kycStatus}</div></div><span className={`client-status ${selectedSummary.investor.status === "Active" ? "active" : "inactive"}`}>{selectedSummary.investor.status}</span></div>
                  <div className="client-info-grid">
                    <div className="client-info-item"><span>Phone</span><strong>{selectedSummary.investor.phone || "Not provided"}</strong></div>
                    <div className="client-info-item"><span>Email</span><strong>{selectedSummary.investor.email || "Not provided"}</strong></div>
                    <div className="client-info-item"><span>Address</span><strong>{selectedSummary.investor.address || "Not provided"}</strong></div>
                    <div className="client-info-item"><span>ID proof</span><strong>{selectedSummary.investor.idProofType || "Not provided"}{selectedSummary.investor.idProofLast4 ? ` · •••• ${selectedSummary.investor.idProofLast4}` : ""}</strong></div>
                    <div className="client-info-item"><span>Bank</span><strong>{selectedSummary.investor.bankName || "Not provided"}{selectedSummary.investor.accountLast4 ? ` · •••• ${selectedSummary.investor.accountLast4}` : ""}</strong></div>
                    <div className="client-info-item"><span>Account holder</span><strong>{selectedSummary.investor.accountHolderName || "Not provided"}</strong></div>
                    <div className="client-info-item"><span>IFSC</span><strong>{selectedSummary.investor.ifsc || "Not provided"}</strong></div>
                    <div className="client-info-item"><span>Agreement details</span><strong>{selectedSummary.investor.agreementDetails || "Not provided"}</strong></div>
                  </div>
                </div>
                <div className="client-tab-heading investor-allocation-heading">
                  <div><h2>Event allocations</h2><p>Event-wise investor amounts and agreed return rates, with the expected return shown for each event.</p></div>
                  <button className="primary" type="button" disabled={selectedSummary.investor.status !== "Active"} onClick={() => openAllocation()}><span className="plus">+</span>Allocate to event</button>
                </div>
                {selectedSummary.allocations.length ? (
                  <div className="payment-table-wrap">
                    <table className="payment-table">
                      <thead><tr><th>Event</th><th>Event date</th><th>Event total</th><th>Investor amount</th><th>Return rate</th><th>Expected / earned interest</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>{selectedSummary.allocations.map((allocation) => {
                        const event = eventById.get(String(allocation.eventId));
                        return <tr key={allocation.id}>
                          <td>{event?.name || "Event"}</td>
                          <td>{moneyDate(event?.date)}</td>
                          <td>{formatMoney(allocation.eventBudgetSnapshot)}</td>
                          <td className="payment-amount">{formatMoney(allocation.allocatedAmount)}</td>
                          <td>{Number(allocation.returnPercentage).toLocaleString("en-IN", { maximumFractionDigits: 4 })}%</td>
                          <td>{allocation.settlement ? formatMoney(allocation.settlement.interestEarned) : `Expected ${formatMoney(allocation.expectedReturnAmount)}`}</td>
                          <td>{allocationSettlementStatus(event, allocation.settlement)}</td>
                          <td><button className="client-action" type="button" disabled={Boolean(allocation.settlement) || ["Completed", "Cancelled"].includes(event?.status)} onClick={() => openAllocation(allocation)}>Edit terms</button> <button className="client-action danger-action" type="button" disabled={Boolean(allocation.settlement) || ["Completed", "Cancelled"].includes(event?.status)} onClick={() => setVoidingAllocation(allocation)}>Delete</button></td>
                        </tr>;
                      })}</tbody>
                    </table>
                  </div>
                ) : <div className="empty detail-empty">No event allocations yet. Allocate this investor to an event to record the agreed share.</div>}
                {voidedAllocations.filter((item) => String(item.investorId) === String(selectedSummary.investor.id)).length > 0 && <details className="client-profile-panel"><summary>Deleted contribution history</summary>{voidedAllocations.filter((item) => String(item.investorId) === String(selectedSummary.investor.id)).map((item) => <p key={item.id}>{eventNames.get(String(item.eventId)) || "Event"} · {formatMoney(item.allocatedAmount)} · {item.voidReason}</p>)}</details>}
              </div>
            ) : activeTab === "Transactions" ? (
              <div className="client-tab-content">
                <div className="client-tab-heading"><div><h2>Investment history</h2><p>Contributions and principal returns.</p></div><button className="primary" type="button" onClick={openTransaction}><span className="plus">+</span>Record transaction</button></div>
                {renderTransactions(selectedSummary.transactions)}
              </div>
            ) : activeTab === "Withdrawals" ? (
              <div className="client-tab-content">
                <div className="client-tab-heading"><div><h2>Withdrawal history</h2><p>Withdrawals use earned interest first, then available principal.</p></div><button className="primary" type="button" disabled={selectedSummary.withdrawableTotal <= 0} onClick={openWithdrawal}><span className="plus">+</span>Record withdrawal</button></div>
                {renderWithdrawals(selectedSummary.withdrawals)}
              </div>
            ) : (
              <div className="client-tab-content">
                <div className="client-tab-heading"><div><h2>Profile history</h2><p>Investor profile changes are logged for review.</p></div></div>
                {auditRows.length ? <div className="payment-table-wrap"><table className="payment-table"><thead><tr><th>When</th><th>Action</th><th>Changed fields</th></tr></thead><tbody>{auditRows.map((row) => {
                  const oldValues = row.old_values || {};
                  const newValues = row.new_values || {};
                  const changedFields = row.action === "CREATED"
                    ? Object.keys(newValues).filter((key) => !["id", "owner_id", "created_at", "updated_at", "name"].includes(key))
                    : Object.keys(newValues).filter((key) => oldValues[key] !== newValues[key]);
                  return <tr key={row.id}><td>{new Date(row.changed_at).toLocaleString("en-IN")}</td><td>{row.action}</td><td>{row.action === "CREATED" ? "Profile created" : changedFields.join(", ") || "No visible fields changed"}</td></tr>;
                })}</tbody></table></div> : <div className="empty detail-empty">No profile changes recorded.</div>}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <section className="welcome clients-welcome">
            <div><div className="eyebrow">Investor management</div><h1>Investors</h1><p>Create investor profiles and keep contribution history linked to each one.</p></div>
            <button className="primary" type="button" onClick={openCreateProfile}><span className="plus">+</span>Add investor</button>
          </section>
          <div className="client-summary-row">
            <div className="client-summary"><span>Investors</span><strong>{investors.length}</strong></div>
            <div className="client-summary"><span>Total investment</span><strong>{formatMoney(totals.invested)}</strong></div>
            <div className="client-summary"><span>Available balance</span><strong>{formatMoney(totals.available)}</strong></div>
            <div className="client-summary"><span>Returned</span><strong>{formatMoney(totals.returned)}</strong></div>
            <div className="client-summary"><span>Total returnable incl. return</span><strong>{formatMoney(totals.returnable)}</strong></div>
          </div>
          <section className="panel clients-panel">
            <div className="panel-head clients-head">
              <div><div className="panel-title">Investor directory</div><div className="panel-sub">{filtered.length} investor{filtered.length === 1 ? "" : "s"}</div></div>
              <label className="search"><span className="sr-only">Search investors</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search investor, ID, email" /></label>
            </div>
            {filtered.length ? <div className="payment-table-wrap"><table className="payment-table">
              <thead><tr><th>Investor ID</th><th>Name</th><th>Status / KYC</th><th>Invested</th><th>Available</th><th>Returnable incl. return</th><th>Open</th></tr></thead>
              <tbody>{filtered.map(({ investor, invested, available, returnable }) => (
                <tr key={investor.id}>
                  <td>{investor.investorCode}</td><td><button className="client-name-link" type="button" onClick={() => selectInvestor(investor)}>{investor.name}</button></td>
                  <td>{investor.status} · {investor.kycStatus}</td><td className="payment-amount">{formatMoney(invested)}</td><td>{formatMoney(available)}</td><td className="payment-amount">{formatMoney(returnable)}</td>
                  <td><button className="client-action" type="button" onClick={() => selectInvestor(investor)}>Overview →</button></td>
                </tr>
              ))}</tbody>
            </table></div> : <div className="empty client-empty">{investors.length ? "No investors match your search." : "No investor profiles yet. Add an investor to get started."}</div>}
          </section>
        </>
      )}

      {modalType === "profile" && (
        <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeModal()}>
          <form className="modal wide-modal" onSubmit={submitProfile} aria-labelledby="investor-profile-form-title">
            <div className="modal-head"><div><h2 id="investor-profile-form-title">{editingInvestor ? "Edit investor profile" : "Add investor"}</h2><p className="modal-subtitle">Use only the last four characters of ID proof and bank account references.</p></div><button className="close" type="button" onClick={closeModal} aria-label="Close">×</button></div>
            <div className="form-grid">
              <div className="field"><label htmlFor="investor-profile-name">Full name *</label><input className="control" id="investor-profile-name" value={profileForm.name} onChange={updateProfile("name")} required /></div>
              <div className="field"><label htmlFor="investor-profile-phone">Phone</label><input className="control" id="investor-profile-phone" type="tel" value={profileForm.phone} onChange={updateProfile("phone")} /></div>
              <div className="field"><label htmlFor="investor-profile-email">Email</label><input className="control" id="investor-profile-email" type="email" value={profileForm.email} onChange={updateProfile("email")} /></div>
              <div className="field"><label htmlFor="investor-profile-status">Status</label><select className="control" id="investor-profile-status" value={profileForm.status} onChange={updateProfile("status")}>{["Active", "Inactive", "Pending Withdrawal", "Closed"].map((value) => <option key={value}>{value}</option>)}</select></div>
              <div className="field"><label htmlFor="investor-profile-kyc">KYC status</label><select className="control" id="investor-profile-kyc" value={profileForm.kycStatus} onChange={updateProfile("kycStatus")}>{["Pending", "Under Review", "Verified", "Rejected"].map((value) => <option key={value}>{value}</option>)}</select></div>
              <div className="field full"><label htmlFor="investor-profile-address">Address</label><textarea className="control quotation-textarea" id="investor-profile-address" value={profileForm.address} onChange={updateProfile("address")} /></div>
              <div className="field"><label htmlFor="investor-profile-id-type">ID proof type</label><select className="control" id="investor-profile-id-type" value={profileForm.idProofType} onChange={updateProfile("idProofType")}><option value="">Select</option><option>PAN</option><option>Aadhaar</option><option>Passport</option><option>Driving Licence</option><option>Other</option></select></div>
              <div className="field"><label htmlFor="investor-profile-id-last4">ID proof last 4 characters</label><input className="control" id="investor-profile-id-last4" maxLength={4} value={profileForm.idProofLast4} onChange={updateProfile("idProofLast4")} /></div>
              <div className="field"><label htmlFor="investor-profile-bank-name">Bank name</label><input className="control" id="investor-profile-bank-name" value={profileForm.bankName} onChange={updateProfile("bankName")} /></div>
              <div className="field"><label htmlFor="investor-profile-account-holder">Account holder name</label><input className="control" id="investor-profile-account-holder" value={profileForm.accountHolderName} onChange={updateProfile("accountHolderName")} /></div>
              <div className="field"><label htmlFor="investor-profile-ifsc">IFSC</label><input className="control" id="investor-profile-ifsc" maxLength={11} pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}" title="Enter a valid 11-character IFSC code." value={profileForm.ifsc} onChange={updateProfile("ifsc")} /></div>
              <div className="field"><label htmlFor="investor-profile-account-last4">Bank account last 4 digits</label><input className="control" id="investor-profile-account-last4" maxLength={4} value={profileForm.accountLast4} onChange={updateProfile("accountLast4")} /></div>
              <div className="field full"><label htmlFor="investor-profile-agreement">Agreement details</label><textarea className="control quotation-textarea" id="investor-profile-agreement" value={profileForm.agreementDetails} onChange={updateProfile("agreementDetails")} /></div>
            </div>
            {profileError && <div className="auth-alert" role="alert">{profileError}</div>}
            <div className="modal-actions"><button className="secondary" type="button" onClick={closeModal}>Cancel</button><button className="primary" type="submit">Save profile</button></div>
          </form>
        </div>
      )}

      {modalType === "allocation" && (
        <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeModal()}>
          <form className="modal wide-modal" onSubmit={submitAllocation} aria-labelledby="investor-allocation-form-title">
            <div className="modal-head"><div><h2 id="investor-allocation-form-title">{editingAllocation ? "Edit event allocation" : "Allocate investor to event"}</h2><p className="modal-subtitle">Enter the investor amount and agreed return rate. The expected return is calculated automatically.</p></div><button className="close" type="button" onClick={closeModal} aria-label="Close">×</button></div>
            <div className="form-grid">
              <div className="field full"><label htmlFor="investor-allocation-event">Event *</label><select className="control" id="investor-allocation-event" value={allocationForm.eventId || ""} onChange={updateAllocation("eventId")} required><option value="">Select event</option>{events.filter((item) => editingAllocation && String(item.id) === String(editingAllocation.eventId) || !selectedSummary.allocations.some((allocation) => String(allocation.eventId) === String(item.id))).map((event) => <option key={event.id} value={event.id}>{event.name} · total {formatMoney(event.budget)}</option>)}</select></div>
              <div className="field"><label htmlFor="investor-allocation-amount">Investor amount (₹) *</label><input className="control" id="investor-allocation-amount" type="number" min="0.01" max={Number(eventById.get(String(allocationForm.eventId))?.budget) || undefined} step="0.01" value={allocationForm.allocationAmount || ""} onChange={updateAllocation("allocationAmount")} required /></div>
              <div className="field"><label htmlFor="investor-return-percent">Agreed return rate (%) *</label><input className="control" id="investor-return-percent" type="number" min="0.01" max="100" step="0.01" value={allocationForm.returnPercentage || ""} onChange={updateAllocation("returnPercentage")} required /></div>
              <div className="field"><label>Expected return amount</label><div className="control investor-allocation-preview">{formatMoney((Number(allocationForm.allocationAmount) || 0) * (Number(allocationForm.returnPercentage) || 0) / 100)}</div></div>
              <div className="field"><label>Available before this allocation</label><div className="control investor-allocation-preview">{formatBalance((selectedSummary?.available || 0) + (Number(editingAllocation?.allocatedAmount) || 0))}</div></div>
              <div className="field full"><label htmlFor="investor-allocation-notes">Agreement notes</label><textarea className="control quotation-textarea" id="investor-allocation-notes" value={allocationForm.notes || ""} onChange={updateAllocation("notes")} /></div>
            </div>
            {allocationError && <div className="auth-alert" role="alert">{allocationError}</div>}
            <div className="modal-actions"><button className="secondary" type="button" onClick={closeModal}>Cancel</button><button className="primary" type="submit">Save allocation</button></div>
          </form>
        </div>
      )}

      {modalType === "withdrawal" && (
        <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeModal()}>
          <form className="modal wide-modal" onSubmit={submitWithdrawal} aria-labelledby="investor-withdrawal-form-title">
            <div className="modal-head"><div><h2 id="investor-withdrawal-form-title">Record investor withdrawal</h2><p className="modal-subtitle">Withdrawable balance includes available principal and interest earned from completed events.</p></div><button className="close" type="button" onClick={closeModal} aria-label="Close">×</button></div>
            <div className="form-grid">
              <div className="field full"><label>Total withdrawable</label><div className="control investor-allocation-preview">{formatMoney(selectedSummary?.withdrawableTotal || 0)}</div></div>
              <div className="field"><label htmlFor="investor-withdrawal-amount">Withdrawal amount (₹) *</label><input className="control" id="investor-withdrawal-amount" type="number" min="0.01" max={selectedSummary?.withdrawableTotal || undefined} step="0.01" value={withdrawalForm.amount || ""} onChange={updateWithdrawal("amount")} required /></div>
              <div className="field"><label htmlFor="investor-withdrawal-date">Withdrawal date *</label><input className="control" id="investor-withdrawal-date" type="date" value={withdrawalForm.withdrawalDate || today()} onChange={updateWithdrawal("withdrawalDate")} required /></div>
              <div className="field"><label>Interest portion (paid first)</label><div className="control investor-allocation-preview">{formatMoney(Math.min(Number(withdrawalForm.amount) || 0, selectedSummary?.interestAvailable || 0))}</div></div>
              <div className="field"><label>Principal portion</label><div className="control investor-allocation-preview">{formatMoney(Math.max((Number(withdrawalForm.amount) || 0) - (selectedSummary?.interestAvailable || 0), 0))}</div></div>
              <div className="field full"><label htmlFor="investor-withdrawal-notes">Notes</label><textarea className="control quotation-textarea" id="investor-withdrawal-notes" value={withdrawalForm.notes || ""} onChange={updateWithdrawal("notes")} /></div>
            </div>
            {withdrawalError && <div className="auth-alert" role="alert">{withdrawalError}</div>}
            <div className="modal-actions"><button className="secondary" type="button" onClick={closeModal}>Cancel</button><button className="primary" type="submit">Save withdrawal</button></div>
          </form>
        </div>
      )}

      {modalType === "transaction" && (
        <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeModal()}>
          <form className="modal wide-modal" onSubmit={submitTransaction} aria-labelledby="investor-transaction-form-title">
            <div className="modal-head"><div><h2 id="investor-transaction-form-title">Record investor transaction</h2><p className="modal-subtitle">Every investment/top-up must be at least ₹1,00,000. Transactions are retained in history.</p></div><button className="close" type="button" onClick={closeModal} aria-label="Close">×</button></div>
            {!selectedSummary && <div className="field"><label htmlFor="investor-transaction-investor">Investor *</label><select className="control" id="investor-transaction-investor" value={transactionForm.investorId || ""} onChange={updateTransaction("investorId")} required><option value="">Select investor</option>{investors.filter((item) => item.status === "Active").map((item) => <option key={item.id} value={item.id}>{item.investorCode} · {item.name}</option>)}</select></div>}
            <div className="form-grid">
              <div className="field"><label htmlFor="investor-transaction-type">Transaction type *</label><select className="control" id="investor-transaction-type" value={transactionForm.transactionType || "Investment"} onChange={updateTransaction("transactionType")}><option>Investment</option><option>Top-up</option><option>Return</option><option>Principal Adjustment</option></select></div>
              <div className="field"><label htmlFor="investor-transaction-amount">Amount (₹) *</label><input className="control" id="investor-transaction-amount" type="number" min={transactionForm.transactionType === "Investment" || transactionForm.transactionType === "Top-up" ? "100000" : "0.01"} step="0.01" value={transactionForm.amount || ""} onChange={updateTransaction("amount")} required /></div>
              <div className="field"><label htmlFor="investor-transaction-date">Date *</label><input className="control" id="investor-transaction-date" type="date" value={transactionForm.transactionDate || today()} onChange={updateTransaction("transactionDate")} required /></div>
              <div className="field"><label htmlFor="investor-transaction-event">Event (optional)</label><select className="control" id="investor-transaction-event" value={transactionForm.eventId || ""} onChange={updateTransaction("eventId")}><option value="">General / no event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}</select></div>
              <div className="field full"><label htmlFor="investor-transaction-notes">Notes</label><textarea className="control quotation-textarea" id="investor-transaction-notes" value={transactionForm.notes || ""} onChange={updateTransaction("notes")} /></div>
            </div>
            {transactionError && <div className="auth-alert" role="alert">{transactionError}</div>}
            <div className="modal-actions"><button className="secondary" type="button" onClick={closeModal}>Cancel</button><button className="primary" type="submit">Save transaction</button></div>
          </form>
        </div>
      )}
      {voidingAllocation && <VoidAllocationDialog allocation={voidingAllocation} onClose={() => setVoidingAllocation(null)} onVoid={onVoidInvestorEventAllocation} />}
    </section>
  );
}
