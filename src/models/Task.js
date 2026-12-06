import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  eventId: row.event_id,
  event: row.event_label,
  dueDate: row.due_date,
  due: row.due_date ? new Date(`${row.due_date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "No due date",
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (task) => {
  const title = cleanText(task.title);
  if (!title) throw new Error("Task title is required.");
  return {
    event_id: task.eventId || task.event_id || null,
    event_label: cleanText(task.eventLabel || task.event) || null,
    title,
    due_date: task.dueDate || task.due_date || null,
    completed: Boolean(task.completed),
    priority: task.priority || "Normal",
    notes: cleanText(task.notes) || null,
  };
};

export function createTaskModel(supabase) {
  const table = () => supabase.from("tasks");

  return {
    async list({ eventId, completed } = {}) {
      let query = table().select("*").order("due_date", { ascending: true, nullsFirst: false });
      if (eventId) query = query.eq("event_id", eventId);
      if (typeof completed === "boolean") query = query.eq("completed", completed);
      return (await run(query)).map(fromRow);
    },

    async getById(id) {
      return fromRow(await run(table().select("*").eq("id", requireId(id)).single()));
    },

    async create(task) {
      return fromRow(await run(table().insert(toRow(task)).select("*").single()));
    },

    async update(id, changes) {
      const current = await this.getById(requireId(id));
      return fromRow(await run(table().update(toRow({ ...current, ...changes })).eq("id", id).select("*").single()));
    },

    async remove(id) {
      await run(table().delete().eq("id", requireId(id)));
      return true;
    },
  };
}
