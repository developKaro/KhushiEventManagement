import { useState } from "react";
import { formatMoney } from "../utils/formatters.js";

export default function VoidAllocationDialog({ allocation, onClose, onVoid }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    if (!reason.trim()) { setError("Enter a reason for deleting this contribution."); return; }
    setBusy(true);
    setError("");
    try {
      const saved = await onVoid(allocation, reason.trim());
      if (saved) onClose();
      else setError("Could not delete this contribution. Check its settlement status and try again.");
    } finally { setBusy(false); }
  };
  return <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}>
    <form className="modal" onSubmit={submit} aria-labelledby="void-allocation-title">
      <div className="modal-head"><div><h2 id="void-allocation-title">Delete investor contribution</h2>
        <p className="modal-subtitle">Remove the {formatMoney(allocation.allocatedAmount)} allocation and release its principal. The original record remains in the audit history.</p></div>
        <button className="close" type="button" onClick={onClose} disabled={busy} aria-label="Close">×</button></div>
      <div className="field"><label htmlFor="void-allocation-reason">Reason *</label>
        <textarea id="void-allocation-reason" className="control quotation-textarea" value={reason} onChange={(event) => setReason(event.target.value)} required /></div>
      {error && <div className="auth-alert" role="alert">{error}</div>}
      <div className="modal-actions"><button className="secondary" type="button" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="primary" type="submit" disabled={busy}>{busy ? "Deleting…" : "Delete contribution"}</button></div>
    </form>
  </div>;
}
