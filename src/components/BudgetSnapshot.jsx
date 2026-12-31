import { formatMoneyExact as money } from "../utils/formatters.js";
export default function BudgetSnapshot({ onNavigate, events = [], expenses = [], eventVendors = [] }) {
  const ids = new Set(events.filter(e => e.status !== "Completed").map(e => String(e.id)));
  const planned = events.filter(e => ids.has(String(e.id))).reduce((sum,e)=>sum+Number(e.budget||0),0);
  const spent = expenses.filter(e=>ids.has(String(e.eventId))).reduce((sum,e)=>sum+Number(e.amount||0),0);
  const committed = eventVendors.filter(v=>ids.has(String(v.eventId))).reduce((sum,v)=>sum+Math.max(0,Number(v.agreedCost||0)-expenses.filter(e=>String(e.eventVendorId)===String(v.id)).reduce((s,e)=>s+Number(e.amount||0),0)),0);
  return <section className="panel budget-panel">
    <div className="panel-head"><div><div className="panel-title">Budget snapshot</div><div className="panel-sub">Across your active events</div></div><button className="text-btn" onClick={()=>onNavigate("Budget & payments")}>Details ›</button></div>
    <div className="budget-summary"><div className="budget-total"><span>Total planned</span><strong>{money(planned)}</strong></div><div className="budget-legend"><span>Spent {money(spent)}</span><span>Committed {money(committed)}</span></div></div>
    <div className="quick-row"><button className="quick" onClick={()=>onNavigate("Events")}><span>＋</span>Event payments</button><button className="quick" onClick={()=>onNavigate("Tasks & checklist")}><span>☑</span>Checklist</button><button className="quick" onClick={()=>onNavigate("Clients")}><span>♙</span>Clients</button></div>
  </section>;
}