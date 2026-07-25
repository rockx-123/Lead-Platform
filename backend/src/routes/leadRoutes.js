const express = require('express');
const { body, param } = require('express-validator');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const leadController = require('../controllers/leadController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { STATUSES } = require('../models/Lead');

const router = express.Router();

const publicFormLimiter = rateLimit({
  windowMs: (Number(process.env.PUBLIC_FORM_RATE_LIMIT_WINDOW_MIN) || 15) * 60 * 1000,
  max: Number(process.env.PUBLIC_FORM_RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { message: 'Too many submissions. Please try again later.' } },
});

// ---- Public route (no auth) ----
router.post(
  '/public/leads',
  publicFormLimiter,
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 }),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('phone').optional().trim().isLength({ max: 30 }),
    body('company').optional().trim().isLength({ max: 150 }),
    body('message').optional().trim().isLength({ max: 2000 }),
  ],
  leadController.createPublicLead
);

// ---- Authenticated routes ----
router.get('/leads', requireAuth, leadController.listLeads);

router.get(
  '/leads/:id',
  requireAuth,
  [param('id').isMongoId().withMessage('Invalid lead id')],
  leadController.getLead
);

router.patch(
  '/leads/:id',
  requireAuth,
  [
    param('id').isMongoId().withMessage('Invalid lead id'),
    body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
    body('assignedTo')
      .optional({ nullable: true })
      .custom((value) => value === null || mongoose.isValidObjectId(value))
      .withMessage('assignedTo must be a valid user id or null'),
  ],
  leadController.updateLead
);

router.post(
  '/leads/:id/notes',
  requireAuth,
  [
    param('id').isMongoId().withMessage('Invalid lead id'),
    body('text').trim().notEmpty().withMessage('Note text is required').isLength({ max: 2000 }),
  ],
  leadController.addNote
);

router.get(
  '/leads/:id/activity',
  requireAuth,
  [param('id').isMongoId().withMessage('Invalid lead id')],
  leadController.getActivity
);

router.delete(
  '/leads/:id',
  requireAuth,
  requireRole('admin'),
  [param('id').isMongoId().withMessage('Invalid lead id')],
  leadController.deleteLead
);

module.exports = router;
