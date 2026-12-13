import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  investorCode: row.investor_code,
  idProofType: row.id_proof_type,
  idProofLast4: row.id_proof_last4,
  bankName: row.bank_name,
  accountHolderName: row.account_holder_name,
  accountLast4: row.account_last4,
  agreementDetails: row.agreement_details,
  kycStatus: row.kyc_status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toRow = (investor) => {
  const name = cleanText(investor.name);
  if (!name) throw new Error("Investor name is required.");
  return {
    name,
    phone: cleanText(investor.phone) || null,
    email: cleanText(investor.email) || null,
    address: cleanText(investor.address) || null,
    id_proof_type: cleanText(investor.idProofType || investor.id_proof_type) || null,
    id_proof_last4: cleanText(investor.idProofLast4 || investor.id_proof_last4) || null,
    bank_name: cleanText(investor.bankName || investor.bank_name) || null,
    account_holder_name: cleanText(investor.accountHolderName || investor.account_holder_name) || null,
    ifsc: cleanText(investor.ifsc).toUpperCase() || null,
    account_last4: cleanText(investor.accountLast4 || investor.account_last4) || null,
    agreement_details: cleanText(investor.agreementDetails || investor.agreement_details) || null,
    status: investor.status || "Active",
    kyc_status: investor.kycStatus || investor.kyc_status || "Pending",
  };
};

export function createInvestorModel(supabase) {
  const table = () => supabase.from("investors");
  const audit = () => supabase.from("investor_audit_logs");

  return {
    async list() {
      return (await run(table().select("*").order("created_at", { ascending: false }))).map(fromRow);
    },

    async getById(id) {
      return fromRow(await run(table().select("*").eq("id", requireId(id)).single()));
    },

    async listAudit(investorId) {
      return run(audit().select("*").eq("investor_id", requireId(investorId)).order("changed_at", { ascending: false }));
    },

    async create(investor) {
      return fromRow(await run(table().insert(toRow(investor)).select("*").single()));
    },

    async update(id, changes) {
      const investorId = requireId(id);
      const current = await this.getById(investorId);
      const payload = toRow({ ...current, ...changes });
      return fromRow(await run(table().update(payload).eq("id", investorId).select("*").single()));
    },
  };
}
