const navGroups = [
  {
    label: "Workspace",
    items: [
      ["Overview", "◫"],
      ["Events", "▦"],
      ["Tasks & checklist", "☑"],
      ["Clients", "♙"],
      ["Quotations", "▧"],
      ["Vendors", "◇"],
    ],
  },
  {
    label: "Manage",
    items: [
      ["Budget & payments", "₹"],
      ["Investors", "♟"],
      ["Team", "♧"],
      ["Reports", "▤"],
    ],
  },
];

export default function Sidebar({ activePage, isOpen, onNavigate, onCloseMenu, onCreateEvent }) {
  return (
    <>
      <button
        className={`sidebar-backdrop ${isOpen ? "visible" : ""}`}
        onClick={onCloseMenu}
        aria-label="Close menu"
      />
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">K</div>
          <div>
            <div className="brand-name">Khushi Events</div>
            <div className="brand-sub">CREATIONS · EST. 2017</div>
          </div>
        </div>

        {navGroups.map((group) => (
          <div className="nav-group" key={group.label}>
            <div className="nav-label">{group.label}</div>
            <nav className="nav" aria-label={`${group.label} navigation`}>
              {group.items.map(([label, icon]) => (
                <button
                  className={activePage === label ? "active" : ""}
                  key={label}
                  onClick={() => onNavigate(label)}
                >
                  <span className="nav-icon" aria-hidden="true">{icon}</span>
                  {label}
                </button>
              ))}
            </nav>
          </div>
        ))}

        <div className="side-bottom">
          <div className="help-card">
            <strong>Planning a new event?</strong>
            <p>Keep your team, budget and vendors in sync from the first call to the final setup.</p>
            <button onClick={onCreateEvent}>＋ Create an event</button>
          </div>
          <div className="user-row">
            <div className="avatar">SS</div>
            <div><div className="user-name">Satish Satyala</div><div className="user-role">Event Director</div></div>
          </div>
        </div>
      </aside>
    </>
  );
}
