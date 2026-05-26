import React, { useState, useEffect, useCallback, useRef } from 'react';
import { DragDropContext } from '@hello-pangea/dnd';
import StatsStrip from './components/StatsStrip';
import FilterBar from './components/FilterBar';
import Column from './components/Column';
import CreateTicketModal from './components/CreateTicketModal';
import { fetchTickets, fetchStats, updateTicket } from './api';

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

// Valid transitions map (mirrored from backend)
const VALID_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['open', 'resolved'],
  resolved: ['in_progress', 'closed'],
  closed: [],
};

function groupByStatus(tickets) {
  const groups = { open: [], in_progress: [], resolved: [], closed: [] };
  for (const t of tickets) {
    if (groups[t.status]) groups[t.status].push(t);
  }
  return groups;
}

export default function App() {
  // Board data
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [boardError, setBoardError] = useState(null);

  // Stats
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Filters
  const [priority, setPriority] = useState('');
  const [slaOnly, setSlaOnly] = useState(false);

  // Modal
  const [showModal, setShowModal] = useState(false);

  // Dragging state for snap-back
  const [draggingTicketId, setDraggingTicketId] = useState(null);
  const [cardErrors, setCardErrors] = useState({}); // ticketId -> errorMsg

  // Stats auto-refresh interval ref
  const statsIntervalRef = useRef(null);

  // ─── Fetch tickets ─────────────────────────────────────────────────────────
  const loadTickets = useCallback(async () => {
    try {
      setBoardError(null);
      const data = await fetchTickets({
        priority: priority || undefined,
        breached: slaOnly || undefined,
      });
      setTickets(data);
    } catch (err) {
      setBoardError(err.message || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [priority, slaOnly]);

  useEffect(() => {
    setLoading(true);
    loadTickets();
  }, [loadTickets]);

  // ─── Fetch stats + auto-refresh ────────────────────────────────────────────
  const loadStats = useCallback(async () => {
    try {
      const data = await fetchStats();
      setStats(data);
    } catch {
      // Silently ignore stats errors
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    statsIntervalRef.current = setInterval(loadStats, 30000);
    return () => clearInterval(statsIntervalRef.current);
  }, [loadStats]);

  // ─── Update a single ticket in state ──────────────────────────────────────
  function handleTicketUpdated(updated) {
    setTickets((prev) =>
      prev.map((t) => (t._id === updated._id ? updated : t))
    );
    // Refresh stats optimistically
    loadStats();
  }

  // ─── New ticket created ────────────────────────────────────────────────────
  function handleTicketCreated(ticket) {
    setTickets((prev) => [ticket, ...prev]);
    setShowModal(false);
    loadStats();
  }

  // ─── Drag and Drop ─────────────────────────────────────────────────────────
  function onDragStart(start) {
    setDraggingTicketId(start.draggableId);
  }

  async function onDragEnd(result) {
    setDraggingTicketId(null);
    const { draggableId, source, destination } = result;

    // Dropped outside a column
    if (!destination) return;

    const fromStatus = source.droppableId;
    const toStatus = destination.droppableId;

    // Dropped in the same column
    if (fromStatus === toStatus) return;

    // Check if transition is valid client-side first
    const validNextStates = VALID_TRANSITIONS[fromStatus] || [];
    if (!validNextStates.includes(toStatus)) {
      // Show error on the card
      showCardError(draggableId, `Invalid: ${fromStatus} → ${toStatus}`);
      return;
    }

    // Optimistically move the card
    const ticketToMove = tickets.find((t) => t._id === draggableId);
    if (!ticketToMove) return;

    // Optimistic update
    setTickets((prev) =>
      prev.map((t) =>
        t._id === draggableId ? { ...t, status: toStatus } : t
      )
    );

    try {
      const updated = await updateTicket(draggableId, { status: toStatus });
      // Replace with server response (includes fresh derived fields)
      setTickets((prev) =>
        prev.map((t) => (t._id === draggableId ? updated : t))
      );
      loadStats();
    } catch (err) {
      // Snap back
      setTickets((prev) =>
        prev.map((t) =>
          t._id === draggableId ? { ...t, status: fromStatus } : t
        )
      );
      showCardError(draggableId, err.message || 'Transition failed');
    }
  }

  function showCardError(ticketId, msg) {
    setCardErrors((prev) => ({ ...prev, [ticketId]: msg }));
    setTimeout(() => {
      setCardErrors((prev) => {
        const next = { ...prev };
        delete next[ticketId];
        return next;
      });
    }, 2000);
  }

  // ─── Group tickets by status ────────────────────────────────────────────────
  const groups = groupByStatus(tickets);

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="app-header">
        <div className="app-logo">
          <div className="logo-icon">🎯</div>
          <h1 className="app-title">DeskFlow</h1>
          <span className="app-subtitle">Support Triage</span>
        </div>
        <div className="header-spacer" />
        <button
          id="new-ticket-btn"
          className="new-ticket-btn"
          onClick={() => setShowModal(true)}
          aria-label="Create new ticket"
        >
          ＋ New Ticket
        </button>
      </header>

      {/* ── Stats Strip ── */}
      <StatsStrip stats={stats} loading={statsLoading} />

      {/* ── Filter Bar ── */}
      <FilterBar
        priority={priority}
        onPriorityChange={setPriority}
        slaOnly={slaOnly}
        onSlaToggle={setSlaOnly}
      />

      {/* ── Board ── */}
      <main className="board-container" aria-label="Ticket board">
        {loading ? (
          <div className="loading-spinner">
            <div className="spinner" aria-label="Loading tickets" />
          </div>
        ) : boardError ? (
          <div className="error-state" role="alert">
            <div className="error-state-icon">⚠️</div>
            <div className="error-state-title">Failed to load tickets</div>
            <div className="error-state-msg">{boardError}</div>
            <button className="btn-primary" onClick={loadTickets} style={{ marginTop: 12 }}>
              Retry
            </button>
          </div>
        ) : (
          <DragDropContext onDragStart={onDragStart} onDragEnd={onDragEnd}>
            <div className="board">
              {STATUSES.map((status) => (
                <Column
                  key={status}
                  status={status}
                  tickets={groups[status]}
                  onTicketUpdated={handleTicketUpdated}
                  isDraggingOver={false}
                />
              ))}
            </div>
          </DragDropContext>
        )}
      </main>

      {/* ── Create Ticket Modal ── */}
      {showModal && (
        <CreateTicketModal
          onClose={() => setShowModal(false)}
          onTicketCreated={handleTicketCreated}
        />
      )}
    </div>
  );
}
