import { createClientModel } from "./Client.js";
import { createEventModel } from "./Event.js";
import { createExpenseModel } from "./Expense.js";
import { createInvestorTransactionModel } from "./InvestorTransaction.js";
import { createEventTypeModel } from "./EventType.js";
import { createInvestorModel } from "./Investor.js";
import { createInvestorEventAllocationModel } from "./InvestorEventAllocation.js";
import { createEventVendorModel } from "./EventVendor.js";
import { createPaymentModel } from "./Payment.js";
import { createQuotationModel } from "./Quotation.js";
import { createTaskModel } from "./Task.js";
import { createTeamMemberModel } from "./TeamMember.js";
import { createVendorModel } from "./Vendor.js";

export function createModels(supabase) {
  if (!supabase || typeof supabase.from !== "function") {
    throw new Error("Pass a configured Supabase client to createModels().");
  }

  return {
    clients: createClientModel(supabase),
    events: createEventModel(supabase),
    expenses: createExpenseModel(supabase),
    investorTransactions: createInvestorTransactionModel(supabase),
    eventTypes: createEventTypeModel(supabase),
    investors: createInvestorModel(supabase),
    investorEventAllocations: createInvestorEventAllocationModel(supabase),
    eventVendors: createEventVendorModel(supabase),
    payments: createPaymentModel(supabase),
    quotations: createQuotationModel(supabase),
    tasks: createTaskModel(supabase),
    vendors: createVendorModel(supabase),
    teamMembers: createTeamMemberModel(supabase),
  };
}
