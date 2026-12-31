import { useEffect, useMemo, useState } from "react";

export default function ClientComboBox({ id, clients = [], value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selectedClient = clients.find((client) => String(client.id) === String(value));
  const selectedLabel = selectedClient?.name || selectedClient?.companyName || "";
  const matches = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return clients.filter((client) => {
      const label = client.name || client.companyName || "";
      return !search || label.toLocaleLowerCase().includes(search);
    });
  }, [clients, query]);

  useEffect(() => {
    if (!open) setQuery(selectedLabel);
  }, [open, selectedLabel]);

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
        value={open ? query : selectedLabel}
        placeholder="Type to search clients"
        required
        onFocus={() => { setQuery(""); setOpen(true); }}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={(event) => {
          if (event.key === "Escape") { setOpen(false); setQuery(selectedLabel); }
          if (event.key === "Enter" && open && matches.length) {
            event.preventDefault();
            const client = matches[0];
            onChange(String(client.id));
            setQuery(client.name || client.companyName || "");
            setOpen(false);
          }
        }}
      />
      {open && (
        <div id={`${id}-options`} role="listbox" aria-label="Clients" style={{ position: "absolute", zIndex: 30, top: "calc(100% + 4px)", left: 0, right: 0, maxHeight: 220, overflowY: "auto", background: "var(--surface, #fff)", border: "1px solid var(--border, #d8d8d8)", borderRadius: 10, boxShadow: "0 10px 28px rgba(0,0,0,.14)", padding: 4 }}>
          {matches.length ? matches.map((client) => {
            const label = client.name || client.companyName || "Client";
            return <button key={client.id} type="button" role="option" aria-selected={String(client.id) === String(value)} onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(String(client.id)); setQuery(label); setOpen(false); }} style={{ display: "block", width: "100%", textAlign: "left", border: 0, borderRadius: 6, padding: "9px 10px", background: String(client.id) === String(value) ? "var(--surface-muted, #f1f3f5)" : "transparent", color: "inherit", cursor: "pointer" }}>{label}</button>;
          }) : <div role="status" style={{ padding: "9px 10px", color: "var(--muted, #666)" }}>No matching clients</div>}
        </div>
      )}
    </div>
  );
}
