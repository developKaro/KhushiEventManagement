import { useMemo, useState } from "react";

const COMMON_EVENT_TYPES = [
  "Wedding", "Engagement", "Reception", "Mehndi", "Sangeet", "Haldi",
  "Naming ceremony", "Baby shower", "Birthday", "Anniversary", "Housewarming",
  "Religious ceremony", "Corporate event", "Conference", "Seminar", "Product launch",
  "Award ceremony", "Team building", "Exhibition", "Trade show", "Concert", "Festival",
  "Fashion show", "Charity / fundraiser", "Graduation", "School / college event",
  "Sports event", "Private party", "Social celebration", "Other",
];

export default function EventTypeComboBox({ id, value, onChange, eventTypes = [] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const options = useMemo(() => {
    const names = [...COMMON_EVENT_TYPES, ...eventTypes.map((item) => item.name), value]
      .map((name) => String(name || "").trim())
      .filter(Boolean);
    return [...new Map(names.map((name) => [name.toLocaleLowerCase(), name])).values()]
      .sort((a, b) => a.localeCompare(b));
  }, [eventTypes, value]);
  const matches = options.filter((name) => name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  const choose = (name) => {
    onChange(name);
    setQuery("");
    setOpen(false);
    setActiveIndex(0);
  };

  return (
    <div style={{ position: "relative" }}>
      <input
        id={id}
        className="control"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        autoComplete="off"
        value={open ? query : value}
        onFocus={() => { setQuery(""); setOpen(true); }}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); setActiveIndex(0); }}
        onBlur={() => window.setTimeout(() => { setOpen(false); setQuery(""); }, 120)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && matches.length) { event.preventDefault(); setOpen(true); setActiveIndex((index) => (index + 1) % matches.length); }
          if (event.key === "ArrowUp" && matches.length) { event.preventDefault(); setOpen(true); setActiveIndex((index) => (index - 1 + matches.length) % matches.length); }
          if (event.key === "Enter" && open && matches.length) { event.preventDefault(); choose(matches[activeIndex] || matches[0]); }
          if (event.key === "Escape") { setOpen(false); setQuery(""); }
        }}
        placeholder="Type to search event types"
        required
      />
      {open && (
        <div id={`${id}-options`} role="listbox" aria-label="Event types" style={{ position: "absolute", zIndex: 30, top: "calc(100% + 4px)", left: 0, right: 0, maxHeight: 220, overflowY: "auto", background: "var(--surface, #fff)", border: "1px solid var(--border, #d8d8d8)", borderRadius: 10, boxShadow: "0 10px 28px rgba(0,0,0,.14)", padding: 4 }}>
          {matches.length ? matches.map((name, index) => (
            <button key={name} type="button" role="option" aria-selected={name === value} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(name)} style={{ display: "block", width: "100%", textAlign: "left", border: 0, borderRadius: 6, padding: "9px 10px", background: index === activeIndex ? "var(--surface-muted, #f1f3f5)" : "transparent", color: "inherit", cursor: "pointer" }}>{name}</button>
          )) : <div role="status" style={{ padding: "9px 10px", color: "var(--muted, #666)" }}>No matching event types</div>}
        </div>
      )}
    </div>
  );
}
