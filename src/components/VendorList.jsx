export default function VendorList({ vendors = [], showAll = false }) {
  return (
    <section className="panel vendor-panel">
      <div className="panel-head">
        <div><div className="panel-title">Vendors</div><div className="panel-sub">Event service providers in your workspace</div></div>
      </div>
      <div className="vendor-list">
        {(showAll ? vendors : vendors.slice(0, 4)).map((vendor) => (
          <div className="vendor" key={vendor.id}>
            <div className="vendor-logo">{vendor.mark}</div>
            <div className="vendor-info"><b>{vendor.name}</b><span>{vendor.service}</span></div>
            <span className="vendor-status">{vendor.status || "Active"}</span>
          </div>
        ))}
        {!vendors.length && <div className="empty">Your vendors will appear here.</div>}
      </div>
    </section>
  );
}

