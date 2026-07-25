const ActivityLog = require('../models/ActivityLog');

async function logActivity({ leadId, actorId = null, action, meta = {} }) {
  return ActivityLog.create({
    lead: leadId,
    actor: actorId,
    action,
    meta,
  });
}

module.exports = logActivity;
