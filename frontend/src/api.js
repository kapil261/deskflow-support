const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Fetch all tickets with optional filters
 */
export async function fetchTickets({ status, priority, breached } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  if (breached) params.set('breached', 'true');

  const res = await fetch(`${API_URL}/tickets?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch tickets');
  const json = await res.json();
  return json.data;
}

/**
 * Fetch stats
 */
export async function fetchStats() {
  const res = await fetch(`${API_URL}/tickets/stats`);
  if (!res.ok) throw new Error('Failed to fetch stats');
  const json = await res.json();
  return json.data;
}

/**
 * Create a new ticket
 */
export async function createTicket(payload) {
  const res = await fetch(`${API_URL}/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    const err = new Error(json.message || 'Failed to create ticket');
    err.fieldErrors = json.errors || {};
    throw err;
  }
  return json.data;
}

/**
 * Update ticket (status transition etc.)
 */
export async function updateTicket(id, payload) {
  const res = await fetch(`${API_URL}/tickets/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    const err = new Error(json.message || 'Failed to update ticket');
    err.status = res.status;
    throw err;
  }
  return json.data;
}

/**
 * Delete a ticket
 */
export async function deleteTicket(id) {
  const res = await fetch(`${API_URL}/tickets/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete ticket');
  return true;
}

/**
 * Format ageMinutes as "Xh Ym"
 */
export function formatAge(minutes) {
  if (minutes < 1) return '< 1m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
