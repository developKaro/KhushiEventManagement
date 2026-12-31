import { useCallback, useEffect, useMemo, useState } from "react";
import BudgetSnapshot from "./components/BudgetSnapshot.jsx";
import CreateEventModal from "./components/CreateEventModal.jsx";
import ClientsPage from "./components/ClientsPage.jsx";
import QuotationsPage from "./components/QuotationsPage.jsx";
import AuthPage from "./components/AuthPage.jsx";
import EventOverviewPage from "./components/EventOverviewPage.jsx";
import FinanceRecordsPage from "./components/FinanceRecordsPage.jsx";
import InvestorsPage from "./components/InvestorsPage.jsx";
import EventsPage from "./components/EventsPage.jsx";
import VendorsPage from "./components/VendorsPage.jsx";
import TeamPage from "./components/TeamPage.jsx";
import PasswordRecoveryPage from "./components/PasswordRecoveryPage.jsx";
import PriorityTasks from "./components/PriorityTasks.jsx";
import Sidebar from "./components/Sidebar.jsx";
import StatsGrid from "./components/StatsGrid.jsx";
import Toast from "./components/Toast.jsx";
import Topbar from "./components/Topbar.jsx";
import { useTheme } from "./theme.js";
import UpcomingEvents from "./components/UpcomingEvents.jsx";
import PendingVendorPayments from "./components/PendingVendorPayments.jsx";
import CompanyExpensesPage from "./components/CompanyExpensesPage.jsx";
import { createModels } from "./models/index.js";
import { supabase, supabaseConfigured } from "./lib/supabase.js";
import { validateFormSubmission, clearFieldValidation } from "./utils/formValidation.js";
import { allocationReturn } from "./utils/investorFunding.js";

const dateLabel = new Intl.DateTimeFormat("en-IN", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
}).format(new Date());

const money = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2,
}).format(Number(amount) || 0);

