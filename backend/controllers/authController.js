const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const User = require('../models/User')

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  return jwt.sign({ id: user._id, v: user.sessionVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '7d' })
}

const publicUser = (user) => {
  const returnedUser = user.toJSON()
  if (!returnedUser.avatarColor) returnedUser.avatarColor = '#5045d8'
  if (!returnedUser.defaultCurrency) returnedUser.defaultCurrency = 'INR'
  return returnedUser
}

const session = (user) => ({ user: publicUser(user), token: createToken(user) })

const register = async (request, response) => {
  try {
    const { name, email, password, avatar, defaultCurrency, timezone } = request.body
    const normalizedName = typeof name === 'string' ? name.trim() : ''
    const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : ''

    if (
      !normalizedName ||
      !normalizedEmail ||
      typeof password !== 'string' ||
      !emailPattern.test(normalizedEmail)
    ) {
      return response.status(400).json({ message: 'Name, valid email, and password are required' })
    }

    if (password.length < 6) {
      return response.status(400).json({ message: 'Password must be at least 6 characters' })
    }

    const existingUser = await User.findOne({ email: normalizedEmail })

    if (existingUser) {
      return response.status(409).json({ message: 'Email is already registered' })
    }

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
      avatar: avatar || '',
      defaultCurrency: defaultCurrency || 'INR',
      timezone: timezone || 'Asia/Kolkata',
    })
    const token = createToken(user)

    return response.status(201).json({ user: publicUser(user), token })
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: 'Email is already registered' })
    }

    console.error(`Registration failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to register user' })
  }
}

const login = async (request, response) => {
  try {
    const { email, password } = request.body
    const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : ''
    const user = normalizedEmail ? await User.findOne({ email: normalizedEmail }).select('+password') : null

    if (!user || typeof password !== 'string' || !password || !(await user.comparePassword(password))) {
      return response.status(401).json({ message: 'Invalid email or password' })
    }

    const token = createToken(user)
    return response.status(200).json({ user: publicUser(user), token })
  } catch (error) {
    console.error(`Login failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to log in' })
  }
}

const getMe = (request, response) => {
  return response.status(200).json({ user: publicUser(request.user) })
}

const updateMe = async (request, response) => {
  try {
    const { name, avatar, avatarColor, defaultCurrency, currency, timezone, upiId } = request.body
    const updates = {}
    if (typeof name === 'string' && name.trim()) updates.name = name.trim()
    if (avatar !== undefined) updates.avatar = avatar
    if (avatarColor !== undefined) updates.avatarColor = avatarColor
    if (currency !== undefined || defaultCurrency !== undefined)
      updates.defaultCurrency = currency || defaultCurrency
    if (timezone !== undefined) updates.timezone = timezone
    if (upiId !== undefined) updates.upiId = upiId

    if (typeof request.body.phone === 'string') updates.phone = request.body.phone.trim()
    if (request.body.notificationPreferences) {
      updates.notificationPreferences = Object.fromEntries(
        ['emailInvites', 'recurringReminders', 'budgetAlerts', 'settlementUpdates'].map((key) => [
          key,
          request.body.notificationPreferences[key] !== false,
        ]),
      )
    }

    const user = await User.findByIdAndUpdate(request.user._id, updates, { returnDocument: 'after' })
    return response.status(200).json({ user: publicUser(user) })
  } catch (error) {
    console.error(`Updating profile failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to update profile' })
  }
}

const changePassword = async (request, response) => {
  try {
    const { currentPassword, newPassword } = request.body
    if (!currentPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return response
        .status(400)
        .json({ message: 'Current password and valid new password (at least 6 characters) are required' })
    }

    const user = await User.findById(request.user._id).select('+password')
    if (!user || !(await user.comparePassword(currentPassword))) {
      return response.status(400).json({ message: 'Current password is incorrect' })
    }

    user.sessionVersion += 1
    user.resetPasswordToken = undefined
    user.resetPasswordExpires = undefined
    user.password = newPassword
    await user.save()

    return response.status(200).json({ ...session(user), message: 'Password updated successfully' })
  } catch (error) {
    console.error(`Change password failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to update password' })
  }
}

const digest = (token) => crypto.createHash('sha256').update(token).digest('hex')
const forgotPassword = async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (!emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' })
  const { SMTP_URL, MAIL_FROM, FRONTEND_URL } = process.env
  if (!SMTP_URL || !MAIL_FROM || !FRONTEND_URL) {
    return res.status(503).json({ message: 'Password recovery email is not configured. Contact support.' })
  }
  const token = crypto.randomBytes(32).toString('hex')
  const user = await User.findOneAndUpdate(
    { email },
    {
      $set: {
        resetPasswordToken: digest(token),
        resetPasswordExpires: new Date(Date.now() + 3600000),
      },
    },
  )
  res.json({ message: 'If your account exists, check your email for a reset link.' })
  if (!user) return
  try {
    const url = new URL('/reset-password', FRONTEND_URL)
    url.hash = 'token=' + token
    await require('nodemailer')
      .createTransport(SMTP_URL)
      .sendMail({
        from: MAIL_FROM,
        to: { address: user.email },
        subject: 'Reset your SplitMate password',
        text:
          'Use this link within one hour to set your password. If you did not request a reset, ignore this email.\n\n' +
          url.href,
      })
  } catch {
    console.error('Unable to deliver password reset email. Check SMTP settings.')
  }
}

const resetPassword = async (req, res) => {
  const { token, password, confirmPassword } = req.body || {}
  if (typeof password !== 'string' || password.length < 6 || (confirmPassword && password !== confirmPassword)) {
    return res.status(400).json({ message: 'Check your new password and confirmation.' })
  }
  const invalid = () => res.status(400).json({ message: 'Reset link is invalid or has expired.' })
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return invalid()
  const user = await User.findOneAndUpdate(
    {
      resetPasswordToken: digest(token),
      resetPasswordExpires: { $gt: new Date() },
    },
    {
      $set: { password: await require('bcryptjs').hash(password, 12), hasPassword: true },
      $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
      $inc: { sessionVersion: 1 },
    },
    { returnDocument: 'after' },
  )
  if (!user) return invalid()
  res.json({ ...session(user), message: 'Password reset successfully.' })
}

const logoutAll = async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { sessionVersion: 1 } })
  res.json({ message: 'All sessions signed out.' })
}

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  changePassword,
  forgotPassword,
  resetPassword,
  logoutAll,
  session,
}
