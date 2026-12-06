import StatCard from "./StatCard.jsx";

export default function StatsGrid({ eventCount, openTaskCount, upcomingCount }) {
  return (
    <section className="stats" aria-label="Event summary">
      <StatCard label="Active events" value={String(eventCount).padStart(2, "0")} icon="▦" tone="gold" foot={<><em>2 events</em> this month</>} />
      <StatCard label="Tasks to complete" value={String(openTaskCount).padStart(2, "0")} icon="☑" tone="green" foot="Across all active events" />
      <StatCard label="Upcoming in 30 days" value={String(upcomingCount).padStart(2, "0")} icon="◷" tone="blue" foot={<>Next event <em>in 5 days</em></>} />
      <StatCard label="Pending payments" value="₹4.8L" icon="₹" tone="rose" foot={<>From <em>3 clients</em></>} />
    </section>
  );
}
