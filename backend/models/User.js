const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  googleSub: { type: String, select: false, unique: true, sparse: true },
  googleLinked: { type: Boolean, default: false },
  hasPassword: { type: Boolean, default: true },
  sessionVersion: { type: Number, default: 0 },
  phone: String,
  notificationPreferences: {
    emailInvites: Boolean,
    recurringReminders: Boolean,
    budgetAlerts: Boolean,
    settlementUpdates: Boolean,
  },
  password: {
    type: String,
    required() {
      return !this.googleLinked
    },
    minlength: 6,
    select: false,
  },
  avatar: {
    type: String,
    default: '',
  },
  avatarColor: {
    type: String,
    default: '#5045d8',
  },
  defaultCurrency: {
    type: String,
    default: 'INR',
  },
  timezone: {
    type: String,
    default: 'Asia/Kolkata',
  },
  upiId: {
    type: String,
    default: '',
  },
  resetPasswordToken: {
    type: String,
    select: false,
  },
  resetPasswordExpires: {
    type: Date,
    select: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) {
    return
  }

  this.password = await bcrypt.hash(this.password, 12)
})

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  if (!this.password || typeof candidatePassword !== 'string') return false
  return bcrypt.compare(candidatePassword, this.password)
}

userSchema.set('toJSON', {
  transform: (document, returnedUser) => {
    delete returnedUser.password
    delete returnedUser.__v
    delete returnedUser.googleSub
    delete returnedUser.resetPasswordToken
    delete returnedUser.resetPasswordExpires
    delete returnedUser.sessionVersion
    if (!returnedUser.avatarColor) returnedUser.avatarColor = '#5045d8'
    if (!returnedUser.defaultCurrency) returnedUser.defaultCurrency = 'INR'
  },
})

module.exports = mongoose.model('User', userSchema)
