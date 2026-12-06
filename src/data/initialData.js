export const initialEvents = [
  {
    id: "event-1",
    name: "Ananya & Rohan — Wedding Celebration",
    client: "Ananya Rao & Rohan Mehta",
    type: "Wedding",
    date: "2026-12-11",
    venue: "The Leela Palace, Bengaluru",
    budget: 2850000,
    status: "Confirmed",
  },
  {
    id: "event-2",
    name: "Vedo Annual Partners’ Evening",
    client: "Vedo Events",
    type: "Corporate",
    date: "2026-12-18",
    venue: "Taj West End, Bengaluru",
    budget: 1250000,
    status: "Planning",
  },
  {
    id: "event-3",
    name: "Sanjana’s 40th Birthday Soirée",
    client: "Sanjana Rao",
    type: "Social celebration",
    date: "2026-12-27",
    venue: "Private residence, Sarjapur",
    budget: 860000,
    status: "Pending",
  },
  {
    id: "event-4",
    name: "Nikhil & Tara — Engagement",
    client: "Nikhil Shetty & Tara Das",
    type: "Wedding",
    date: "2027-01-09",
    venue: "JW Marriott, Bengaluru",
    budget: 1450000,
    status: "Confirmed",
  },
  {
    id: "event-5",
    name: "Q4 Leadership Summit",
    client: "Northstar Technologies",
    type: "Corporate",
    date: "2027-01-23",
    venue: "ITC Gardenia, Bengaluru",
    budget: 3200000,
    status: "Planning",
  },
];

export const initialClients = [
  { id: "client-1", name: "Ananya Rao & Rohan Mehta", email: "ananya.rohan@example.com", phone: "+91 98765 43210", source: "Referral", status: "Active", notes: "Wedding celebration on 11 December." },
  { id: "client-2", name: "Vedo Events", email: "events@vedo.example", phone: "+91 98450 12345", source: "Partner", status: "Active", notes: "Corporate partner event." },
  { id: "client-3", name: "Sanjana Rao", email: "sanjana.rao@example.com", phone: "+91 99000 12345", source: "Instagram", status: "Active", notes: "40th birthday celebration." },
  { id: "client-4", name: "Nikhil Shetty & Tara Das", email: "nikhil.tara@example.com", phone: "+91 98800 56789", source: "Walk-in", status: "Active", notes: "Engagement event in January." },
  { id: "client-5", name: "Northstar Technologies", email: "admin@northstar.example", phone: "+91 80400 12345", source: "Website", status: "Active", notes: "Q4 leadership summit." },
];

export const initialTasks = [
  {
    id: "task-1",
    title: "Confirm floral palette with the couple",
    event: "Ananya & Rohan · Wedding",
    due: "Today",
    completed: false,
  },
  {
    id: "task-2",
    title: "Share revised stage layout with venue",
    event: "Vedo Partners’ Evening",
    due: "Today",
    completed: false,
  },
  {
    id: "task-3",
    title: "Approve tasting menu and guest count",
    event: "Ananya & Rohan · Wedding",
    due: "Tomorrow",
    completed: false,
  },
  {
    id: "task-4",
    title: "Send final proposal and advance link",
    event: "Sanjana’s 40th Birthday",
    due: "Dec 9",
    completed: true,
  },
];

export const vendors = [
  { id: "vendor-1", name: "Petal & Stem Studio", service: "Florals · 4 events together", mark: "✿" },
  { id: "vendor-2", name: "Golden Hour Productions", service: "Lighting & sound · 6 events", mark: "♫" },
  { id: "vendor-3", name: "The Grand Pavilion", service: "Venue · 3 events together", mark: "◈" },
];
