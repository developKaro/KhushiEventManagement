import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  ownerId: row.owner_id,
  authUserId: row.auth_user_id,
  employeeDetails: row.employee_details || {},
  bankInformation: row.bank_information || {},
  salaryDetails: row.salary_details || {},
  salaryHistory: Array.isArray(row.salary_history) ? row.salary_history : [],
  bonusDetails: Array.isArray(row.bonus_details) ? row.bonus_details : [],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

function toRow(member) {
  const name = cleanText(member.name);
  const role = cleanText(member.role);
  if (!name || !role) throw new Error("Name and role are required.");
  const status = member.status || "Active";
  if (!["Active", "Inactive"].includes(status)) throw new Error("Invalid team member status.");
  return {
    name, role, status,
    department: cleanText(member.department) || null,
    email: cleanText(member.email) || null,
    phone: cleanText(member.phone) || null,
    notes: cleanText(member.notes) || null,
    auth_user_id: member.authUserId || null,
    employee_details: member.employeeDetails || {},
    bank_information: member.bankInformation || {},
    salary_details: member.salaryDetails || {},
    salary_history: Array.isArray(member.salaryHistory) ? member.salaryHistory : [],
    bonus_details: Array.isArray(member.bonusDetails) ? member.bonusDetails : [],
    updated_at: new Date().toISOString(),
  };
}

export function createTeamMemberModel(supabase) {
  const table = () => supabase.from("team_members");
  return {
    async list() {
      return (await run(table().select("*").order("name"))).map(fromRow);
    },
    async create(member) {
      return fromRow(await run(table().insert(toRow(member)).select("*").single()));
    },
    async update(id, member) {
      return fromRow(await run(table().update(toRow(member)).eq("id", requireId(id)).select("*").single()));
    },
    async remove(id) {
      await run(table().delete().eq("id", requireId(id)));
    },
  };
}
