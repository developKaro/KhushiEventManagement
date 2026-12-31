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
      ["Company Expenses", "▤"],
      ["Investors", "♟"],
      ["Team", "♧"],
      ["Reports", "▤"],
    ],
  },
];

export default function Sidebar({ activePage, isOpen, onNavigate, onCloseMenu, user, teamMembers = [], companyAccessRole = "member" }) {
  const linkedEmployee = teamMembers.find((member) => String(member.authUserId) === String(user?.id));
  const accountName = user?.user_metadata?.full_name
    || user?.user_metadata?.name
    || user?.user_metadata?.display_name
    || linkedEmployee?.name
    || "My account";
  const accessLabel = companyAccessRole
    ? companyAccessRole.charAt(0).toUpperCase() + companyAccessRole.slice(1)
    : null;
  const accountRole = accessLabel || user?.user_metadata?.role || user?.user_metadata?.title || linkedEmployee?.role || "Signed in";
  const initials = accountName
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "U";

  return (
    <>
      <button
        className={`sidebar-backdrop ${isOpen ? "visible" : ""}`}
        onClick={onCloseMenu}
        aria-label="Close menu"
      />
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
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
          <div className="user-row">
            <div className="avatar">{initials}</div>
            <div><div className="user-name">{accountName}</div><div className="user-role">{accountRole}</div></div>
          </div>
        </div>
      </aside>
    </>
  );
}
