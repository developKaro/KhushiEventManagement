import StatCard from "./StatCard.jsx";

const compactMoney = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
}).format(Number(amount) || 0);

export default function StatsGrid({
  pendingPayments,
  activeEventsCount,
  completedEventsCount,
  receivedThisYear,
  currentYear,
}) {
  return (
    <section className="stats" aria-label="Event dashboard overview">
      <StatCard label="Pending payments" value={compactMoney(pendingPayments)} icon="₹" tone="rose" foot="Outstanding across all events" />
      <StatCard label="Active events" value={String(activeEventsCount)} icon="▦" tone="gold" foot="Events not marked completed" />
      <StatCard label={`Events completed in ${currentYear}`} value={String(completedEventsCount)} icon="✓" tone="green" foot="Based on event date and status" />
      <StatCard label={`Received from ${currentYear} events`} value={compactMoney(receivedThisYear)} icon="₹" tone="blue" foot="Payments for events dated this year" />
    </section>
  );
}
