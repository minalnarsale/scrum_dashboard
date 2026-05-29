const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// In-memory store
let tickets = [
  {
    id: "WB-001",
    title: "Setup CI/CD pipeline",
    priority: "High",
    assignee: "Alex",
    status: "PROD",
  },
  {
    id: "WB-002",
    title: "User authentication & JWT",
    priority: "High",
    assignee: "Sam",
    status: "PROD",
  },
  {
    id: "WB-003",
    title: "Dashboard analytics widget",
    priority: "High",
    assignee: "Taylor",
    status: "QA",
  },
  {
    id: "WB-004",
    title: "Profile settings page",
    priority: "Medium",
    assignee: "Jordan",
    status: "QA",
  },
  {
    id: "WB-005",
    title: "Email notification service",
    priority: "Medium",
    assignee: "Alex",
    status: "Testing",
  },
  {
    id: "WB-006",
    title: "API rate limiting",
    priority: "Medium",
    assignee: "Taylor",
    status: "Testing",
  },
  {
    id: "WB-007",
    title: "Search functionality",
    priority: "High",
    assignee: "Sam",
    status: "In-Progress",
  },
  {
    id: "WB-008",
    title: "Dark mode toggle",
    priority: "Low",
    assignee: "Jordan",
    status: "In-Progress",
  },
  {
    id: "WB-009",
    title: "Export to CSV feature",
    priority: "Low",
    assignee: "Alex",
    status: "New",
  },
  {
    id: "WB-010",
    title: "Audit log viewer",
    priority: "Medium",
    assignee: "Sam",
    status: "New",
  },
  {
    id: "WB-011",
    title: "Role-based access control",
    priority: "High",
    assignee: "Taylor",
    status: "New",
  },
];

let counter = 12;

function nextId() {
  return `WB-${String(counter++).padStart(3, "0")}`;
}

// GET all tickets
app.get("/api/tickets", (req, res) => {
  res.json(tickets);
});

// GET single ticket
app.get("/api/tickets/:id", (req, res) => {
  const ticket = tickets.find((t) => t.id === req.params.id);
  if (!ticket) return res.status(404).json({ error: "Ticket not found" });
  res.json(ticket);
});

// POST create ticket
app.post("/api/tickets", (req, res) => {
  const { title, priority, assignee } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: "Title is required" });
  }
  const ticket = {
    id: nextId(),
    title: title.trim(),
    priority: priority || "Medium",
    assignee: assignee ? assignee.trim() : "Unassigned",
    status: "New",
    createdAt: new Date().toISOString(),
  };
  tickets.push(ticket);
  res.status(201).json(ticket);
});

// PATCH update ticket (move column, edit fields)
app.patch("/api/tickets/:id", (req, res) => {
  const idx = tickets.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Ticket not found" });
  tickets[idx] = { ...tickets[idx], ...req.body, id: tickets[idx].id };
  res.json(tickets[idx]);
});

// DELETE ticket
app.delete("/api/tickets/:id", (req, res) => {
  const before = tickets.length;
  tickets = tickets.filter((t) => t.id !== req.params.id);
  if (tickets.length === before)
    return res.status(404).json({ error: "Ticket not found" });
  res.status(204).end();
});

const PORT = 3001;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`),
);
