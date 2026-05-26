import React, { useState } from 'react';
import { createTicket } from '../api';

const INITIAL_FORM = {
  subject: '',
  description: '',
  customerEmail: '',
  priority: '',
};

export default function CreateTicketModal({ onClose, onTicketCreated }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function validate() {
    const errors = {};
    if (!form.subject.trim()) errors.subject = 'Subject is required';
    if (!form.description.trim()) errors.description = 'Description is required';
    if (!form.customerEmail.trim()) {
      errors.customerEmail = 'Customer email is required';
    } else if (
      !/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(
        form.customerEmail
      )
    ) {
      errors.customerEmail = 'Please enter a valid email address';
    }
    if (!form.priority) errors.priority = 'Priority is required';
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError(null);

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const ticket = await createTicket(form);
      onTicketCreated(ticket);
    } catch (err) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors);
      } else {
        setApiError(err.message || 'Failed to create ticket');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleOverlayClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={handleOverlayClick}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title" id="modal-title">
            🎫 New Support Ticket
          </h2>
          <button
            id="modal-close-btn"
            className="modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {apiError && (
            <div className="api-error" role="alert">
              ⚠ {apiError}
            </div>
          )}

          {/* Subject */}
          <div className="form-group">
            <label className="form-label" htmlFor="subject">
              Subject *
            </label>
            <input
              id="subject"
              name="subject"
              type="text"
              className={`form-input ${fieldErrors.subject ? 'error' : ''}`}
              value={form.subject}
              onChange={handleChange}
              placeholder="Brief description of the issue"
              autoFocus
            />
            {fieldErrors.subject && (
              <div className="form-error" role="alert">
                ✕ {fieldErrors.subject}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label" htmlFor="description">
              Description *
            </label>
            <textarea
              id="description"
              name="description"
              className={`form-textarea ${fieldErrors.description ? 'error' : ''}`}
              value={form.description}
              onChange={handleChange}
              placeholder="Detailed description of the problem..."
              rows={3}
            />
            {fieldErrors.description && (
              <div className="form-error" role="alert">
                ✕ {fieldErrors.description}
              </div>
            )}
          </div>

          {/* Customer Email */}
          <div className="form-group">
            <label className="form-label" htmlFor="customerEmail">
              Customer Email *
            </label>
            <input
              id="customerEmail"
              name="customerEmail"
              type="email"
              className={`form-input ${fieldErrors.customerEmail ? 'error' : ''}`}
              value={form.customerEmail}
              onChange={handleChange}
              placeholder="customer@example.com"
            />
            {fieldErrors.customerEmail && (
              <div className="form-error" role="alert">
                ✕ {fieldErrors.customerEmail}
              </div>
            )}
          </div>

          {/* Priority */}
          <div className="form-group">
            <label className="form-label" htmlFor="priority">
              Priority *
            </label>
            <select
              id="priority"
              name="priority"
              className={`form-select ${fieldErrors.priority ? 'error' : ''}`}
              value={form.priority}
              onChange={handleChange}
            >
              <option value="">Select priority...</option>
              <option value="low">🔵 Low — SLA: 72h</option>
              <option value="medium">🟡 Medium — SLA: 24h</option>
              <option value="high">🟠 High — SLA: 4h</option>
              <option value="urgent">🔴 Urgent — SLA: 1h</option>
            </select>
            {fieldErrors.priority && (
              <div className="form-error" role="alert">
                ✕ {fieldErrors.priority}
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              id="cancel-ticket-btn"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
              id="submit-ticket-btn"
            >
              {submitting ? '⏳ Creating…' : '✓ Create Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
