import { formatMoney } from "../utils/formatters.js";

const formatDate = (value) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  : "Date not set";

export default function AllEventsPanel({ events, onOpenEvent }) {
  const sortedEvents = [...events].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

  return (
    <section id="all-events" className="panel all-events-panel" aria-labelledby="all-events-title">
      <div className="panel-head">
        <div><div className="panel-title" id="all-events-title">All events</div><div className="panel-sub">Select an event to open its overview</div></div>
        <span className="panel-sub">{events.length} total</span>
      </div>
      {sortedEvents.length ? (
        <div className="all-events-list">
          {sortedEvents.map((event) => (
            <button
              className="all-event-row"
              type="button"
              key={event.id}
              onClick={() => onOpenEvent(event.id)}
              aria-label={`Open overview for ${event.name}`}
            >
              <span className="all-event-name"><strong>{event.name}</strong><small>{event.type || "Event"}</small></span>
              <span className="all-event-client">{event.client || "Client"}</span>
              <span className="all-event-date">{formatDate(event.date)}</span>
              <span className={`all-event-status ${event.status === "Completed" ? "completed" : ""}`}>{event.status}</span>
              <span className="all-event-total">{formatMoney(event.budget)}</span>
            </button>
          ))}
        </div>
      ) : <div className="all-events-empty">No events have been added yet.</div>}
    </section>
  );
}
