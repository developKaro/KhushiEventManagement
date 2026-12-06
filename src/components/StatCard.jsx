export default function StatCard({ label, value, icon, tone, foot }) {
  return (
    <article className="stat">
      <div className="stat-top">{label}<span className={`stat-icon ${tone}`}>{icon}</span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">{foot}</div>
    </article>
  );
}
