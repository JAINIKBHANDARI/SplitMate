const express = require('express')
const { rateLimit } = require('express-rate-limit')
const {
  changePassword,
  forgotPassword,
  getMe,
  login,
  register,
  resetPassword,
  updateMe,
  logoutAll,
} = require('../controllers/authController')
const { challenge, loginGoogle } = require('../controllers/googleController')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()
const limit = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in 15 minutes.' },
  })
const attempts = limit(40)

router.post('/register', attempts, register)
router.post('/signup', attempts, register)
router.post('/login', attempts, login)
router.post('/google/challenge', limit(80), challenge)
router.post('/google', attempts, loginGoogle)
router.post('/forgot-password', limit(8), forgotPassword)
router.post('/reset-password', attempts, resetPassword)
router.get('/me', authMiddleware, getMe)
router.patch('/me', authMiddleware, updateMe)
router.post('/change-password', attempts, authMiddleware, changePassword)
router.post('/logout', (req, res) => res.status(200).json({ message: 'Logged out successfully' }))
router.post('/logout-all', authMiddleware, logoutAll)

module.exports = router
