import { cleanText, requireId, run } from "./queryUtils.js";

const CONTRIBUTION_TYPES = ["Investment", "Top-up"];
const TYPES = [...CONTRIBUTION_TYPES, "Return"];
const MINIMUM_CONTRIBUTION = 100000;

const fromRow = (row) => row && ({
  ...row,
  investorId: row.investor_id,
  investorName: row.investor_name,
  eventId: row.event_id,
  transactionType: row.transaction_type,
  transactionDate: row.transaction_date,
  createdAt: row.created_at,
});

const toRow = (record, investor) => {
  const investorId = record.investorId || record.investor_id || investor?.id;
  const investorName = cleanText(investor?.name || record.investorName || record.investor_name);
  const transactionType = record.transactionType || record.transaction_type;
  const amount = Number(record.amount);
  if (!investorId || !investorName) throw new Error("Select an investor profile.");
  if (!TYPES.includes(transactionType)) throw new Error("Select Investment, Top-up, or Return.");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Amount must be greater than zero.");
  if (CONTRIBUTION_TYPES.includes(transactionType) && amount < MINIMUM_CONTRIBUTION) {
    throw new Error("Each investment and top-up must be at least ₹1,00,000.");
  }
  return {
    investor_id: investorId,
    investor_name: investorName,
    transaction_type: transactionType,
    amount,
    transaction_date: record.transactionDate || record.transaction_date || new Date().toISOString().slice(0, 10),
    event_id: record.eventId || record.event_id || null,
    notes: cleanText(record.notes) || null,
  };
};

const formatMoney = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
}).format(amount || 0);

export function createInvestorTransactionModel(supabase) {
  const table = () => supabase.from("investor_transactions");

  return {
    async list({ investorId } = {}) {
      let query = table().select("*").order("transaction_date", { ascending: false });
      if (investorId) query = query.eq("investor_id", requireId(investorId));
      return (await run(query)).map(fromRow);
    },

    async getById(id) {
      return fromRow(await run(table().select("*").eq("id", requireId(id)).single()));
    },

    async create(record) {
      const investorId = requireId(record.investorId || record.investor_id, "investorId");
      const investor = await run(supabase.from("investors").select("id, name, status").eq("id", investorId).single());
      if (CONTRIBUTION_TYPES.includes(record.transactionType || record.transaction_type) && investor.status !== "Active") {
        throw new Error("Only Active investors can add an investment or top-up.");
      }
      const payload = toRow(record, investor);

      if (payload.transaction_type === "Return") {
        const [rows, allocations] = await Promise.all([
          table().select("transaction_type, amount").eq("investor_id", investorId),
          supabase.from("investor_event_allocations").select("allocated_amount").eq("investor_id", investorId),
        ]);
        if (rows.error) throw rows.error;
        if (allocations.error) throw allocations.error;
        const invested = rows.data
          .filter((item) => CONTRIBUTION_TYPES.includes(item.transaction_type))
          .reduce((sum, item) => sum + Number(item.amount || 0), 0);
        const returned = rows.data
          .filter((item) => item.transaction_type === "Return")
          .reduce((sum, item) => sum + Number(item.amount || 0), 0);
        const allocated = allocations.data.reduce((sum, item) => sum + Number(item.allocated_amount || 0), 0);
        const available = Math.max(invested - returned - allocated, 0);
        if (payload.amount > available) throw new Error(`Return exceeds the available balance of ${formatMoney(available)}.`);
      }

      return fromRow(await run(table().insert(payload).select("*").single()));
    },
  };
}
