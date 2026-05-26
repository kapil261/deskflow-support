import React, { useState } from 'react';
import { formatAge, updateTicket } from '../api';

// Valid next transitions per status
const TRANSITIONS = {
  open: [{ to: 'in_progress', label: '→ In Progress', direction: 'forward' }],
  in_progress: [
    { to: 'open', label: '← Open', direction: 'back' },
    { to: 'resolved', label: '→ Resolved', direction: 'forward' },
  ],
  resolved: [
    { to: 'in_progress', label: '← In Progress', direction: 'back' },
    { to: 'closed', label: '→ Closed', direction: 'forward' },
  ],
  closed: [],
};

export default function TicketCard({ ticket, onTicketUpdated, isDragging }) {
  const [errorMsg, setErrorMsg] = useState(null);
  const [moving, setMoving] = useState(false);

  const transitions = TRANSITIONS[ticket.status] || [];

  async function handleMove(toStatus) {
    if (moving) return;
    setMoving(true);
    setErrorMsg(null);
    try {
      const updated = await updateTicket(ticket._id, { status: toStatus });
      onTicketUpdated(updated);
    } catch (err) {
      setErrorMsg(err.message || 'Transition failed');
      // Auto-clear error after 2 seconds
      setTimeout(() => setErrorMsg(null), 2000);
    } finally {
      setMoving(false);
    }
  }

  const cardClasses = [
    'ticket-card',
    `priority-${ticket.priority}`,
    ticket.slaBreached ? 'sla-breached' : '',
    isDragging ? 'dragging' : '',
    errorMsg ? 'error-flash' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cardClasses} aria-label={`Ticket: ${ticket.subject}`}>
      {/* Header */}
      <div className="ticket-card-header">
        <span className="ticket-subject">{ticket.subject}</span>
        {ticket.slaBreached && (
          <span className="ticket-sla-badge" aria-label="SLA Breached">
            ⚠ SLA
          </span>
        )}
      </div>

      {/* Meta row */}
      <div className="ticket-meta">
        <span className={`priority-badge ${ticket.priority}`}>
          {ticket.priority}
        </span>
        <span className="ticket-age" aria-label={`Age: ${formatAge(ticket.ageMinutes)}`}>
          🕐 {formatAge(ticket.ageMinutes)}
        </span>
        <span className="ticket-email" title={ticket.customerEmail}>
          {ticket.customerEmail}
        </span>
      </div>

      {/* Error toast */}
      {errorMsg && (
        <div className="ticket-error-toast" role="alert">
          ✕ {errorMsg}
        </div>
      )}

      {/* Move buttons */}
      {transitions.length > 0 && (
        <div className="ticket-actions">
          {transitions.map((t) => (
            <button
              key={t.to}
              id={`move-${ticket._id}-${t.to.replace('_', '-')}`}
              className={`move-btn ${t.direction === 'back' ? 'back' : ''}`}
              onClick={() => handleMove(t.to)}
              disabled={moving}
              aria-label={`Move ticket to ${t.to}`}
            >
              {moving ? '…' : t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
