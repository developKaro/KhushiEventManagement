import StatCard from "./StatCard.jsx";

const compactMoney = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
}).format(Number(amount) || 0);

const card = (label, value, icon, tone, foot) => (
  <StatCard label={label} value={value} icon={icon} tone={tone} foot={foot} />
);

export default function StatsGrid({
  totalEvents,
  activeEventsCount,
  completedEventsCount,
  totalEventValue,
  pendingPayments,
  receivedPayments,
  receivedThisYear,
  totalExpenses,
  netCashProfit,
  investorInvestment,
  investorReturned,
  investorReturnable,
  currentYear,
}) {
  return (
    <div className="dashboard-metrics">
      <section className="dashboard-metric-section" aria-labelledby="event-metrics-title">
        <div className="dashboard-metric-heading"><h2 id="event-metrics-title">Event overview</h2><span>Events and confirmed quotation value</span></div>
        <div className="stats">
          {card("Total events", String(totalEvents), "▦", "gold", "All events in your workspace")}
          {card("Active events", String(activeEventsCount), "◷", "blue", "Not marked completed")}
          {card(`Completed in ${currentYear}`, String(completedEventsCount), "✓", "green", "Scheduled and completed this year")}
          {card("Total event value", compactMoney(totalEventValue), "₹", "gold", "Current confirmed quotation per event")}
        </div>
      </section>

      <section className="dashboard-metric-section" aria-labelledby="cashflow-metrics-title">
        <div className="dashboard-metric-heading"><h2 id="cashflow-metrics-title">Payments and profit</h2><span>Cash received and recorded spending</span></div>
        <div className="stats">
          {card("Pending payments", compactMoney(pendingPayments), "₹", "rose", "Outstanding across all events")}
          {card("Payments received", compactMoney(receivedPayments), "₹", "green", "All recorded client payments")}
          {card(`Received from ${currentYear} events`, compactMoney(receivedThisYear), "₹", "blue", "Payments for events dated this year")}
          {card("Recorded expenses", compactMoney(totalExpenses), "−", "rose", "Add expenses under Budget & payments")}
          {card("Net cash profit", compactMoney(netCashProfit), "↗", "green", "Payments received minus recorded expenses")}
        </div>
      </section>

      <section className="dashboard-metric-section" aria-labelledby="investor-metrics-title">
        <div className="dashboard-metric-heading"><h2 id="investor-metrics-title">Investor funds</h2><span>Contributions and repayments recorded</span></div>
        <div className="stats">
          {card("Investor investment", compactMoney(investorInvestment), "₹", "blue", "Total investor contributions")}
          {card("Returned to investors", compactMoney(investorReturned), "↙", "gold", "Total repayments recorded")}
          {card("Investor returnable", compactMoney(investorReturnable), "₹", "rose", "Outstanding principal + agreed return")}
        </div>
      </section>
    </div>
  );
}
