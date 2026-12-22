export function formatMoney(value) {
  const amount = Number(value);
  if (!amount) return "Budget to confirm";
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)}L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatMoneyExact(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export function formatDayMonth(date) {
  const value = new Date(`${date}T12:00:00`);
  return {
    day: value.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: value.toLocaleDateString("en-IN", { month: "short" }),
  };
}

export function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}
