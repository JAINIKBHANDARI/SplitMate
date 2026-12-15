const mongoose = require('mongoose')

const settlementSchema = new mongoose.Schema({
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true,
  },
  from: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  to: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0.01,
  },
  method: String,
  note: String,
  transactionRef: String,
  requestKey: { type: String, unique: true, sparse: true, select: false },
  settledAt: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'completed', 'rejected'],
    default: 'pending',
  },
})

settlementSchema.index({ group: 1, settledAt: -1 })
module.exports = mongoose.model('Settlement', settlementSchema)
