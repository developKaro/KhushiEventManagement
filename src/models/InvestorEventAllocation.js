import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  investorId: row.investor_id,
  eventId: row.event_id,
  allocationPercentage: Number(row.allocation_percentage),
  eventBudgetSnapshot: Number(row.event_budget_snapshot),
  allocatedAmount: Number(row.allocated_amount),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (record) => {
  const investorId = requireId(record.investorId || record.investor_id, "investorId");
  const eventId = requireId(record.eventId || record.event_id, "eventId");
  const allocationPercentage = Number(record.allocationPercentage ?? record.allocation_percentage);
  if (!Number.isFinite(allocationPercentage) || allocationPercentage <= 0 || allocationPercentage > 100) {
    throw new Error("Enter an agreed percentage greater than 0 and no more than 100.");
  }
  return {
    investor_id: investorId,
    event_id: eventId,
    allocation_percentage: allocationPercentage,
    allocated_amount: Number(record.allocatedAmount ?? record.allocated_amount) || 0,
    notes: cleanText(record.notes) || null,
  };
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
