const express = require('express');
const router = express.Router();
const Ticket = require('../models/Ticket');
const { computeDerivedFields } = require('../utils/derivedFields');

// ─── Status Transition Rules ──────────────────────────────────────────────────
const VALID_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['open', 'resolved'],
  resolved: ['in_progress', 'closed'],
  closed: [],
};

function isValidTransition(from, to) {
  return VALID_TRANSITIONS[from] && VALID_TRANSITIONS[from].includes(to);
}

// ─── POST /tickets ─────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { subject, description, customerEmail, priority } = req.body;

    // Collect field-level errors
    const errors = {};
    if (!subject || !subject.trim()) errors.subject = 'Subject is required';
    if (!description || !description.trim())
      errors.description = 'Description is required';
    if (!customerEmail || !customerEmail.trim())
      errors.customerEmail = 'Customer email is required';
    else if (
      !/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(
        customerEmail
      )
    )
      errors.customerEmail = 'Please provide a valid email address';

    const validPriorities = ['low', 'medium', 'high', 'urgent'];
    if (!priority) errors.priority = 'Priority is required';
    else if (!validPriorities.includes(priority))
      errors.priority = 'Priority must be one of: low, medium, high, urgent';

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, errors });
    }

    const ticket = await Ticket.create({
      subject: subject.trim(),
      description: description.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      priority,
    });

    return res.status(201).json({
      success: true,
      data: computeDerivedFields(ticket),
    });
  } catch (err) {
    // Handle Mongoose validation errors
    if (err.name === 'ValidationError') {
      const errors = {};
      Object.keys(err.errors).forEach((key) => {
        errors[key] = err.errors[key].message;
      });
      return res.status(400).json({ success: false, errors });
    }
    console.error('POST /tickets error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── GET /tickets/stats ────────────────────────────────────────────────────────
// Must come BEFORE GET /tickets/:id to avoid conflict
router.get('/stats', async (req, res) => {
  try {
    const allTickets = await Ticket.find({});
    const withDerived = allTickets.map(computeDerivedFields);

    const byStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
    const byPriority = { low: 0, medium: 0, high: 0, urgent: 0 };
    let slaBreachedOpen = 0;

    for (const t of withDerived) {
      if (byStatus[t.status] !== undefined) byStatus[t.status]++;
      if (byPriority[t.priority] !== undefined) byPriority[t.priority]++;
      if (t.slaBreached && t.status !== 'resolved' && t.status !== 'closed') {
        slaBreachedOpen++;
      }
    }

    return res.json({
      success: true,
      data: { byStatus, byPriority, slaBreachedOpen },
    });
  } catch (err) {
    console.error('GET /tickets/stats error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── GET /tickets ──────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { status, priority, breached } = req.query;

    // Build MongoDB filter
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    let tickets = await Ticket.find(filter).sort({ createdAt: -1 });
    let withDerived = tickets.map(computeDerivedFields);

    // Post-filter for SLA breached (computed field, can't filter in DB)
    if (breached === 'true') {
      withDerived = withDerived.filter((t) => t.slaBreached === true);
    }

    return res.json({ success: true, data: withDerived });
  } catch (err) {
    console.error('GET /tickets error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── PATCH /tickets/:id ────────────────────────────────────────────────────────
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, ...otherFields } = req.body;

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res
        .status(404)
        .json({ success: false, message: 'Ticket not found' });
    }

    // Apply status transition if provided
    if (status !== undefined) {
      if (status === ticket.status) {
        // No-op: same status
      } else if (!isValidTransition(ticket.status, status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid transition: ${ticket.status} → ${status}`,
        });
      } else {
        // Handle resolvedAt logic
        if (status === 'resolved') {
          ticket.resolvedAt = new Date();
        } else if (ticket.status === 'resolved') {
          // Moving back from resolved
          ticket.resolvedAt = null;
        }
        ticket.status = status;
      }
    }

    // Apply any other allowed field updates
    const allowedFields = ['subject', 'description', 'customerEmail', 'priority'];
    for (const field of allowedFields) {
      if (otherFields[field] !== undefined) {
        ticket[field] = otherFields[field];
      }
    }

    await ticket.save();

    return res.json({
      success: true,
      data: computeDerivedFields(ticket),
    });
  } catch (err) {
    if (err.name === 'CastError') {
      return res
        .status(404)
        .json({ success: false, message: 'Ticket not found' });
    }
    console.error('PATCH /tickets/:id error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── DELETE /tickets/:id ───────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const ticket = await Ticket.findByIdAndDelete(id);

    if (!ticket) {
      return res
        .status(404)
        .json({ success: false, message: 'Ticket not found' });
    }

    return res.json({ success: true, message: 'Ticket deleted successfully' });
  } catch (err) {
    if (err.name === 'CastError') {
      return res
        .status(404)
        .json({ success: false, message: 'Ticket not found' });
    }
    console.error('DELETE /tickets/:id error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
