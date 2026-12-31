import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  eventId: row.event_id,
  vendorId: row.vendor_id,
  ownerId: row.owner_id,
  agreedCost: Number(row.agreed_cost || 0),
  createdAt: row.created_at,
});

const toRow = (link) => {
  const eventId = link.eventId || link.event_id;
  const vendorId = link.vendorId || link.vendor_id;
  if (!eventId || !vendorId) throw new Error("Event and vendor are required.");
  return {
    event_id: eventId,
    vendor_id: vendorId,
    owner_id: link.ownerId || link.owner_id,
    service: cleanText(link.service) || null,
    agreed_cost: Number(link.agreedCost ?? link.agreed_cost) || 0,
    status: link.status || "Planning",
    notes: cleanText(link.notes) || null,
  };
};

export function createEventVendorModel(supabase) {
  const table = () => supabase.from("event_vendors");

  return {
    async list({ eventId, vendorId } = {}) {
      let query = table().select("*").order("created_at", { ascending: false });
      if (eventId) query = query.eq("event_id", eventId);
      if (vendorId) query = query.eq("vendor_id", vendorId);
      return (await run(query)).map(fromRow);
    },

    async create(link) {
      return fromRow(await run(table().insert(toRow(link)).select("*").single()));
    },

    async update(id, changes) {
      const rowId = requireId(id);
      const current = await run(table().select("*").eq("id", rowId).single());
      return fromRow(await run(table().update(toRow({ ...current, ...changes })).eq("id", rowId).select("*").single()));
    },

    async remove(id) {
      await run(table().delete().eq("id", requireId(id)));
      return true;
    },
  };
}
