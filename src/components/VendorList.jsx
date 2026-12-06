import { vendors } from "../data/initialData.js";

export default function VendorList({ onNavigate }) {
  return (
    <section className="panel vendor-panel">
      <div className="panel-head">
        <div><div className="panel-title">Trusted vendor partners</div><div className="panel-sub">Your go-to team for every detail</div></div>
        <button className="text-btn" onClick={() => onNavigate("Vendors")}>Manage vendors&nbsp; ›</button>
      </div>
      <div className="vendor-list">
        {vendors.map((vendor) => (
          <div className="vendor" key={vendor.id}>
            <div className="vendor-logo">{vendor.mark}</div>
            <div className="vendor-info"><b>{vendor.name}</b><span>{vendor.service}</span></div>
            <span className="vendor-status">Preferred</span>
          </div>
        ))}
      </div>
    </section>
  );
}
