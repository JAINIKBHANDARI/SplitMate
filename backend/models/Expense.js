const mongoose = require('mongoose')

const expenseSchema = new mongoose.Schema({
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0.01,
  },
  category: {
    type: String,
    default: 'Other',
    trim: true,
  },
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
  splitType: {
    type: String,
    enum: ['equal', 'exact', 'percentage', 'shares'],
    required: true,
  },
  note: String,
  requestKey: { type: String, unique: true, sparse: true, select: false },
  receipt: { type: Buffer, select: false },
  receiptType: String,
  splits: [
    {
      input: Number,
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      amountOwed: {
        type: Number,
        required: true,
        min: 0,
      },
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

expenseSchema.index({ group: 1, date: -1, _id: -1 })
module.exports = mongoose.model('Expense', expenseSchema)
