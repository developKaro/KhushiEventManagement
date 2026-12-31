export const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export function allocationReturn(allocation, settlement) {
  if (settlement) return Number(settlement.interestEarned) || 0;
  return allocation.expectedReturnAmount != null
    ? Number(allocation.expectedReturnAmount) || 0
    : roundMoney((Number(allocation.allocatedAmount) || 0) * (Number(allocation.returnPercentage) || 0) / 100);
}

export function availablePrincipal(investorId, transactions, allocations, settlements, withdrawals, excludingId = null) {
  const id = String(investorId);
  const records = transactions.filter((item) => String(item.investorId) === id);
  const sumTypes = (types) => records.filter((item) => types.includes(item.transactionType))
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const settled = new Set(settlements.map((item) => String(item.allocationId)));
  const allocated = allocations.filter((item) => String(item.investorId) === id
    && String(item.id) !== String(excludingId || "") && !settled.has(String(item.id)))
    .reduce((sum, item) => sum + (Number(item.allocatedAmount) || 0), 0);
  const withdrawn = withdrawals.filter((item) => String(item.investorId) === id)
    .reduce((sum, item) => sum + (Number(item.principalComponent) || 0), 0);
  return Math.max(roundMoney(sumTypes(["Investment", "Top-up", "Principal Adjustment"]) - sumTypes(["Return"]) - withdrawn - allocated), 0);
}

// An event settlement returns principal to the investor's available balance and
// credits earned interest. An external withdrawal is a separate transaction.
export function allocationSettlementStatus(event, settlement) {
  if (settlement) return "Settled";
  if (event?.status === "Completed") return "Awaiting settlement";
  return "In progress";
}
