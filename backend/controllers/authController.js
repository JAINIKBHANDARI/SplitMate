const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const User = require('../models/User')

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const createToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' })
}

const publicUser = (user) => {
  const returnedUser = user.toObject ? user.toObject() : { ...user }
  delete returnedUser.password
  delete returnedUser.__v
  if (!returnedUser.avatarColor) returnedUser.avatarColor = '#5045d8'
  if (!returnedUser.defaultCurrency) returnedUser.defaultCurrency = 'INR'
  return returnedUser
}

const register = async (request, response) => {
  try {
    const { name, email, password, avatar, defaultCurrency, timezone } = request.body
    const normalizedName = typeof name === 'string' ? name.trim() : ''
    const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : ''

    if (!normalizedName || !normalizedEmail || typeof password !== 'string' || !emailPattern.test(normalizedEmail)) {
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
    const token = createToken(user._id)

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

    if (!user || !password || !(await user.comparePassword(password))) {
      return response.status(401).json({ message: 'Invalid email or password' })
    }

    const token = createToken(user._id)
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
    if (currency !== undefined || defaultCurrency !== undefined) updates.defaultCurrency = currency || defaultCurrency
    if (timezone !== undefined) updates.timezone = timezone
    if (upiId !== undefined) updates.upiId = upiId

    const user = await User.findByIdAndUpdate(request.user._id, updates, { new: true })
    return response.status(200).json({ user: publicUser(user) })
  } catch (error) {
    console.error(`Updating profile failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to update profile' })
  }
}

const changePassword = async (request, response) => {
  try {
    const { currentPassword, newPassword } = request.body
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return response.status(400).json({ message: 'Current password and valid new password (at least 6 characters) are required' })
    }

    const user = await User.findById(request.user._id).select('+password')
    if (!user || !(await user.comparePassword(currentPassword))) {
      return response.status(400).json({ message: 'Current password is incorrect' })
    }

    user.password = newPassword
    await user.save()

    return response.status(200).json({ user: publicUser(user), message: 'Password updated successfully' })
  } catch (error) {
    console.error(`Change password failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to update password' })
  }
}

const forgotPassword = async (request, response) => {
  try {
    const { email } = request.body
    const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : ''
    if (!normalizedEmail) {
      return response.status(400).json({ message: 'Email is required' })
    }

    const user = await User.findOne({ email: normalizedEmail })
    if (!user) {
      return response.status(404).json({ message: 'No account found with this email address' })
    }

    const resetToken = crypto.randomBytes(32).toString('hex')
    user.resetPasswordToken = resetToken
    user.resetPasswordExpires = new Date(Date.now() + 3600000) // 1 hour validity
    await user.save()

    const resetLink = `/reset-password?token=${resetToken}`
    console.log(`[AUTH] Password reset token generated for ${normalizedEmail}: ${resetToken}`)

    return response.status(200).json({
      message: 'Password reset link generated successfully.',
      resetToken,
      resetLink,
    })
  } catch (error) {
    console.error(`Forgot password failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to process forgot password request' })
  }
}

const resetPassword = async (request, response) => {
  try {
    const { token, password, confirmPassword } = request.body
    if (!token) {
      return response.status(400).json({ message: 'Password reset token is required' })
    }
    if (!password || password.length < 6) {
      return response.status(400).json({ message: 'Password must be at least 6 characters' })
    }
    if (confirmPassword && password !== confirmPassword) {
      return response.status(400).json({ message: 'Passwords do not match' })
    }

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+password')

    if (!user) {
      return response.status(400).json({ message: 'Password reset token is invalid or has expired' })
    }

    user.password = password
    user.resetPasswordToken = undefined
    user.resetPasswordExpires = undefined
    await user.save()

    const authToken = createToken(user._id)
    return response.status(200).json({
      message: 'Password has been reset successfully. You are now logged in.',
      user: publicUser(user),
      token: authToken,
    })
  } catch (error) {
    console.error(`Reset password failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to reset password' })
  }
}

module.exports = { register, login, getMe, updateMe, changePassword, forgotPassword, resetPassword }
