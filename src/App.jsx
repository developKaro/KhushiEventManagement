import { useCallback, useMemo, useState } from "react";
import BudgetSnapshot from "./components/BudgetSnapshot.jsx";
import CreateEventModal from "./components/CreateEventModal.jsx";
import ClientsPage from "./components/ClientsPage.jsx";
import PriorityTasks from "./components/PriorityTasks.jsx";
import Sidebar from "./components/Sidebar.jsx";
import StatsGrid from "./components/StatsGrid.jsx";
import Toast from "./components/Toast.jsx";
import Topbar from "./components/Topbar.jsx";
import UpcomingEvents from "./components/UpcomingEvents.jsx";
import VendorList from "./components/VendorList.jsx";
import { initialClients, initialEvents, initialTasks } from "./data/initialData.js";
import { usePersistentState } from "./hooks/usePersistentState.js";

const today = new Date();
const dateLabel = new Intl.DateTimeFormat("en-IN", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
}).format(today);

const newId = (prefix) => window.crypto?.randomUUID?.() ?? `${prefix}-${Date.now()}`;

export default function App() {
  const [events, setEvents] = usePersistentState("kec_events", initialEvents);
  const [tasks, setTasks] = usePersistentState("kec_tasks", initialTasks);
  const [clients, setClients] = usePersistentState("kec_clients", initialClients);
  const [payments, setPayments] = usePersistentState("kec_payments", []);
  const [activePage, setActivePage] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All events");
  const [toastMessage, setToastMessage] = useState("");

  const openTasks = tasks.filter((task) => !task.completed).length;
  const upcomingCount = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 30);
    return events.filter((event) => {
      const date = new Date(`${event.date}T12:00:00`);
      return date >= start && date <= end;
    }).length;
  }, [events]);

  const notify = useCallback((message) => {
    setToastMessage(message);
    window.clearTimeout(window.kecToastTimer);
    window.kecToastTimer = window.setTimeout(() => setToastMessage(""), 2600);
  }, []);

  const navigate = (page) => {
    setActivePage(page);
    setMenuOpen(false);
    if (page !== "Overview") notify(`${page} workspace selected`);
  };

  const addEvent = (eventData) => {
    setEvents((current) => [...current, {
      ...eventData,
      id: newId("event"),
    }]);
    setModalOpen(false);
    notify("Event added to your workspace");
  };

  const addClientEvent = (eventData) => {
    setEvents((current) => [...current, {
      ...eventData,
      id: newId("event"),
      budget: Number(eventData.budget) || 0,
    }]);
    notify("Event added to the client");
  };

  const addPayment = (paymentData) => {
    setPayments((current) => [...current, {
      ...paymentData,
      id: newId("payment"),
      amount: Number(paymentData.amount) || 0,
      createdAt: new Date().toISOString(),
    }]);
    notify("Payment recorded");
  };

  const toggleTask = (taskId) => {
    setTasks((current) => current.map((task) => (
      task.id === taskId ? { ...task, completed: !task.completed } : task
    )));
  };

  const saveClient = (clientData) => {
    setClients((current) => {
      const id = clientData.id ?? newId("client");
      const exists = current.some((client) => client.id === id);
      return exists ? current.map((client) => client.id === id ? { ...clientData, id } : client) : [...current, { ...clientData, id }];
    });
  };

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        isOpen={menuOpen}
        onNavigate={navigate}
        onCloseMenu={() => setMenuOpen(false)}
        onCreateEvent={() => setModalOpen(true)}
      />
      <main className="main">
        <Topbar
          page={activePage}
          onMenuToggle={() => setMenuOpen((open) => !open)}
          onNotify={() => notify("You’re all caught up on notifications")}
        />
        <div className="content">
          {activePage === "Clients" ? (
            <ClientsPage
              clients={clients}
              events={events}
              payments={payments}
              onSave={saveClient}
              onNotify={notify}
              onAddEvent={addClientEvent}
              onAddPayment={addPayment}
            />
          ) : <>
            <section className="welcome">
              <div>
                <div className="eyebrow">{dateLabel}</div>
                <h1>Your events, beautifully in hand.</h1>
                <p>Here’s what’s happening across your Khushi Events projects.</p>
              </div>
              <button className="primary" onClick={() => setModalOpen(true)}><span className="plus">＋</span>Create new event</button>
            </section>

            <StatsGrid eventCount={events.length} openTaskCount={openTasks} upcomingCount={upcomingCount} />

            <div className="dashboard-grid">
              <div className="main-column">
                <UpcomingEvents
                  events={events}
                  query={query}
                  status={status}
                  onQueryChange={setQuery}
                  onStatusChange={setStatus}
                  onViewAll={() => notify(`${events.length} events in your workspace`)}
                />
                <VendorList onNavigate={navigate} />
              </div>
              <div className="side-column">
                <PriorityTasks
                  tasks={tasks}
                  onToggleTask={toggleTask}
                  onSeeAll={() => navigate("Tasks & checklist")}
                />
                <BudgetSnapshot
                  onNavigate={navigate}
                  onAction={(action) => notify(`${action} — workspace is ready`)}
                />
              </div>
            </div>
            <footer className="footer-note">Made for the moments that matter · Khushi Event Creations</footer>
          </>}
        </div>
      </main>

      <CreateEventModal open={modalOpen} onClose={() => setModalOpen(false)} onSave={addEvent} />
      <Toast message={toastMessage} />
    </div>
  );
}
