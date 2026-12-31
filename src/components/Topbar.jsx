import { THEME_OPTIONS } from "../theme.js";

export default function Topbar({ page, theme, onThemeChange, onMenuToggle, onNotify, onSignOut, user, teamMembers = [] }) {
  const linkedEmployee = teamMembers.find((member) => String(member.authUserId) === String(user?.id));
  const accountName = user?.user_metadata?.full_name
    || user?.user_metadata?.name
    || user?.user_metadata?.display_name
    || linkedEmployee?.name
    || "My account";
  const initials = accountName
    .split(/[\\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "U";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn menu-toggle" onClick={onMenuToggle} aria-label="Open menu">☰</button>
        <div className="crumb">Khushi Events <span>/</span><b>{page}</b></div>
      </div>
      <div className="top-actions">
        <label className="theme-picker">
          <span>Theme</span>
          <select value={theme} onChange={(event) => onThemeChange(event.target.value)} aria-label="Choose theme">
            {THEME_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
        </label>
        <button className="icon-btn notification-button" onClick={onNotify} aria-label="Notifications">
          ♧<i className="notif-dot" />
        </button>
        <button className="sign-out-button" onClick={onSignOut}>Sign out</button>
        <div className="avatar" aria-label={accountName} title={accountName}>{initials}</div>
      </div>
    </header>
  );
}
