import { cleanText, requireId, run } from "./queryUtils.js";

export const QUOTATION_STATUSES = ["Open", "InProgress", "Rejected", "Confirmed", "Need Update", "Submitted to Client"];

export const createQuotationNumber = () => {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `KEC-Q-${date}-${suffix}`;
};

const fromRow = (row) => row && ({
  ...row,
  quotationNumber: row.quotation_number,
  clientId: row.client_id,
  eventId: row.event_id,
  validUntil: row.valid_until,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (quotation) => {
  const title = cleanText(quotation.title);
  const clientId = quotation.clientId || quotation.client_id;
  const eventId = quotation.eventId || quotation.event_id;
  const amount = Number(quotation.amount);
  const status = quotation.status || "Open";
  if (!clientId) throw new Error("Client is required.");
  if (!eventId) throw new Error("Event is required.");
  if (!title) throw new Error("Quotation title is required.");
  if (!Number.isFinite(amount) || amount < 0) throw new Error("Quotation amount must be zero or more.");
  if (!QUOTATION_STATUSES.includes(status)) throw new Error("Select a valid quotation status.");
  return {
    client_id: clientId,
    event_id: eventId,
    quotation_number: quotation.quotationNumber || quotation.quotation_number || createQuotationNumber(),
    title,
    description: cleanText(quotation.description) || null,
    amount,
    valid_until: quotation.validUntil || quotation.valid_until || null,
    status,
    notes: cleanText(quotation.notes) || null,
  };
};

export function createQuotationModel(supabase) {
  const quotations = () => supabase.from("quotations");
  const auditLogs = () => supabase.from("quotation_audit_logs");

  return {
    async list({ clientId } = {}) {
      let query = quotations().select("*").order("created_at", { ascending: false });
      if (clientId) query = query.eq("client_id", clientId);
      return (await run(query)).map(fromRow);
    },

    async getById(id) {
      return fromRow(await run(quotations().select("*").eq("id", requireId(id)).single()));
    },

    async listAudit(quotationId) {
      const rows = await run(auditLogs().select("*").eq("quotation_id", requireId(quotationId)).order("edited_at", { ascending: false }));
      return rows.map((row) => ({
        ...row,
        quotationId: row.quotation_id,
        editedBy: row.edited_by,
        editorEmail: row.editor_email,
        fieldName: row.field_name,
        oldValue: row.old_value,
        newValue: row.new_value,
        editedAt: row.edited_at,
      }));
    },

    async create(quotation) {
      const payload = toRow(quotation);
      const row = await run(quotations().insert(payload).select("*").single());
      return fromRow(row);
    },

    async update(id, changes) {
      const quotationId = requireId(id);
      const current = await this.getById(quotationId);
      const payload = { ...toRow({ ...current, ...changes }), updated_at: new Date().toISOString() };
      return fromRow(await run(quotations().update(payload).eq("id", quotationId).select("*").single()));
    },

    async remove(id) {
      await run(quotations().delete().eq("id", requireId(id)));
      return true;
    },
  };
}
