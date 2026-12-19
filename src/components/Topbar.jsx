import { THEME_OPTIONS } from "../theme.js";

export default function Topbar({ page, theme, onThemeChange, onMenuToggle, onNotify, onSignOut }) {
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
        <div className="avatar">SS</div>
      </div>
    </header>
  );
}
