import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  contactName: row.contact_name,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (vendor) => {
  const name = cleanText(vendor.name);
  const service = cleanText(vendor.service);
  if (!name) throw new Error("Vendor name is required.");
  if (!service) throw new Error("Vendor service is required.");

  return {
    name,
    service,
    mark: cleanText(vendor.mark) || null,
    contact_name: cleanText(vendor.contactName) || null,
    email: cleanText(vendor.email) || null,
    phone: cleanText(vendor.phone) || null,
    status: vendor.status || "Active",
    notes: cleanText(vendor.notes) || null,
  };
};

export function createVendorModel(supabase) {
  const table = () => supabase.from("vendors");

  return {
    async list({ search, status } = {}) {
      let query = table().select("*").order("name", { ascending: true });
      if (status) query = query.eq("status", status);
      if (search?.trim()) query = query.ilike("name", `%${search.trim()}%`);
      return (await run(query)).map(fromRow);
    },

    async getById(id) {
      return fromRow(await run(table().select("*").eq("id", requireId(id)).single()));
    },

    async create(vendor) {
      return fromRow(await run(table().insert(toRow(vendor)).select("*").single()));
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
