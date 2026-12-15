const mongoose = require('mongoose')

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  currency: {
    type: String,
    default: 'INR',
  },
  archived: {
    type: Boolean,
    default: false,
  },
  inviteCode: {
    type: String,
    default: () => require('node:crypto').randomBytes(18).toString('hex'),
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  members: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      role: {
        type: String,
        default: 'member',
      },
      status: {
        type: String,
        default: 'active',
      },
      joinedAt: {
        type: Date,
        default: Date.now,
      },
    },
  ],
  budgets: [{ month: String, category: String, amountMinor: Number }],
  recurring: [
    {
      title: String,
      category: String,
      amountMinor: Number,
      paidBy: mongoose.Schema.Types.ObjectId,
      splitType: { type: String, enum: ['equal', 'exact', 'percentage', 'shares'] },
      splits: [{ user: mongoose.Schema.Types.ObjectId, amountOwed: Number, input: Number }],
      frequency: String,
      interval: Number,
      nextOccurrenceDate: Date,
      reminderDaysBefore: Number,
      status: String,
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

groupSchema.index({ 'members.user': 1 })
module.exports = mongoose.model('Group', groupSchema)
