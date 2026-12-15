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
import PasswordRecoveryPage from "./components/PasswordRecoveryPage.jsx";
import PriorityTasks from "./components/PriorityTasks.jsx";
import Sidebar from "./components/Sidebar.jsx";
import StatsGrid from "./components/StatsGrid.jsx";
import Toast from "./components/Toast.jsx";
import Topbar from "./components/Topbar.jsx";
import UpcomingEvents from "./components/UpcomingEvents.jsx";
import VendorList from "./components/VendorList.jsx";
import { vendors as initialVendors } from "./data/initialData.js";
import { createModels } from "./models/index.js";
import { supabase, supabaseConfigured } from "./lib/supabase.js";

const dateLabel = new Intl.DateTimeFormat("en-IN", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
}).format(new Date());

const money = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2,
}).format(Number(amount) || 0);

const readLegacy = (key) => {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

const asDate = (value) => {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const today = new Date();
  if (value.toLowerCase() === "today") return today.toISOString().slice(0, 10);
  if (value.toLowerCase() === "tomorrow") {
    today.setDate(today.getDate() + 1);
    return today.toISOString().slice(0, 10);
  }
  const parsed = new Date(`${value} ${today.getFullYear()}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
};

async function migrateBrowserData(models) {
  const [clients, events, tasks, payments, vendors] = await Promise.all([
    models.clients.list(), models.events.list(), models.tasks.list(), models.payments.list(), models.vendors.list(),
  ]);
  const empty = !clients.length && !events.length && !tasks.length && !payments.length && !vendors.length;
  if (!empty) return;

  const oldClients = readLegacy("kec_clients") ?? [];
  const oldEvents = readLegacy("kec_events") ?? [];
  const oldTasks = readLegacy("kec_tasks") ?? [];
  const oldPayments = readLegacy("kec_payments") ?? [];
  if (![oldClients, oldEvents, oldTasks, oldPayments].some((items) => Array.isArray(items) && items.length)) return;

  const clientIds = new Map();
  for (const oldClient of oldClients) {
    const saved = await models.clients.create(oldClient);
    clientIds.set(String(oldClient.id), saved.id);
    clientIds.set((oldClient.name || oldClient.companyName || "").trim().toLowerCase(), saved.id);
  }
  const eventIds = new Map();
  for (const oldEvent of oldEvents) {
    const clientId = clientIds.get(String(oldEvent.clientId || ""))
      || clientIds.get((oldEvent.client || "").trim().toLowerCase());
    if (!clientId) continue;
    const saved = await models.events.create({ ...oldEvent, clientId });
    eventIds.set(String(oldEvent.id), saved.id);
  }
  for (const oldTask of oldTasks) {
    const matchingEvent = oldEvents.find((event) => (oldTask.event || "").toLowerCase().includes((event.name || "").slice(0, 12).toLowerCase()));
    await models.tasks.create({
      ...oldTask,
      eventId: matchingEvent ? eventIds.get(String(matchingEvent.id)) : null,
      eventLabel: oldTask.event,
      dueDate: asDate(oldTask.dueDate || oldTask.due),
    });
  }
  for (const oldPayment of oldPayments) {
    const eventId = eventIds.get(String(oldPayment.eventId));
    if (!eventId) continue;
    await models.payments.create({ ...oldPayment, eventId });
  }
  for (const oldVendor of initialVendors) await models.vendors.create(oldVendor);
}

export default function App() {
  const models = useMemo(() => supabase ? createModels(supabase) : null, []);
  const [session, setSession] = useState(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [clients, setClients] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [investorTransactions, setInvestorTransactions] = useState([]);
  const [investors, setInvestors] = useState([]);
  const [investorEventAllocations, setInvestorEventAllocations] = useState([]);
  const [investorEventSettlements, setInvestorEventSettlements] = useState([]);
  const [investorWithdrawals, setInvestorWithdrawals] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [eventTypes, setEventTypes] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [activePage, setActivePage] = useState("Overview");
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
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
      await migrateBrowserData(models);
      const defaultEventTypes = ["Wedding", "Corporate", "Social celebration", "Private event"];
      const existingEventTypes = await models.eventTypes.list({ activeOnly: false });
      const knownEventTypeNames = new Set(existingEventTypes.map((item) => item.name.trim().toLowerCase()));
      for (const name of defaultEventTypes) {
        if (!knownEventTypeNames.has(name.toLowerCase())) await models.eventTypes.create({ name });
      }
      const [nextClients, rawEvents, nextTasks, nextPayments, nextVendors, nextEventTypes, nextQuotations, nextExpenses, nextInvestorTransactions, nextInvestors, nextInvestorEventAllocations, nextInvestorEventSettlements, nextInvestorWithdrawals] = await Promise.all([
        models.clients.list(), models.events.list(), models.tasks.list(), models.payments.list(), models.vendors.list(), models.eventTypes.list(), models.quotations.list(), models.expenses.list(), models.investorTransactions.list(), models.investors.list(), models.investorEventAllocations.list(), models.investorEventAllocations.listSettlements(), models.investorEventAllocations.listWithdrawals(),
      ]);
      const nextEvents = rawEvents.map((event) => ({
        ...event,
        client: nextClients.find((client) => String(client.id) === String(event.clientId))?.name || "Client",
      }));
      setClients(nextClients);
      setEvents(nextEvents);
      setTasks(nextTasks);
      setPayments(nextPayments);
      setExpenses(nextExpenses);
      setInvestorTransactions(nextInvestorTransactions);
      setInvestors(nextInvestors);
      setInvestorEventAllocations(nextInvestorEventAllocations);
      setInvestorEventSettlements(nextInvestorEventSettlements);
      setInvestorWithdrawals(nextInvestorWithdrawals);
      setVendors(nextVendors);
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
        setClients([]); setEvents([]); setTasks([]); setPayments([]); setExpenses([]); setInvestorTransactions([]); setInvestors([]); setInvestorEventAllocations([]); setInvestorEventSettlements([]); setInvestorWithdrawals([]); setVendors([]); setEventTypes([]); setQuotations([]);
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

  const saveEvent = async (eventData, closeModal = false) => {
    try {
      const client = clients.find((item) => String(item.id) === String(eventData.clientId));
      const saved = await models.events.create({ ...eventData, client: client?.name || client?.companyName });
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

  const updatePayment = async (data) => {
    try {
      const saved = await models.payments.update(data.id, data);
      setPayments((rows) => rows.map((row) => row.id === saved.id ? saved : row));
      notify("Payment updated"); return saved;
    } catch (error) { notify(error.message || "Could not update payment"); }
  };

  const deletePayment = async (data) => {
    try {
      await models.payments.remove(data.id);
      setPayments((rows) => rows.filter((row) => row.id !== data.id));
      notify("Payment deleted");
    } catch (error) { notify(error.message || "Could not delete payment"); }
  };

  const addPayment = async (paymentData) => {
    try {
      const saved = await models.payments.create(paymentData);
      setPayments((current) => [saved, ...current]);
      notify("Payment recorded");
      return saved;
    } catch (error) { notify(error.message || "Could not record payment"); }
  };

  const saveExpense = async (data) => {
    try {
      const saved = data.id
        ? await models.expenses.update(data.id, data)
        : await models.expenses.create(data);
      setExpenses((current) => data.id
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [saved, ...current]);
      notify(data.id ? "Expense updated" : "Expense recorded");
      return saved;
    } catch (error) { notify(error.message || "Could not save expense"); }
  };

  const deleteExpense = async (data) => {
    try {
      await models.expenses.remove(data.id);
      setExpenses((current) => current.filter((item) => item.id !== data.id));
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
      setQuotations((current) => quotationData.id
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [saved, ...current]);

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
  const investorReturnable = Math.max(
    investorInvestment + investorPrincipalAdjustments - investorReturned - investorPrincipalWithdrawn + investorInterestEarned - investorInterestWithdrawn,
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

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} isOpen={menuOpen} onNavigate={navigate} onCloseMenu={() => setMenuOpen(false)} onCreateEvent={() => setModalOpen(true)} />
      <main className="main">
        <Topbar page={activePage} onMenuToggle={() => setMenuOpen((open) => !open)} onNotify={() => notify("You're all caught up on notifications")} onSignOut={() => supabase.auth.signOut()} />
        <div className="content">
          {loadError && <div className="workspace-alert" role="alert">{loadError}</div>}
          {loading && <div className="workspace-loading" role="status">Loading your workspace.</div>}
          {eventForOverview ? (
            <EventOverviewPage
              event={eventForOverview}
              client={clientForOverview}
              payments={payments.filter((payment) => String(payment.eventId) === String(eventForOverview.id))}
              quotations={quotations.filter((quotation) => String(quotation.eventId) === String(eventForOverview.id))}
              onBack={() => setSelectedEventId(null)}
            />
          ) : activePage === "Events" ? (
            <EventsPage
              events={events}
              clients={clients}
              payments={payments}
              currentYear={currentYear}
              onOpenEvent={setSelectedEventId}
              onCreateEvent={() => setModalOpen(true)}
            />
          ) : activePage === "Vendors" ? (
            <section className="client-details-page vendor-directory-page">
              <section className="welcome clients-welcome"><div><div className="eyebrow">Partner workspace</div><h1>Vendors</h1><p>Review the event service providers in your workspace.</p></div></section>
              <VendorList vendors={vendors} showAll />
            </section>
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
          ) : <>
            <section className="welcome"><div><div className="eyebrow">{dateLabel}</div><h1>Event dashboard</h1><p>Your payments, event progress, and annual receipts at a glance.</p></div>
              <button className="primary" onClick={() => setModalOpen(true)}><span className="plus">+</span>Create new event</button></section>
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
              <UpcomingEvents events={events} query={query} status={status} onQueryChange={setQuery} onStatusChange={setStatus} onViewAll={() => navigate("Events")} />
              <VendorList vendors={vendors} onNavigate={navigate} />
            </div><div className="side-column">
              <PriorityTasks tasks={tasks} onToggleTask={toggleTask} onSeeAll={() => navigate("Tasks & checklist")} />
              <BudgetSnapshot onNavigate={navigate} onAction={(action) => notify(`${action} - workspace is ready`)} />
            </div></div>
            <footer className="footer-note">Made for the moments that matter � Khushi Event Creations</footer>
          </>}
        </div>
      </main>
      <CreateEventModal open={modalOpen} clients={clients} eventTypes={eventTypes} onClose={() => setModalOpen(false)} onSave={(data) => saveEvent(data, true)} />
      <Toast message={toastMessage} />
    </div>
  );
}

