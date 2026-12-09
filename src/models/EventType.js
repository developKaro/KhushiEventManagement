import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  isActive: row.is_active,
  createdAt: row.created_at,
});

export function createEventTypeModel(supabase) {
  const table = () => supabase.from("event_types");

  return {
    async list({ activeOnly = true } = {}) {
      let query = table().select("*").order("name", { ascending: true });
      if (activeOnly) query = query.eq("is_active", true);
      return (await run(query)).map(fromRow);
    },

    async create(eventType) {
      const name = cleanText(eventType.name);
      if (!name) throw new Error("Event type name is required.");
      const existing = await this.list({ activeOnly: false });
      const duplicate = existing.find((item) => item.name.toLowerCase() === name.toLowerCase());
      if (duplicate) return duplicate;
      const row = await run(table().upsert({ name, is_active: eventType.isActive ?? true }, { onConflict: "owner_id,name", ignoreDuplicates: true }).select("*").single());
      return fromRow(row);
    },

    async update(id, changes) {
      const eventTypeId = requireId(id);
      const payload = {};
      if (changes.name !== undefined) {
        payload.name = cleanText(changes.name);
        if (!payload.name) throw new Error("Event type name is required.");
      }
      if (changes.isActive !== undefined || changes.is_active !== undefined) {
        payload.is_active = changes.isActive ?? changes.is_active;
      }
      const row = await run(table().update(payload).eq("id", eventTypeId).select("*").single());
      return fromRow(row);
    },

    async remove(id) {
      await run(table().delete().eq("id", requireId(id)));
      return true;
    },
  };
}
