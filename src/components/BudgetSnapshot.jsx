export default function BudgetSnapshot({ onNavigate, onAction }) {
  return (
    <section className="panel budget-panel">
      <div className="panel-head">
        <div><div className="panel-title">Budget snapshot</div><div className="panel-sub">Across your active events</div></div>
        <button className="text-btn" onClick={() => onNavigate("Budget & payments")}>Details&nbsp; ›</button>
      </div>
      <div className="budget-summary">
        <div className="budget-total"><span>Total planned</span><strong>₹38.5L</strong></div>
        <div className="budget-track budget-breakdown"><i /><em /></div>
        <div className="budget-legend"><span><i className="dot" />Spent ₹24.6L</span><span><i className="dot green" />Committed ₹7.7L</span></div>
      </div>
      <div className="quick-row">
        <button className="quick" onClick={() => onAction("Add a payment")}><span>＋</span>Add payment</button>
        <button className="quick" onClick={() => onAction("Create a checklist")}><span>☑</span>Checklist</button>
        <button className="quick" onClick={() => onAction("Invite a client")}><span>♙</span>Invite client</button>
      </div>
    </section>
  );
}
