const express = require('express')
const { changePassword, forgotPassword, getMe, login, register, resetPassword, updateMe } = require('../controllers/authController')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

router.post('/register', register)
router.post('/signup', register)
router.post('/login', login)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)
router.get('/me', authMiddleware, getMe)
router.patch('/me', authMiddleware, updateMe)
router.post('/change-password', authMiddleware, changePassword)
router.post('/logout', (req, res) => res.status(200).json({ message: 'Logged out successfully' }))
router.post('/logout-all', authMiddleware, (req, res) => res.status(200).json({ message: 'Logged out of all sessions' }))

module.exports = router
