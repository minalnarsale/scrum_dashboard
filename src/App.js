import { useState, useEffect, useCallback } from 'react';
import './App.css';

const COLUMNS = ['New', 'In-Progress', 'Testing', 'QA', 'PROD'];


// --- API helpers ---
async function apiFetch(path, opts = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
}

// --- Create Ticket Modal ---
function CreateTicketModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ title: '', priority: 'Medium', assignee: '' });
  const [error, setError] = useState('');

  function set(key, val) {
    setForm(f => ({ ...f, [key]: val }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) { setError('Title is required'); return; }
    await onCreate(form);
    onClose();
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Create New Ticket</h2>
        <form onSubmit={handleSubmit} className="ticket-form">
          <label className="field-label">
            Title *
            <input
              autoFocus
              className="field-input"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              placeholder="Short description of the task"
            />
            {error && <span className="field-error">{error}</span>}
          </label>
          <label className="field-label">
            Priority
            <select className="field-input" value={form.priority} onChange={e => set('priority', e.target.value)}>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </label>
          <label className="field-label">
            Assignee
            <input
              className="field-input"
              value={form.assignee}
              onChange={e => set('assignee', e.target.value)}
              placeholder="Team member name"
            />
          </label>
          <div className="form-actions">
            <button type="button" className="btn btn-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Ticket</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- Ticket Tile ---
function TicketTile({ ticket, colIndex, onMove, onDelete, onDragStart, onDragEnd, isDragging }) {
  const canBack = colIndex > 0;
  const canFwd  = colIndex < COLUMNS.length - 1;

  return (
    <div
      className={`tile prio-border-${ticket.priority.toLowerCase()}${isDragging ? ' tile--dragging' : ''}`}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <div className="tile-header">
        <span className="tile-id">{ticket.id}</span>
        <span className={`prio-badge prio-${ticket.priority.toLowerCase()}`}>{ticket.priority}</span>
      </div>

      <p className="tile-title">{ticket.title}</p>

      <div className="tile-footer">
        <span className="tile-assignee">{ticket.assignee || '—'}</span>
        <div className="tile-btns">
          {canBack && (
            <button
              className="icon-btn icon-btn--move"
              title={`Move to ${COLUMNS[colIndex - 1]}`}
              onClick={() => onMove(ticket.id, COLUMNS[colIndex - 1])}
            >
              ←
            </button>
          )}
          {canFwd && (
            <button
              className="icon-btn icon-btn--move"
              title={`Move to ${COLUMNS[colIndex + 1]}`}
              onClick={() => onMove(ticket.id, COLUMNS[colIndex + 1])}
            >
              →
            </button>
          )}
          <button
            className="icon-btn icon-btn--delete"
            title="Delete ticket"
            onClick={() => onDelete(ticket.id)}
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Board Column ---
function BoardColumn({ name, colIndex, tickets, onMove, onDelete, dragging, onDragStart, onDragEnd, onDrop }) {
  const isTarget = dragging && dragging.status !== name;
  const colKey = name.toLowerCase().replace(/-/g, '');

  return (
    <div
      className={`column${isTarget ? ' column--target' : ''}`}
      onDragOver={e => e.preventDefault()}
      onDrop={onDrop}
    >
      <div className={`col-header col-header--${colKey}`}>
        <span className="col-name">{name}</span>
        <span className="col-count">{tickets.length}</span>
      </div>
      <div className="col-body">
        {tickets.map(t => (
          <TicketTile
            key={t.id}
            ticket={t}
            colIndex={colIndex}
            onMove={onMove}
            onDelete={onDelete}
            isDragging={dragging?.id === t.id}
            onDragStart={() => onDragStart(t)}
            onDragEnd={onDragEnd}
          />
        ))}
        {tickets.length === 0 && (
          <div className="col-empty">Drop tickets here</div>
        )}
      </div>
    </div>
  );
}

// --- App ---
function App() {
  const [tickets, setTickets]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [apiError, setApiError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [dragging, setDragging] = useState(null); // full ticket object while dragging

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/tickets');
      setTickets(data);
      setApiError(null);
    } catch {
      setApiError('Cannot reach the backend. Start the server: cd server && npm run dev');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  async function createTicket(form) {
    const ticket = await apiFetch('/tickets', { method: 'POST', body: JSON.stringify(form) });
    setTickets(prev => [...prev, ticket]);
  }

  async function moveTicket(id, newStatus) {
    const updated = await apiFetch(`/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    });
    setTickets(prev => prev.map(t => t.id === id ? updated : t));
  }

  async function deleteTicket(id) {
    await apiFetch(`/tickets/${id}`, { method: 'DELETE' });
    setTickets(prev => prev.filter(t => t.id !== id));
  }

  function handleDrop(colName) {
    if (dragging && dragging.status !== colName) {
      moveTicket(dragging.id, colName);
    }
    setDragging(null);
  }

  const grouped = COLUMNS.reduce((acc, col) => {
    acc[col] = tickets.filter(t => t.status === col);
    return acc;
  }, {});

  const totalTickets = tickets.length;

  return (
    <div className="app">
      <div className="bg-scene" />
      <header className="app-header">
        <div className="header-center">
          <h1 className="header-title">Ticket Dashboard</h1>
          <span className="header-sub">{totalTickets} ticket{totalTickets !== 1 ? 's' : ''}</span>
        </div>
        <button className="btn btn-primary btn-header" onClick={() => setShowForm(true)}>
          + New Ticket
        </button>
      </header>

      {loading && <p className="board-msg">Loading tickets...</p>}

      {apiError && (
        <div className="board-msg board-msg--error">
          <strong>Backend not connected</strong>
          <code>{apiError}</code>
        </div>
      )}

      {!loading && !apiError && (
        <div className="board">
          {COLUMNS.map((col, idx) => (
            <BoardColumn
              key={col}
              name={col}
              colIndex={idx}
              tickets={grouped[col]}
              onMove={moveTicket}
              onDelete={deleteTicket}
              dragging={dragging}
              onDragStart={t => setDragging(t)}
              onDragEnd={() => setDragging(null)}
              onDrop={() => handleDrop(col)}
            />
          ))}
        </div>
      )}

      {showForm && (
        <CreateTicketModal
          onClose={() => setShowForm(false)}
          onCreate={createTicket}
        />
      )}
    </div>
  );
}

export default App;
