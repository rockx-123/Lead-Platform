const mongoose = require('mongoose');

// Fixed pipeline - order matters for UI (kanban columns) and for validating
// forward/backward moves if that rule is ever added later.
const STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];

const noteSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true, _id: true }
);

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 150,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
    },
    company: {
      type: String,
      trim: true,
      maxlength: 150,
    },
    source: {
      type: String,
      trim: true,
      default: 'public_form',
      maxlength: 50,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'new',
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    notes: [noteSchema],
  },
  { timestamps: true }
);

// Compound text index to support search/filter by name, email, company
leadSchema.index({ name: 'text', email: 'text', company: 'text' });

leadSchema.methods.toClientJSON = function toClientJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    company: this.company,
    source: this.source,
    message: this.message,
    status: this.status,
    assignedTo: this.assignedTo,
    notes: this.notes,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Lead', leadSchema);
module.exports.STATUSES = STATUSES;
