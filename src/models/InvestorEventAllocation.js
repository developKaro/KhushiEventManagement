import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  investorId: row.investor_id,
  eventId: row.event_id,
  allocationPercentage: Number(row.allocation_percentage),
  returnPercentage: Number(row.return_percentage),
  expectedReturnAmount: Number(row.expected_return_amount),
  eventBudgetSnapshot: Number(row.event_budget_snapshot),
  allocatedAmount: Number(row.allocated_amount),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (record) => {
  const investorId = requireId(record.investorId || record.investor_id, "investorId");
  const eventId = requireId(record.eventId || record.event_id, "eventId");
  const returnPercentage = Number(record.returnPercentage ?? record.return_percentage);
  const allocatedAmount = Number(record.allocatedAmount ?? record.allocated_amount);
  if (!Number.isFinite(allocatedAmount) || allocatedAmount <= 0) {
    throw new Error("Enter an investor amount greater than zero.");
  }
  if (!Number.isFinite(returnPercentage) || returnPercentage < 0 || returnPercentage > 100) {
    throw new Error("Enter a return percentage from 0 to 100.");
  }
  return {
    investor_id: investorId,
    event_id: eventId,
    return_percentage: returnPercentage,
    allocated_amount: allocatedAmount,
    notes: cleanText(record.notes) || null,
  }
};

export function createInvestorEventAllocationModel(supabase) {
  const table = () => supabase.from("investor_event_allocations");

  return {
    async list({ investorId } = {}) {
      let query = table().select("*").order("created_at", { ascending: false });
      if (investorId) query = query.eq("investor_id", requireId(investorId));
      return (await run(query)).map(fromRow);
    },

    async listAudit(investorId) {
      const allocations = await this.list({ investorId });
      if (!allocations.length) return [];
      return run(supabase.from("investor_event_allocation_audit_logs")
        .select("*")
        .in("allocation_id", allocations.map((item) => item.id))
        .order("changed_at", { ascending: false }));
    },

    async save(record) {
      const payload = toRow(record);
      const query = record.id
        ? table().update(payload).eq("id", requireId(record.id))
        : table().insert(payload);
      return fromRow(await run(query.select("*").single()));
    },
  };
}