export default function App() {
  const models = useMemo(() => supabase ? createModels(supabase) : null, []);
  const { theme, setTheme } = useTheme();
  const [session, setSession] = useState(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [clients, setClients] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [investorTransactions, setInvestorTransactions] = useState([]);
  const [investors, setInvestors] = useState([]);
  const [investorEventAllocations, setInvestorEventAllocations] = useState([]);
  const [voidedInvestorEventAllocations, setVoidedInvestorEventAllocations] = useState([]);
  const [investorEventSettlements, setInvestorEventSettlements] = useState([]);
  const [investorWithdrawals, setInvestorWithdrawals] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [companyAccessRole, setCompanyAccessRole] = useState("member");
  const [eventVendors, setEventVendors] = useState([]);
  const [eventTypes, setEventTypes] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [activePage, setActivePage] = useState("Overview");
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All events");
  const [toastMessage, setToastMessage] = useState("");

  const notify = useCallback((message) => {
    setToastMessage(message);
    window.clearTimeout(window.kecToastTimer);
    window.kecToastTimer = window.setTimeout(() => setToastMessage(""), 3000);
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!models) return;
    setLoading(true);
    setLoadError("");
    try {
      const [nextClients, rawEvents, nextTasks, nextPayments, nextVendors, nextEventVendors, nextEventTypes, nextQuotations, nextExpenses, nextInvestorTransactions, nextInvestors, nextInvestorEventAllocations, nextInvestorEventSettlements, nextInvestorWithdrawals, nextVoidedAllocations, nextTeamMembers] = await Promise.all([
        models.clients.list(), models.events.list(), models.tasks.list(), models.payments.list(), models.vendors.list(), models.eventVendors.list(), models.eventTypes.list(), models.quotations.list(),  models.expenses.list(), models.investorTransactions.list(), models.investors.list(), models.investorEventAllocations.list(), models.investorEventAllocations.listSettlements(), models.investorEventAllocations.listWithdrawals(), models.investorEventAllocations.listVoided(), models.teamMembers.list(),
      ]);
      const nextEvents = rawEvents.map((event) => ({
        ...event,
        client: nextClients.find((client) => String(client.id) === String(event.clientId))?.name || "Client",
      }));
      const stagedEvents = nextEvents.map((event) => {
        const links = nextEventVendors.filter((link) => String(link.eventId) === String(event.id));
        let nextStatus;
        if (links.length) {
          const allVendorPaymentsComplete = links.every((link) => {
            const paid = nextExpenses.filter((expense) => String(expense.eventVendorId) === String(link.id))
              .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
            return paid >= (Number(link.agreedCost) || 0);
          });
          nextStatus = allVendorPaymentsComplete ? "Completed" : "Inprogress";
        } else {
          nextStatus = nextQuotations.some((quotation) => String(quotation.eventId) === String(event.id) && quotation.status === "Confirmed")
            ? "Confirmed"
            : "New";
        }
        return { ...event, status: nextStatus };
      });
      const changedEvents = stagedEvents.filter((event, index) => event.status !== nextEvents[index].status);
      const stageResults = await Promise.allSettled(changedEvents.map((event) => models.events.update(event.id, { status: event.status })));
      const failedStageIds = new Set(changedEvents.filter((event, index) => stageResults[index].status === "rejected").map((event) => String(event.id)));
      const persistedEvents = stagedEvents.map((event, index) => failedStageIds.has(String(event.id)) ? nextEvents[index] : event);
      // Status transitions may create settlements in the database.
      const refreshedSettlements = changedEvents.length ? await models.investorEventAllocations.listSettlements() : nextInvestorEventSettlements;
      setClients(nextClients);
      setEvents(persistedEvents);
      setTasks(nextTasks);
      setPayments(nextPayments);
      setExpenses(nextExpenses);
      setInvestorTransactions(nextInvestorTransactions);
      setInvestors(nextInvestors);
      setInvestorEventAllocations(nextInvestorEventAllocations);
      setVoidedInvestorEventAllocations(nextVoidedAllocations);
      setInvestorEventSettlements(refreshedSettlements);
      setInvestorWithdrawals(nextInvestorWithdrawals);
      setVendors(nextVendors);
      setTeamMembers(nextTeamMembers);
      const { data: nextCompanyAccessRole, error: companyAccessError } = await supabase.rpc("current_company_access_role");
      if (companyAccessError) throw companyAccessError;
      setCompanyAccessRole(nextCompanyAccessRole || "member");
      setEventVendors(nextEventVendors);
      setEventTypes(nextEventTypes);
      setQuotations(nextQuotations);
    } catch (error) {
      setLoadError(error.message || "Could not load your Supabase data.");
    } finally {
      setLoading(false);
    }
  }, [models]);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return undefined;
    }
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setLoadError(error.message);
      setSession(data?.session ?? null);
      setAuthReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
      setSession(nextSession);
      setLoadError("");
      if (nextSession) loadWorkspace();
      else {
        setClients([]); setEvents([]); setTasks([]); setPayments([]); setExpenses([]); setInvestorTransactions([]); setInvestors([]); setInvestorEventAllocations([]); setVoidedInvestorEventAllocations([]); setInvestorEventSettlements([]); setInvestorWithdrawals([]); setVendors([]); setTeamMembers([]); setCompanyAccessRole("member"); setEventVendors([]); setEventTypes([]); setQuotations([]);
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [loadWorkspace]);

  const navigate = (page) => {
    setSelectedEventId(null);
    setActivePage(page);
    setMenuOpen(false);
    if (page !== "Overview") notify(`${page} workspace selected`);
  };

  const saveClient = async (clientData) => {
    try {
      const saved = clientData.id
        ? await models.clients.update(clientData.id, clientData)
        : await models.clients.create(clientData);
      setClients((current) => clientData.id
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [saved, ...current]);
      notify("Client saved");
      return saved;
    } catch (error) { notify(error.message || "Could not save client"); }
  };

  const syncEventStage = async (eventId, snapshots = {}) => {
    const currentEvent = events.find((item) => String(item.id) === String(eventId));
    if (!currentEvent) return null;
    const links = (snapshots.eventVendors || eventVendors).filter((item) => String(item.eventId) === String(eventId));
    const quoteRows = snapshots.quotations || quotations;
    const expenseRows = snapshots.expenses || expenses;
    let nextStatus;
    if (links.length) {
      const allVendorPaymentsComplete = links.every((link) => {
        const paid = expenseRows.filter((expense) => String(expense.eventVendorId) === String(link.id))
          .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
        return paid >= (Number(link.agreedCost) || 0);
      });
      nextStatus = allVendorPaymentsComplete ? "Completed" : "Inprogress";
    } else {
      nextStatus = quoteRows.some((quotation) => String(quotation.eventId) === String(eventId) && quotation.status === "Confirmed")
        ? "Confirmed"
        : "New";
    }
    if (currentEvent.status === nextStatus) return currentEvent;
    try {
      const saved = await models.events.update(currentEvent.id, { status: nextStatus });
      setEvents((rows) => rows.map((row) => String(row.id) === String(saved.id)
        ? { ...saved, client: clients.find((item) => String(item.id) === String(saved.clientId))?.name || row.client }
        : row));
      await refreshInvestorSettlements();
      return saved;
    } catch (error) {
      notify(error.message || "Could not update event stage");
      return null;
    }
  };

  const saveEvent = async (eventData, closeModal = false) => {
    try {
      const client = clients.find((item) => String(item.id) === String(eventData.clientId));
      const saved = await models.events.create({ ...eventData, status: "New", client: client?.name || client?.companyName });
      setEvents((current) => [...current, saved]);
      if (closeModal) setModalOpen(false);
      notify("Event saved to Supabase");
      return saved;
    } catch (error) { notify(error.message || "Could not save event"); }
  };

  const updateEvent = async (data) => {
    try {
      const paid = payments.filter((p) => String(p.eventId) === String(data.id)).reduce((sum, p) => sum + Number(p.amount || 0), 0);
      if (Number(data.budget) < paid) throw new Error("Event cost cannot be below the amount already paid.");
      const saved = await models.events.update(data.id, data);
      setEvents((rows) => rows.map((row) => row.id === saved.id ? { ...saved, client: clients.find((x) => String(x.id) === String(saved.clientId))?.name || row.client } : row));
      const [nextAllocations, nextSettlements] = await Promise.all([
        models.investorEventAllocations.list(),
        models.investorEventAllocations.listSettlements(),
      ]);
      setInvestorEventAllocations(nextAllocations);
      setInvestorEventSettlements(nextSettlements);
      notify("Event updated"); return saved;
    } catch (error) { notify(error.message || "Could not update event"); }
  };

  const addVendorToEvent = async (data) => {
    let newlyCreatedVendor = null;
    try {
      const event = events.find((item) => String(item.id) === String(data.eventId));
      const hasConfirmedQuotation = quotations.some((quotation) => String(quotation.eventId) === String(data.eventId) && quotation.status === "Confirmed");
      if (!event || (!["Confirmed", "Inprogress"].includes(event.status) && !hasConfirmedQuotation)) {
        throw new Error("A confirmed quotation is required before adding a vendor.");
      }
      const vendor = data.vendorData
        ? await models.vendors.create(data.vendorData)
        : vendors.find((item) => String(item.id) === String(data.vendorId));
      if (!vendor) throw new Error("Select a vendor first.");
      if (data.vendorData) {
        newlyCreatedVendor = vendor;
        setVendors((current) => [vendor, ...current]);
      }
      const saved = await models.eventVendors.create({
        eventId: data.eventId,
        ownerId: event.ownerId || event.owner_id,
        vendorId: vendor.id,
        service: data.service || vendor.service,
        agreedCost: data.agreedCost,
        status: data.status,
        notes: data.notes,
      });
      const nextEventVendors = [saved, ...eventVendors];
      setEventVendors(nextEventVendors);
      await syncEventStage(data.eventId, { eventVendors: nextEventVendors });
      notify("Vendor added to event");
      return saved;
    } catch (error) {
      notify(newlyCreatedVendor
        ? `Vendor saved to the directory, but could not be linked to this event: ${error.message}`
        : error.message || "Could not add vendor to event");
    }
  };

  const removeEventVendor = async (link) => {
    if (expenses.some((expense) => String(expense.eventVendorId) === String(link.id))) {
      notify("This vendor has payment records. Keep the assignment to preserve its event expense history.");
      return;
    }
    try {
      await models.eventVendors.remove(link.id);
      const nextEventVendors = eventVendors.filter((item) => String(item.id) !== String(link.id));
      setEventVendors(nextEventVendors);
      await syncEventStage(link.eventId, { eventVendors: nextEventVendors });
      notify("Vendor removed from event");
    } catch (error) { notify(error.message || "Could not remove vendor from event"); }
  };

  const saveTeamMember = async (data) => {
    try {
      const saved = data.id
        ? await models.teamMembers.update(data.id, data)
        : await models.teamMembers.create(data);
      setTeamMembers((current) => data.id
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved]);
      notify(data.id ? "Team member updated" : "Team member added");
      return saved;
    } catch (error) { notify(error.message || "Could not save team member"); }
  };

  const deleteTeamMember = async (member) => {
    try {
      await models.teamMembers.remove(member.id);
      setTeamMembers((current) => current.filter((item) => item.id !== member.id));
      notify("Team member deleted");
      return true;
    } catch (error) { notify(error.message || "Could not delete team member"); }
  };

  const saveVendor = async (data) => {
    try {
      const saved = data.id
        ? await models.vendors.update(data.id, data)
        : await models.vendors.create(data);
      setVendors((current) => data.id
        ? current.map((item) => String(item.id) === String(saved.id) ? saved : item)
        : [...current, saved]);
      notify(data.id ? "Vendor updated" : "Vendor added");
      return saved;
    } catch (error) { notify(error.message || "Could not save vendor"); }
  };

  const deleteVendor = async (vendor) => {
    if (eventVendors.some((link) => String(link.vendorId) === String(vendor.id))) {
      notify("Remove this vendor from its events before deleting it.");
      return;
    }
    try {
      await models.vendors.remove(vendor.id);
      setVendors((current) => current.filter((item) => String(item.id) !== String(vendor.id)));
      notify("Vendor deleted");
    } catch (error) { notify(error.message || "Could not delete vendor"); }
  };

  const deleteEvent = async (data) => {
    try {
      const related = payments.filter((p) => String(p.eventId) === String(data.id));
      for (const payment of related) await models.payments.remove(payment.id);
      await models.events.remove(data.id);
      setPayments((rows) => rows.filter((p) => String(p.eventId) !== String(data.id)));
      setEvents((rows) => rows.filter((e) => e.id !== data.id));
      notify("Event and related payments deleted");
    } catch (error) { notify(error.message || "Could not delete event"); }
  };

  const refreshInvestorSettlements = async () => {
    try {
      setInvestorEventSettlements(await models.investorEventAllocations.listSettlements());
    } catch (error) { notify(error.message || "Refresh to see updated investor settlements."); }
  };

  const updatePayment = async (data) => {
    try {
      const saved = await models.payments.update(data.id, data);
      setPayments((rows) => rows.map((row) => row.id === saved.id ? saved : row));
      await refreshInvestorSettlements();
      notify("Payment updated"); return saved;
    } catch (error) { notify(error.message || "Could not update payment"); }
  };

  const deletePayment = async (data) => {
    try {
      await models.payments.remove(data.id);
      setPayments((rows) => rows.filter((row) => row.id !== data.id));
      await refreshInvestorSettlements();
      notify("Payment deleted");
    } catch (error) { notify(error.message || "Could not delete payment"); }
  };

  const addPayment = async (paymentData) => {
    try {
      const saved = await models.payments.create(paymentData);
      setPayments((current) => [saved, ...current]);
      await refreshInvestorSettlements();
      notify("Payment recorded");
      return saved;
    } catch (error) { notify(error.message || "Could not record payment"); }
  };

  const saveExpense = async (data) => {
    try {
      const saved = data.id
        ? await models.expenses.update(data.id, data)
        : await models.expenses.create(data);
      const nextExpenses = data.id
        ? expenses.map((item) => item.id === saved.id ? saved : item)
        : [saved, ...expenses];
      setExpenses(nextExpenses);
      if (saved.eventVendorId) {
        // The database confirms the assignment atomically with the payment.
        setEventVendors((rows) => rows.map((link) =>
          String(link.id) === String(saved.eventVendorId) && String(link.eventId) === String(saved.eventId) && link.status === "Planning"
            ? { ...link, status: "Confirmed" }
            : link));
        await syncEventStage(saved.eventId, { expenses: nextExpenses });
      }
      notify(data.id ? "Expense updated" : "Expense recorded");
      return saved;
    } catch (error) { notify(error.message || "Could not save expense"); }
  };

  const deleteExpense = async (data) => {
    try {
      await models.expenses.remove(data.id);
      const nextExpenses = expenses.filter((item) => item.id !== data.id);
      setExpenses(nextExpenses);
      if (data.eventVendorId) await syncEventStage(data.eventId, { expenses: nextExpenses });
      notify("Expense deleted");
    } catch (error) { notify(error.message || "Could not delete expense"); }
  };

  const saveInvestor = async (data) => {
    try {
      const saved = data.id
        ? await models.investors.update(data.id, data)
        : await models.investors.create(data);
      setInvestors((current) => data.id
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [saved, ...current]);
      notify(data.id ? "Investor profile updated" : "Investor profile created");
      return saved;
    } catch (error) { notify(error.message || "Could not save investor profile"); }
  };

  const loadInvestorAudit = async (investorId) => {
    try {
      return await models.investors.listAudit(investorId);
    } catch (error) {
      notify(error.message || "Could not load investor history");
      return [];
    }
  };

  const saveInvestorTransaction = async (data) => {
    try {
      const saved = await models.investorTransactions.create(data);
      setInvestorTransactions((current) => [saved, ...current]);
      notify("Investor transaction recorded");
      return saved;
    } catch (error) { notify(error.message || "Could not record investor transaction"); }
  };

  const saveInvestorEventAllocation = async (data) => {
    try {
      const saved = await models.investorEventAllocations.save(data);
      setInvestorEventAllocations((current) => data.id
        ? current.map((item) => String(item.id) === String(saved.id) ? saved : item)
        : [saved, ...current]);
      notify(data.id ? "Event allocation updated" : "Investor allocated to event");
      return saved;
    } catch (error) { notify(error.message || "Could not save event allocation"); }
  };

  const voidInvestorEventAllocation = async (allocation, reason) => {
    try {
      const saved = await models.investorEventAllocations.voidAllocation(allocation.id, reason);
      setInvestorEventAllocations((current) => current.filter((item) => String(item.id) !== String(saved.id)));
      setVoidedInvestorEventAllocations((current) => [saved, ...current]);
      notify("Contribution deleted and principal released");
      return saved;
    } catch (error) { notify(error.message || "Could not delete contribution"); }
  };

  const saveInvestorWithdrawal = async (data) => {
    try {
      const saved = await models.investorEventAllocations.createWithdrawal(data);
      setInvestorWithdrawals((current) => [saved, ...current]);
      notify("Investor withdrawal recorded");
      return saved;
    } catch (error) { notify(error.message || "Could not record investor withdrawal"); }
  };

  const saveQuotation = async (quotationData) => {
    try {
      const previous = quotationData.id
        ? quotations.find((item) => String(item.id) === String(quotationData.id))
        : null;
      const saved = quotationData.id
        ? await models.quotations.update(quotationData.id, quotationData)
        : await models.quotations.create(quotationData);
      const nextQuotations = await models.quotations.list();
      setQuotations(nextQuotations);

      const affectedEventIds = [...new Set([previous?.eventId, saved.eventId].filter(Boolean))];
      try {
        const refreshedEvents = await Promise.all(affectedEventIds.map((id) => models.events.getById(id)));
        setEvents((current) => current.map((event) => {
          const refreshed = refreshedEvents.find((item) => String(item.id) === String(event.id));
          return refreshed
            ? { ...refreshed, client: clients.find((client) => String(client.id) === String(refreshed.clientId))?.name || event.client }
            : event;
        }));
      } catch {
        // The quotation save succeeded; the event total will refresh on the next data load.
      }

      for (const eventId of affectedEventIds) await syncEventStage(eventId, { quotations: nextQuotations });
      notify(quotationData.id ? "Quotation updated" : "Quotation created");
      return saved;
    } catch (error) { notify(error.message || "Could not save quotation"); }
  };

  const loadQuotationAudit = async (quotationId) => {
    try {
      return await models.quotations.listAudit(quotationId);
    } catch (error) {
      notify(error.message || "Could not load quotation history");
      return [];
    }
  };

  const toggleTask = async (taskId) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    try {
      const updated = await models.tasks.update(taskId, { completed: !task.completed });
      setTasks((current) => current.map((item) => item.id === taskId ? updated : item));
    } catch (error) { notify(error.message || "Could not update task"); }
  };

  const currentYear = new Date().getFullYear();
  const eventPayments = useMemo(() => payments.reduce((totals, payment) => {
    const eventId = String(payment.eventId);
    totals.set(eventId, (totals.get(eventId) || 0) + (Number(payment.amount) || 0));
    return totals;
  }, new Map()), [payments]);
  const currentYearEvents = events.filter((event) => String(event.date || "").slice(0, 4) === String(currentYear));
  const completedEventsCount = currentYearEvents.filter((event) => event.status === "Completed").length;
  const activeEventsCount = events.filter((event) => event.status !== "Completed").length;
  const pendingPayments = events.reduce((total, event) => total
    + Math.max((Number(event.budget) || 0) - (eventPayments.get(String(event.id)) || 0), 0), 0);
  const totalEventValue = events.reduce((sum, event) => sum + (Number(event.budget) || 0), 0);
  const receivedPayments = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const totalExpenses = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const netCashProfit = receivedPayments - totalExpenses;
  const investorInvestment = investorTransactions
    .filter((item) => item.transactionType === "Investment" || item.transactionType === "Top-up")
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const investorPrincipalAdjustments = investorTransactions
    .filter((item) => item.transactionType === "Principal Adjustment")
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const investorReturned = investorTransactions
    .filter((item) => item.transactionType === "Return")
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const investorPrincipalWithdrawn = investorWithdrawals
    .reduce((sum, item) => sum + (Number(item.principalComponent) || 0), 0);
  const investorInterestEarned = investorEventSettlements
    .reduce((sum, item) => sum + (Number(item.interestEarned) || 0), 0);
  const investorInterestWithdrawn = investorWithdrawals
    .reduce((sum, item) => sum + (Number(item.interestComponent) || 0), 0);
  const settlementsByAllocation = new Map(investorEventSettlements.map((item) => [String(item.allocationId), item]));
  const investorAgreedReturn = investorEventAllocations.reduce((sum, item) => (
    sum + allocationReturn(item, settlementsByAllocation.get(String(item.id)))
  ), 0);
  const investorReturnable = Math.max(
    investorInvestment + investorPrincipalAdjustments - investorReturned - investorPrincipalWithdrawn + investorAgreedReturn - investorInterestWithdrawn,
    0,
  );
  const currentYearEventIds = new Set(currentYearEvents.map((event) => String(event.id)));
  const receivedThisYear = payments
    .filter((payment) => currentYearEventIds.has(String(payment.eventId)))
    .reduce((total, payment) => total + (Number(payment.amount) || 0), 0);
  const eventForOverview = events.find((event) => String(event.id) === String(selectedEventId));
  const clientForOverview = eventForOverview
    ? clients.find((client) => String(client.id) === String(eventForOverview.clientId))
    : null;

  const openTasks = tasks.filter((task) => !task.completed).length;
  const upcomingCount = useMemo(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 30);
    return events.filter((event) => {
      const date = new Date(`${event.date}T12:00:00`);
      return date >= start && date <= end;
    }).length;
  }, [events]);

  if (!authReady) return <main className="auth-screen"><div className="auth-card">Connecting to Supabase.</div></main>;
  if (recoveryMode && session) return <PasswordRecoveryPage supabase={supabase} onComplete={() => setRecoveryMode(false)} />;
  if (!session) return <><AuthPage supabase={supabase} configured={supabaseConfigured} /><Toast message={toastMessage} /></>;
  if (loading) return <main className="auth-screen"><div className="auth-card" role="status">Loading your workspace.</div></main>;

  return (
    <div className="app-shell" onSubmitCapture={validateFormSubmission} onInputCapture={clearFieldValidation} onChangeCapture={clearFieldValidation}>
      <Sidebar activePage={activePage} isOpen={menuOpen} onNavigate={navigate} onCloseMenu={() => setMenuOpen(false)} user={session?.user} teamMembers={teamMembers} companyAccessRole={companyAccessRole} onCreateEvent={() => { setEditingEvent(null); setModalOpen(true); }} />
      <main className="main">
        <Topbar theme={theme} onThemeChange={setTheme} page={activePage} user={session?.user} teamMembers={teamMembers} onMenuToggle={() => setMenuOpen((open) => !open)} onNotify={() => notify("Notifications are up to date")} onSignOut={() => supabase.auth.signOut()} />
        <div className="content">
          {loadError && <div className="workspace-alert" role="alert">{loadError}</div>}
          {loading && <div className="workspace-loading" role="status">Loading your workspace.</div>}
          {eventForOverview ? (
            <EventOverviewPage
              event={eventForOverview}
              client={clientForOverview}
              payments={payments.filter((payment) => String(payment.eventId) === String(eventForOverview.id))}
              expenses={expenses.filter((expense) => String(expense.eventId) === String(eventForOverview.id))}
              quotations={quotations.filter((quotation) => String(quotation.eventId) === String(eventForOverview.id))}
              vendors={vendors}
              eventVendors={eventVendors.filter((link) => String(link.eventId) === String(eventForOverview.id))}
              onAddVendorToEvent={addVendorToEvent}
              investors={investors}
              investorTransactions={investorTransactions}
              investorEventAllocations={investorEventAllocations}
              investorEventSettlements={investorEventSettlements}
              investorWithdrawals={investorWithdrawals}
              onSaveInvestorEventAllocation={saveInvestorEventAllocation}
              onVoidInvestorEventAllocation={voidInvestorEventAllocation}
              voidedInvestorEventAllocations={voidedInvestorEventAllocations}
              onViewInvestors={() => navigate("Investors")}
              onAddPayment={addPayment}
              onUpdatePayment={updatePayment}
              onDeletePayment={deletePayment}
              onRecordVendorPayment={(data) => saveExpense(data)}
              onRemoveEventVendor={removeEventVendor}
              onBack={() => setSelectedEventId(null)}
              onEdit={() => { setEditingEvent(eventForOverview); setModalOpen(true); }}
            />
          ) : activePage === "Events" ? (
            <EventsPage
              events={events}
              clients={clients}
              payments={payments}
              currentYear={currentYear}
              onOpenEvent={setSelectedEventId}
              onEditEvent={(event) => { setEditingEvent(event); setModalOpen(true); }}
              onCreateEvent={() => { setEditingEvent(null); setModalOpen(true); }}
            />
          ) : activePage === "Team" ? (
            <TeamPage members={teamMembers} userId={session?.user?.id} companyAccessRole={companyAccessRole} onSave={saveTeamMember} onDelete={deleteTeamMember} />
          ) : activePage === "Company Expenses" ? (
            <CompanyExpensesPage />
          ) : activePage === "Vendors" ? (
            <VendorsPage
              vendors={vendors}
              events={events}
              eventVendors={eventVendors}
              expenses={expenses}
              onSave={saveVendor}
              onDelete={deleteVendor}
            />
          ) : activePage === "Investors" ? (
            <InvestorsPage
              investors={investors}
              events={events}
              investorTransactions={investorTransactions}
              investorEventAllocations={investorEventAllocations}
              investorEventSettlements={investorEventSettlements}
              investorWithdrawals={investorWithdrawals}
              onSaveInvestor={saveInvestor}
              onLoadAudit={loadInvestorAudit}
              onSaveInvestorTransaction={saveInvestorTransaction}
              onSaveInvestorEventAllocation={saveInvestorEventAllocation}
              onVoidInvestorEventAllocation={voidInvestorEventAllocation}
              voidedAllocations={voidedInvestorEventAllocations}
              onSaveInvestorWithdrawal={saveInvestorWithdrawal}
            />
          ) : activePage === "Budget & payments" ? (
            <FinanceRecordsPage
              events={events}
              investors={investors}
              expenses={expenses}
              investorTransactions={investorTransactions}
              investorEventSettlements={investorEventSettlements}
              investorWithdrawals={investorWithdrawals}
              onNavigate={navigate}
              onSaveExpense={saveExpense}
              onDeleteExpense={deleteExpense}
              onSaveInvestorTransaction={saveInvestorTransaction}
            />
          ) : activePage === "Clients" ? (
            <ClientsPage clients={clients} events={events} payments={payments} eventTypes={eventTypes} quotations={quotations} onSaveQuotation={saveQuotation} onLoadQuotationAudit={loadQuotationAudit} onSave={saveClient} onNotify={notify} onAddEvent={(data) => saveEvent(data)} onUpdateEvent={updateEvent} onDeleteEvent={deleteEvent} onAddPayment={addPayment} onUpdatePayment={updatePayment} onDeletePayment={deletePayment} />
          ) : activePage === "Quotations" ? (
            <QuotationsPage clients={clients} events={events} quotations={quotations} onSaveQuotation={saveQuotation} onLoadQuotationAudit={loadQuotationAudit} />
          ) : activePage === "Reports" || activePage === "Tasks & checklist" ? (
            <section className="welcome"><div><h1>{activePage}</h1></div></section>
          ) : <>
            <section className="welcome"><div><div className="eyebrow">{dateLabel}</div><h1>Event dashboard</h1><p>Your payments, event progress, and annual receipts at a glance.</p></div></section>
            <StatsGrid
              totalEvents={events.length}
              activeEventsCount={activeEventsCount}
              completedEventsCount={completedEventsCount}
              totalEventValue={totalEventValue}
              pendingPayments={pendingPayments}
              receivedPayments={receivedPayments}
              receivedThisYear={receivedThisYear}
              totalExpenses={totalExpenses}
              netCashProfit={netCashProfit}
              investorInvestment={investorInvestment}
              investorReturned={investorReturned}
              investorReturnable={investorReturnable}
              currentYear={currentYear}
            />
            <div className="dashboard-grid"><div className="main-column">
              <UpcomingEvents events={events} query={query} status={status} onQueryChange={setQuery} onStatusChange={setStatus} onOpenEvent={setSelectedEventId} onViewAll={() => navigate("Events")} />
              <PendingVendorPayments vendors={vendors} events={events} eventVendors={eventVendors} expenses={expenses} onOpenEvent={setSelectedEventId} onViewVendors={() => navigate("Vendors")} />
            </div><div className="side-column">
              <PriorityTasks tasks={tasks} onToggleTask={toggleTask} onSeeAll={() => navigate("Tasks & checklist")} />
              <BudgetSnapshot onNavigate={navigate} events={events} expenses={expenses} eventVendors={eventVendors} />
            </div></div>
            <footer className="footer-note">Made for the moments that matter � Khushi Event Creations</footer>
          </>}
        </div>
      </main>
      <CreateEventModal
        open={modalOpen}
        event={editingEvent}
        clients={clients}
        eventTypes={eventTypes}
        onClose={() => { setModalOpen(false); setEditingEvent(null); }}
        onSave={(data) => editingEvent ? updateEvent(data) : saveEvent(data, true)}
      />
      <Toast message={toastMessage} />
    </div>
  );
}

