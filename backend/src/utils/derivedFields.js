/**
 * SLA targets in minutes for each priority level
 */
const SLA_TARGETS = {
  urgent: 60,
  high: 240,
  medium: 1440,
  low: 4320,
};

/**
 * Computes derived fields (ageMinutes, slaBreached) for a ticket.
 * Works with both Mongoose documents and plain objects.
 *
 * @param {Object} ticket - Mongoose ticket document or plain object
 * @returns {Object} - Plain object with ageMinutes and slaBreached appended
 */
function computeDerivedFields(ticket) {
  const plain =
    typeof ticket.toObject === 'function' ? ticket.toObject() : { ...ticket };

  const now = new Date();
  const createdAt = new Date(plain.createdAt);
  const resolvedAt = plain.resolvedAt ? new Date(plain.resolvedAt) : null;

  const isResolvedOrClosed =
    plain.status === 'resolved' || plain.status === 'closed';

  // ageMinutes: time from creation to resolution (if resolved/closed) or now
  const endTime = isResolvedOrClosed && resolvedAt ? resolvedAt : now;
  const ageMinutes = Math.floor((endTime - createdAt) / (1000 * 60));

  // SLA target for this priority
  const slaTarget = SLA_TARGETS[plain.priority];

  // slaBreached logic:
  // - Unresolved: true if ageMinutes > slaTarget
  // - Resolved/Closed: true if (resolvedAt - createdAt) in minutes > slaTarget
  let slaBreached = false;
  if (!isResolvedOrClosed) {
    slaBreached = ageMinutes > slaTarget;
  } else {
    const resolutionMinutes = resolvedAt
      ? Math.floor((resolvedAt - createdAt) / (1000 * 60))
      : ageMinutes;
    slaBreached = resolutionMinutes > slaTarget;
  }

  return {
    ...plain,
    _id: plain._id,
    ageMinutes,
    slaBreached,
  };
}

module.exports = { computeDerivedFields, SLA_TARGETS };
