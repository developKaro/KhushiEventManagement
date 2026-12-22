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
  voidedAt: row.voided_at,
  voidReason: row.void_reason,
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
      let query = table().select("*").is("voided_at", null).order("created_at", { ascending: false });
      if (investorId) query = query.eq("investor_id", requireId(investorId));
      return (await run(query)).map(fromRow);
    },

    async listVoided() {
      return (await run(table().select("*").not("voided_at", "is", null).order("voided_at", { ascending: false }))).map(fromRow);
    },

    async voidAllocation(id, reason) {
      const allocationId = requireId(id);
      await run(supabase.rpc("void_investor_event_allocation", { p_allocation_id: allocationId, p_reason: cleanText(reason) }));
      return fromRow(await run(table().select("*").eq("id", allocationId).single()));
    },

    async listSettlements({ investorId } = {}) {
      let query = supabase.from("investor_event_settlements").select("*").order("settled_at", { ascending: false });
      if (investorId) query = query.eq("investor_id", requireId(investorId));
      return (await run(query)).map((row) => ({
        ...row,
        investorId: row.investor_id,
        allocationId: row.allocation_id,
        eventId: row.event_id,
        principalReleased: Number(row.principal_released),
        interestEarned: Number(row.interest_earned),
        settledAt: row.settled_at,
      }));
    },

    async listWithdrawals({ investorId } = {}) {
      let query = supabase.from("investor_withdrawals").select("*").order("withdrawal_date", { ascending: false });
      if (investorId) query = query.eq("investor_id", requireId(investorId));
      return (await run(query)).map((row) => ({
        ...row,
        investorId: row.investor_id,
        allocationId: row.allocation_id,
        principalComponent: Number(row.principal_component),
        interestComponent: Number(row.interest_component),
        withdrawalDate: row.withdrawal_date,
        createdAt: row.created_at,
      }));
    },

    async createWithdrawal(record) {
      const investorId = requireId(record.investorId || record.investor_id, "investorId");
      const amount = Number(record.amount);
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Withdrawal amount must be greater than zero.");
      return run(supabase.from("investor_withdrawals").insert({
        investor_id: investorId,
        allocation_id: record.allocationId || null,
        amount,
        withdrawal_date: record.withdrawalDate || record.withdrawal_date || new Date().toISOString().slice(0, 10),
        notes: cleanText(record.notes) || null,
      }).select("*").single()).then((row) => ({
        ...row,
        investorId: row.investor_id,
        allocationId: row.allocation_id,
        principalComponent: Number(row.principal_component),
        interestComponent: Number(row.interest_component),
        withdrawalDate: row.withdrawal_date,
        createdAt: row.created_at,
      }));
    },

    async listAudit(investorId) {
      let query = table().select("id");
      if (investorId) query = query.eq("investor_id", requireId(investorId));
      const allocations = await run(query);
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
