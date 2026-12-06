export default function Topbar({ page, onMenuToggle, onNotify }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn menu-toggle" onClick={onMenuToggle} aria-label="Open menu">☰</button>
        <div className="crumb">Khushi Events <span>/</span><b>{page}</b></div>
      </div>
      <div className="top-actions">
        <button className="icon-btn notification-button" onClick={onNotify} aria-label="Notifications">
          ♧<i className="notif-dot" />
        </button>
        <div className="avatar">SS</div>
      </div>
    </header>
  );
}
