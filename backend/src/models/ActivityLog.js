const mongoose = require('mongoose');

// One row per meaningful change to a lead. Kept append-only and separate
// from the Lead document itself so the trail can never be edited or lost
// when a lead is updated, and so it scales independently (can be capped /
// archived later without touching lead data).
const ACTIONS = [
  'lead_created',
  'status_changed',
  'assigned',
  'unassigned',
  'note_added',
  'lead_updated',
];

const activityLogSchema = new mongoose.Schema(
  {
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      required: true,
      index: true,
    },
    actor: {
      // null for actions triggered by the public capture form (no auth)
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    action: {
      type: String,
      enum: ACTIONS,
      required: true,
    },
    meta: {
      // freeform details, e.g. { from: 'new', to: 'contacted' }
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('ActivityLog', activityLogSchema);
module.exports.ACTIONS = ACTIONS;
