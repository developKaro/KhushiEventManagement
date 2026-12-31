import { formatDayMonth, formatMoney } from "../utils/formatters.js";

export default function UpcomingEvents({ events, query, status, onQueryChange, onStatusChange, onOpenEvent, onViewAll }) {
  const filtered = events
    .filter((event) => status === "All events" || event.status === status)
    .filter((event) => `${event.name} ${event.client} ${event.venue}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section className="panel">
      <div className="panel-head event-panel-head">
        <div><div className="panel-title">Upcoming events</div><div className="panel-sub">Your next celebrations and productions</div></div>
        <div className="event-tools">
          <label className="search"><span className="sr-only">Search events</span><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search events" /></label>
          <label className="sr-only" htmlFor="event-status">Filter events</label>
          <select id="event-status" className="filter" value={status} onChange={(event) => onStatusChange(event.target.value)}>
            <option>All events</option><option>New</option><option>Confirmed</option><option>Inprogress</option><option>Completed</option>
          </select>
        </div>
      </div>
      <div className="event-list">
        {filtered.length ? filtered.slice(0, 6).map((event) => {
          const date = formatDayMonth(event.date);
          return (
            <article
              className="event"
              key={event.id}
              role="button"
              tabIndex={0}
              aria-label={`Open ${event.name} event overview`}
              onClick={() => onOpenEvent?.(event.id)}
              onKeyDown={(keyEvent) => {
                if (keyEvent.key === "Enter" || keyEvent.key === " ") {
                  keyEvent.preventDefault();
                  onOpenEvent?.(event.id);
                }
              }}
              style={{ cursor: "pointer" }}
            >
              <div className="date-badge"><b>{date.day}</b><span>{date.month}</span></div>
              <div className="event-main">
                <div className="event-name">{event.name}</div>
                <div className="event-client">{event.client}</div>
                <div className="event-meta"><span>⌖ {event.venue || "Location to confirm"}</span><span>◷ {event.type}</span></div>
              </div>
              <div className="event-right">
                <span className={`pill ${event.status.toLowerCase()}`}>{event.status}</span>
                <div className="budget-mini"><b>{formatMoney(event.budget)}</b></div>
              </div>
            </article>
          );
        }) : <div className="empty">No events match your search.</div>}
      </div>
      <div className="panel-footer"><button className="text-btn" onClick={onViewAll}>View all events&nbsp; ›</button></div>
    </section>
  );
}
