import { cleanText, requireId, run } from "./queryUtils.js";

const TYPES = ["Investment", "Return"];

const fromRow = (row) => row && ({
  ...row,
  eventId: row.event_id,
  transactionType: row.transaction_type,
  transactionDate: row.transaction_date,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (record) => {
  const investorName = cleanText(record.investorName || record.investor_name);
  const transactionType = record.transactionType || record.transaction_type;
  const amount = Number(record.amount);
  if (!investorName) throw new Error("Investor name is required.");
  if (!TYPES.includes(transactionType)) throw new Error("Select Investment or Return.");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Amount must be greater than zero.");
  return {
    investor_name: investorName,
    transaction_type: transactionType,
    amount,
    transaction_date: record.transactionDate || record.transaction_date || new Date().toISOString().slice(0, 10),
    event_id: record.eventId || record.event_id || null,
    notes: cleanText(record.notes) || null,
  };
};

export function createInvestorTransactionModel(supabase) {
  const table = () => supabase.from("investor_transactions");

  return {
    async list() {
      return (await run(table().select("*").order("transaction_date", { ascending: false }))).map(fromRow);
    },

    async getById(id) {
      return fromRow(await run(table().select("*").eq("id", requireId(id)).single()));
    },

    async create(record) {
      return fromRow(await run(table().insert(toRow(record)).select("*").single()));
    },

    async update(id, changes) {
      const recordId = requireId(id);
      const current = await this.getById(recordId);
      return fromRow(await run(table().update(toRow({ ...current, ...changes })).eq("id", recordId).select("*").single()));
    },

    async remove(id) {
      await run(table().delete().eq("id", requireId(id)));
      return true;
    },
  };
}
