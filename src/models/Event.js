import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  clientId: row.client_id,
  date: row.event_date,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (event) => {
  const name = cleanText(event.name);
  const clientId = event.clientId || event.client_id;
  if (!name) throw new Error("Event name is required.");
  if (!clientId) throw new Error("Client is required.");

  return {
    client_id: clientId,
    name,
    type: event.type || "Wedding",
    event_date: event.date || event.eventDate || event.event_date,
    venue: cleanText(event.venue) || null,
    budget: Number(event.budget) || 0,
    status: event.status || "New",
  };
};

export function createEventModel(supabase) {
  const table = () => supabase.from("events");

  return {
    async list({ clientId, status } = {}) {
      let query = table().select("*").order("event_date", { ascending: true });
      if (clientId) query = query.eq("client_id", clientId);
      if (status) query = query.eq("status", status);
      return (await run(query)).map(fromRow);
    },

    async getById(id) {
      const row = await run(table().select("*").eq("id", requireId(id)).single());
      return fromRow(row);
    },

    async create(event) {
      const payload = toRow({ ...event, status: "New" });
      if (!payload.event_date) throw new Error("Event date is required.");
      const row = await run(table().insert(payload).select("*").single());
      return fromRow(row);
    },

    async update(id, changes) {
      const current = await this.getById(requireId(id));
      const payload = toRow({ ...current, ...changes, budget: current.budget });
      if (!payload.event_date) throw new Error("Event date is required.");
      const row = await run(table().update(payload).eq("id", id).select("*").single());
      return fromRow(row);
    },

    async remove(id) {
      await run(table().delete().eq("id", requireId(id)));
      return true;
    },
  };
}
