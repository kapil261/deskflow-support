import React from 'react';

const PRIORITIES = ['All', 'Low', 'Medium', 'High', 'Urgent'];

export default function FilterBar({ priority, onPriorityChange, slaOnly, onSlaToggle }) {
  return (
    <div className="filter-bar" role="search" aria-label="Filter tickets">
      <span className="filter-label">Priority</span>
      <div className="filter-btn-group" role="group" aria-label="Priority filter">
        {PRIORITIES.map((p) => {
          const value = p === 'All' ? '' : p.toLowerCase();
          const isActive = priority === value;
          return (
            <button
              key={p}
              id={`filter-priority-${p.toLowerCase()}`}
              className={`filter-btn ${isActive ? `active priority-${value || 'all'}` : ''}`}
              onClick={() => onPriorityChange(isActive ? '' : value)}
              aria-pressed={isActive}
            >
              {p}
            </button>
          );
        })}
      </div>

      <div className="filter-divider" aria-hidden="true" />

      <label className={`sla-toggle ${slaOnly ? 'active' : ''}`} htmlFor="sla-toggle-input">
        <span className="toggle-switch">
          <input
            id="sla-toggle-input"
            type="checkbox"
            checked={slaOnly}
            onChange={(e) => onSlaToggle(e.target.checked)}
            aria-label="Show SLA breached tickets only"
          />
          <span className="toggle-track" />
        </span>
        ⚠ Show SLA Breached Only
      </label>
    </div>
  );
}
