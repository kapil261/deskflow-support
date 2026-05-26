import React from 'react';
import { Droppable, Draggable } from '@hello-pangea/dnd';
import TicketCard from './TicketCard';

const COLUMN_META = {
  open: { label: 'Open', colorVar: '--status-open', emoji: '📬' },
  in_progress: { label: 'In Progress', colorVar: '--status-in-progress', emoji: '⚡' },
  resolved: { label: 'Resolved', colorVar: '--status-resolved', emoji: '✅' },
  closed: { label: 'Closed', colorVar: '--status-closed', emoji: '🔒' },
};

export default function Column({ status, tickets, onTicketUpdated, isDraggingOver }) {
  const meta = COLUMN_META[status];

  return (
    <div className={`column column-${status} ${isDraggingOver ? 'drag-over' : ''}`}>
      <div className="column-header">
        <div className="column-title-wrap">
          <span className="column-dot" />
          <span className="column-title">
            {meta.emoji} {meta.label}
          </span>
        </div>
        <span className="column-count">{tickets.length}</span>
      </div>

      <Droppable droppableId={status}>
        {(provided, snapshot) => (
          <div
            className="column-body"
            ref={provided.innerRef}
            {...provided.droppableProps}
          >
            {tickets.length === 0 && !snapshot.isDraggingOver && (
              <div className="column-empty">
                <div className="column-empty-icon">{meta.emoji}</div>
                <div>No tickets here</div>
              </div>
            )}

            {tickets.map((ticket, index) => (
              <Draggable
                key={ticket._id}
                draggableId={ticket._id}
                index={index}
              >
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                  >
                    <TicketCard
                      ticket={ticket}
                      onTicketUpdated={onTicketUpdated}
                      isDragging={snapshot.isDragging}
                    />
                  </div>
                )}
              </Draggable>
            ))}

            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}
