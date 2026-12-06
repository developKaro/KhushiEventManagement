import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  companyName: row.company_name,
  gstDetails: row.gst_details,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (client) => {
  const type = client.type || "Individual";
  const companyName = type === "Company"
    ? cleanText(client.companyName || client.name)
    : null;
  const name = cleanText(type === "Company" ? companyName : client.name);

  if (!name) throw new Error(type === "Company" ? "Company Name is required." : "Client name is required.");
  if (type === "Company" && !companyName) throw new Error("Company Name is required.");

  return {
    type,
    name,
    company_name: companyName || null,
    gst_details: type === "Company" ? cleanText(client.gstDetails) || null : null,
    email: cleanText(client.email) || null,
    phone: cleanText(client.phone) || null,
    source: client.source || "Referral",
    status: client.status || "Active",
    notes: cleanText(client.notes) || null,
  };
};

export function createClientModel(supabase) {
  const table = () => supabase.from("clients");

  return {
    async list({ search, status } = {}) {
      let query = table().select("*").order("created_at", { ascending: false });
      if (status && status !== "All clients") query = query.eq("status", status);
      if (search?.trim()) {
        const term = search.trim().replace(/[,%()]/g, "");
        query = query.or(`name.ilike.%${term}%,company_name.ilike.%${term}%,gst_details.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
      }
      return (await run(query)).map(fromRow);
    },

    async getById(id) {
      const row = await run(table().select("*").eq("id", requireId(id)).single());
      return fromRow(row);
    },

    async create(client) {
      const row = await run(table().insert(toRow(client)).select("*").single());
      return fromRow(row);
    },

    async update(id, changes) {
      const current = await this.getById(requireId(id));
      const row = await run(table().update(toRow({ ...current, ...changes })).eq("id", id).select("*").single());
      return fromRow(row);
    },

    async remove(id) {
      await run(table().delete().eq("id", requireId(id)));
      return true;
    },
  };
}
