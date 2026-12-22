import { useMemo, useState } from "react";
import { formatMoneyExact as formatMoney } from "../utils/formatters.js";
import { allocationReturn, availablePrincipal, roundMoney } from "../utils/investorFunding.js";
import VoidAllocationDialog from "./VoidAllocationDialog.jsx";

const emptyForm = () => ({ investorId: "", amount: "", rate: "", notes: "" });
const money = (value) => Number(value) === 0 ? "₹0" : formatMoney(value);

export default function EventInvestorsTab({ event, investors, transactions, allocations, settlements, withdrawals, clientFullyPaid, onRecordPayout, voidedAllocations, onSave, onVoid, onViewInvestors }) {
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [voiding, setVoiding] = useState(null);
  const [payout, setPayout] = useState(null);
  const [payoutDate, setPayoutDate] = useState("");
  const [payoutError, setPayoutError] = useState("");
  const payoutById = new Map(withdrawals.filter((w) => w.allocationId).map((w) => [String(w.allocationId), w]));
  const openPayout = (item) => {
    setPayout(item);
    setPayoutDate(new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" }));
    setPayoutError("");
  };
  const recordPayout = async (input) => {
    input.preventDefault();
    if (!payout || saving) return;
    const settlement = settlementById.get(String(payout.id));
    if (!settlement || !clientFullyPaid || event.status !== "Completed") return;
    setSaving(true);
    setPayoutError("");
    try {
      const saved = await onRecordPayout({ investorId: payout.investorId, allocationId: payout.id,
        amount: roundMoney(Number(settlement.principalReleased) + Number(settlement.interestEarned)),
        withdrawalDate: payoutDate, notes: "Event payout · " + event.name });
      if (saved) setPayout(null);
      else setPayoutError("Payout could not be recorded. Check the investor balance and payment status.");
    } finally { setSaving(false); }
  };
  const settlementById = useMemo(() => new Map(settlements.map((item) => [String(item.allocationId), item])), [settlements]);
  const investorById = useMemo(() => new Map(investors.map((item) => [String(item.id), item])), [investors]);
  const eventAllocations = allocations.filter((item) => String(item.eventId) === String(event.id));
  const allocated = eventAllocations.reduce((sum, item) => sum + (Number(item.allocatedAmount) || 0), 0);
  const budget = Number(event.budget) || 0;
  const room = Math.max(roundMoney(budget - allocated + (Number(editor?.allocatedAmount) || 0)), 0);
  const canAllocate = budget > 0 && !["Completed", "Cancelled"].includes(event.status);
  const available = (id) => availablePrincipal(id, transactions, allocations, settlements, withdrawals, editor?.id);
  const eligible = investors.filter((item) => item.status === "Active"
    && (editor?.id ? String(item.id) === String(editor.investorId)
      : !eventAllocations.some((link) => String(link.investorId) === String(item.id)))
    && available(item.id) > 0);
  const balance = form.investorId ? available(form.investorId) : 0;
  const amount = Number(form.amount) || 0;
  const rate = Number(form.rate) || 0;
  const interest = roundMoney(amount * rate / 100);
  const maxAmount = Math.min(balance, room);

  const open = (item = null) => {
    setEditor(item || {});
    setForm(item ? { investorId: String(item.investorId), amount: String(item.allocatedAmount),
      rate: String(item.returnPercentage), notes: item.notes || "" } : emptyForm());
    setError("");
  };
  const close = () => { setEditor(null); setError(""); };
  const update = (field) => (input) => setForm((current) => ({ ...current, [field]: input.target.value }));
  const submit = async (input) => {
    input.preventDefault();
    setError("");
    if (!canAllocate || !eligible.some((item) => String(item.id) === String(form.investorId))) {
      setError("Select an active investor with available principal."); return;
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > maxAmount) {
      setError(`Enter an amount between ₹0.01 and ${money(maxAmount)}.`); return;
    }
    if (!Number.isFinite(rate) || rate <= 0 || rate > 100) {
      setError("Enter a return rate greater than 0 and up to 100%."); return;
    }
    setSaving(true);
    try {
      const saved = await onSave({ id: editor?.id, investorId: form.investorId, eventId: event.id,
        allocatedAmount: amount, returnPercentage: rate, notes: form.notes });
      if (saved) close();
      else setError("Could not save the allocation. Check the available balance and try again.");
    } finally { setSaving(false); }
  };

  return <div>
    <div className="client-tab-heading">
      <div><h2>Investor contributions</h2><p>Allocate available investor principal and track the agreed return.</p></div>
      <button className="primary" type="button" disabled={!canAllocate || room <= 0 || Boolean(editor)}
        onClick={() => open()}><span className="plus">+</span> Add investor contribution</button>
    </div>
    {!canAllocate && <p className="modal-subtitle">A positive event total and an open event are required for new allocations.</p>}
    {editor && <form className="client-profile-panel" onSubmit={submit}>
      <div className="client-tab-heading"><div><h3>{editor.id ? "Edit contribution" : "Add contribution"}</h3>
        <p>Funding still available for this event · {money(room)}</p></div></div>
      <div className="form-grid">
        <div className="field full"><label htmlFor="event-investor">Investor *</label>
          <select id="event-investor" className="control" value={form.investorId} onChange={update("investorId")} disabled={Boolean(editor.id)} required>
            <option value="">Select an investor</option>
            {eligible.map((item) => <option key={item.id} value={item.id}>{item.name} · available {money(available(item.id))}</option>)}
          </select>
          {!eligible.length && <small className="modal-subtitle">No eligible investor with available principal. <button className="text-btn" type="button" onClick={onViewInvestors}>Open Investors</button></small>}
        </div>
        <div className="field"><label htmlFor="event-investor-amount">Contribution (₹) *</label>
          <input id="event-investor-amount" className="control" type="number" min="0.01" max={maxAmount || undefined} step="0.01" value={form.amount} onChange={update("amount")} required />
          <small className="modal-subtitle">Available principal · {money(balance)}</small></div>
        <div className="field"><label htmlFor="event-investor-rate">Return rate (%) *</label>
          <input id="event-investor-rate" className="control" type="number" min="0.01" max="100" step="0.01" value={form.rate} onChange={update("rate")} required /></div>
        <div className="field"><label>Expected interest</label><div className="control investor-allocation-preview">{money(interest)}</div></div>
        <div className="field"><label>Total principal + return</label><div className="control investor-allocation-preview">{money(roundMoney(amount + interest))}</div></div>
        <div className="field full"><label htmlFor="event-investor-notes">Agreement notes</label>
          <textarea id="event-investor-notes" className="control quotation-textarea" value={form.notes} onChange={update("notes")} /></div>
      </div>
      {error && <div className="auth-alert" role="alert">{error}</div>}
      <div className="modal-actions"><button className="secondary" type="button" onClick={close} disabled={saving}>Cancel</button>
        <button className="primary" type="submit" disabled={saving || !form.investorId}>{saving ? "Saving…" : "Save contribution"}</button></div>
    </form>}
    {eventAllocations.length ? <div className="payment-table-wrap"><table className="payment-table">
      <thead><tr><th>Investor</th><th>Principal</th><th>Rate</th><th>Interest</th><th>Principal + return</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>{eventAllocations.map((item) => {
        const settlement = settlementById.get(String(item.id));
        const interestAmount = allocationReturn(item, settlement);
        const principal = Number(item.allocatedAmount) || 0;
        return <tr key={item.id}><td>{investorById.get(String(item.investorId))?.name || "Investor"}</td>
          <td className="payment-amount">{money(principal)}</td><td>{Number(item.returnPercentage)}%</td>
          <td>{money(interestAmount)} <small>({settlement ? "earned" : "expected"})</small></td>
          <td className="payment-amount">{money(roundMoney(principal + interestAmount))}</td>
          <td>{payoutById.has(String(item.id)) ? "Paid out" : settlement && clientFullyPaid && event.status === "Completed" ? "Ready for payout" : event.status === "Completed" ? "Awaiting client payment" : "In progress"}</td>
          <td>{settlement && clientFullyPaid && event.status === "Completed" && !payoutById.has(String(item.id)) &&
            <button className="client-action" type="button" disabled={Boolean(payout) || Boolean(editor)} onClick={() => openPayout(item)}>Record payout</button>}
            <button className="client-action" type="button" disabled={Boolean(settlement) || !canAllocate || Boolean(editor) || investorById.get(String(item.investorId))?.status !== "Active"}
            onClick={() => open(item)}>Edit terms</button> <button className="client-action danger-action" type="button" disabled={Boolean(settlement) || event.status === "Completed" || Boolean(editor)} onClick={() => setVoiding(item)}>Delete</button></td></tr>;
      })}</tbody>
    </table></div> : !editor && <div className="empty detail-empty">No investor contributions have been allocated to this event.</div>}
    {payout && <form className="client-profile-panel" onSubmit={recordPayout}>
      <div className="client-tab-heading"><div><h3>Record investor payout</h3>
        <p>Record only after the money has been paid externally. No transfer is initiated here.</p></div></div>
      <div className="form-grid">
        <div className="field"><label>Principal</label><div className="control">{money(settlementById.get(String(payout.id))?.principalReleased)}</div></div>
        <div className="field"><label>Interest</label><div className="control">{money(settlementById.get(String(payout.id))?.interestEarned)}</div></div>
        <div className="field"><label htmlFor="event-payout-date">Payout date</label><input id="event-payout-date" type="date" className="control" required value={payoutDate} onChange={(e) => setPayoutDate(e.target.value)} /></div>
      </div>
      {payoutError && <div className="auth-alert" role="alert">{payoutError}</div>}
      <div className="modal-actions"><button type="button" className="secondary" disabled={saving} onClick={() => setPayout(null)}>Cancel</button>
        <button type="submit" className="primary" disabled={saving || !payoutDate}>{saving ? "Recording…" : "Confirm payout recorded"}</button></div>
    </form>}
    <p className="modal-subtitle">Principal and interest become available after the event is completed and the client has paid in full. Record the actual payout here after paying the investor.</p>
    {voidedAllocations.length > 0 && <details className="client-profile-panel"><summary>Deleted contribution history</summary>{voidedAllocations.map((item) => <p key={item.id}>{investorById.get(String(item.investorId))?.name || "Investor"} · {money(item.allocatedAmount)} · {item.voidReason}</p>)}</details>}
    {voiding && <VoidAllocationDialog allocation={voiding} onClose={() => setVoiding(null)} onVoid={onVoid} />}
  </div>;
}
