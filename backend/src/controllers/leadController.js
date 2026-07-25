const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logActivity = require('../utils/logActivity');
const { STATUSES } = require('../models/Lead');

function assertValid(req) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, 'Validation failed', errors.array().map((e) => e.msg));
  }
}

/**
 * A member may only act on leads assigned to them; an admin may act on
 * any lead. This is the single function both read and write paths call,
 * so the permission rule can never drift between endpoints.
 */
function canAccessLead(user, lead) {
  if (user.role === 'admin') return true;
  return lead.assignedTo && lead.assignedTo.toString() === user._id.toString();
}

// POST /api/public/leads - anonymous, rate-limited capture form
const createPublicLead = asyncHandler(async (req, res) => {
  assertValid(req);
  const { name, email, phone, company, message, source } = req.body;

  const lead = await Lead.create({
    name,
    email,
    phone,
    company,
    message,
    source: source || 'public_form',
    status: 'new',
  });

  await logActivity({ leadId: lead._id, actorId: null, action: 'lead_created', meta: { via: 'public_form' } });

  res.status(201).json({
    success: true,
    data: { message: 'Thanks! Our team will be in touch shortly.', leadId: lead._id },
  });
});

// GET /api/leads?page=&limit=&status=&assignedTo=&search=&sort=
const listLeads = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};

  // Server-side enforced scoping: members never receive leads outside
  // their assignment, regardless of what query params are sent.
  if (req.user.role === 'member') {
    filter.assignedTo = req.user._id;
  } else if (req.query.assignedTo) {
    if (req.query.assignedTo === 'unassigned') {
      filter.assignedTo = null;
    } else if (mongoose.isValidObjectId(req.query.assignedTo)) {
      filter.assignedTo = req.query.assignedTo;
    }
  }

  if (req.query.status) {
    const statuses = String(req.query.status).split(',').filter((s) => STATUSES.includes(s));
    if (statuses.length) filter.status = { $in: statuses };
  }

  if (req.query.search) {
    filter.$text = { $search: req.query.search };
  }

  const sortParam = req.query.sort || '-createdAt';
  const sort = {};
  sortParam.split(',').forEach((field) => {
    if (field.startsWith('-')) sort[field.slice(1)] = -1;
    else sort[field] = 1;
  });

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate('assignedTo', 'name email role')
      .populate('notes.author', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Lead.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasNextPage: skip + leads.length < total,
        hasPrevPage: page > 1,
      },
    },
  });
});

// GET /api/leads/:id
const getLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id)
    .populate('assignedTo', 'name email role')
    .populate('notes.author', 'name email');

  if (!lead) throw new ApiError(404, 'Lead not found');
  if (!canAccessLead(req.user, lead)) {
    throw new ApiError(403, 'You do not have access to this lead');
  }

  res.status(200).json({ success: true, data: { lead } });
});

// PATCH /api/leads/:id - status change and/or reassignment
const updateLead = asyncHandler(async (req, res) => {
  assertValid(req);
  const lead = await Lead.findById(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');
  if (!canAccessLead(req.user, lead)) {
    throw new ApiError(403, 'You do not have access to this lead');
  }

  const { status, assignedTo } = req.body;
  const activityEntries = [];

  // Only admins may reassign leads - a member reassigning would let them
  // hand off (or steal) work outside their own scope.
  if (assignedTo !== undefined) {
    if (req.user.role !== 'admin') {
      throw new ApiError(403, 'Only admins can reassign leads');
    }
    const prev = lead.assignedTo ? lead.assignedTo.toString() : null;
    const next = assignedTo || null;
    if (prev !== next) {
      lead.assignedTo = next;
      activityEntries.push({
        action: next ? 'assigned' : 'unassigned',
        meta: { from: prev, to: next },
      });
    }
  }

  if (status !== undefined && status !== lead.status) {
    const prevStatus = lead.status;
    lead.status = status;
    activityEntries.push({ action: 'status_changed', meta: { from: prevStatus, to: status } });
  }

  await lead.save();

  await Promise.all(
    activityEntries.map((entry) =>
      logActivity({ leadId: lead._id, actorId: req.user._id, action: entry.action, meta: entry.meta })
    )
  );

  const populated = await lead.populate([
    { path: 'assignedTo', select: 'name email role' },
    { path: 'notes.author', select: 'name email' },
  ]);

  res.status(200).json({ success: true, data: { lead: populated } });
});

// POST /api/leads/:id/notes
const addNote = asyncHandler(async (req, res) => {
  assertValid(req);
  const lead = await Lead.findById(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');
  if (!canAccessLead(req.user, lead)) {
    throw new ApiError(403, 'You do not have access to this lead');
  }

  lead.notes.push({ text: req.body.text, author: req.user._id });
  await lead.save();

  await logActivity({
    leadId: lead._id,
    actorId: req.user._id,
    action: 'note_added',
    meta: { preview: req.body.text.slice(0, 80) },
  });

  const populated = await lead.populate([
    { path: 'assignedTo', select: 'name email role' },
    { path: 'notes.author', select: 'name email' },
  ]);

  res.status(201).json({ success: true, data: { lead: populated } });
});

// GET /api/leads/:id/activity
const getActivity = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');
  if (!canAccessLead(req.user, lead)) {
    throw new ApiError(403, 'You do not have access to this lead');
  }

  const activity = await ActivityLog.find({ lead: lead._id })
    .populate('actor', 'name email role')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, data: { activity } });
});

// DELETE /api/leads/:id - admin only
const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findByIdAndDelete(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');
  await ActivityLog.deleteMany({ lead: lead._id });
  res.status(200).json({ success: true, data: { message: 'Lead deleted' } });
});

module.exports = {
  createPublicLead,
  listLeads,
  getLead,
  updateLead,
  addNote,
  getActivity,
  deleteLead,
};
