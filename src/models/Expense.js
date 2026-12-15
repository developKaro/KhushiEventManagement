import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  eventId: row.event_id,
  eventVendorId: row.event_vendor_id,
  expenseDate: row.expense_date,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (record) => {
  const description = cleanText(record.description);
  const amount = Number(record.amount);
  if (!description) throw new Error("Expense description is required.");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Expense amount must be greater than zero.");
  return {
    event_id: record.eventId || record.event_id || null,
    event_vendor_id: record.eventVendorId || record.event_vendor_id || null,
    description,
    category: cleanText(record.category) || "General",
    vendor_name: cleanText(record.vendorName || record.vendor_name) || null,
    amount,
    expense_date: record.expenseDate || record.expense_date || new Date().toISOString().slice(0, 10),
    notes: cleanText(record.notes) || null,
  };
};

export function createExpenseModel(supabase) {
  const table = () => supabase.from("expenses");

  return {
    async list({ eventId } = {}) {
      let query = table().select("*").order("expense_date", { ascending: false });
      if (eventId) query = query.eq("event_id", eventId);
      return (await run(query)).map(fromRow);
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
