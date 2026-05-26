import React from 'react';

export default function StatsStrip({ stats, loading }) {
  if (loading && !stats) {
    return <div className="stats-loading">Loading stats...</div>;
  }

  if (!stats) return null;

  const { byStatus, slaBreachedOpen } = stats;

  return (
    <div className="stats-strip" role="region" aria-label="Ticket statistics">
      <div className="stat-item">
        <span className="stat-label">Open</span>
        <span className="stat-value" style={{ color: 'var(--status-open)' }}>
          {byStatus.open}
        </span>
      </div>
      <div className="stat-item">
        <span className="stat-label">In Progress</span>
        <span className="stat-value" style={{ color: 'var(--status-in-progress)' }}>
          {byStatus.in_progress}
        </span>
      </div>
      <div className="stat-item">
        <span className="stat-label">Resolved</span>
        <span className="stat-value" style={{ color: 'var(--status-resolved)' }}>
          {byStatus.resolved}
        </span>
      </div>
      <div className="stat-item">
        <span className="stat-label">Closed</span>
        <span className="stat-value" style={{ color: 'var(--status-closed)' }}>
          {byStatus.closed}
        </span>
      </div>
      <div className="stat-item sla">
        <span className="stat-label">🔴 SLA Breached</span>
        <span className="stat-value">{slaBreachedOpen}</span>
      </div>
    </div>
  );
}
