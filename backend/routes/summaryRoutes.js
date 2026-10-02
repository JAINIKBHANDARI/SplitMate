const express = require('express')
const authMiddleware = require('../middleware/authMiddleware')
const { getUserSummary } = require('../controllers/summaryController')
const { updateMe } = require('../controllers/authController')

const router = express.Router()
router.use(authMiddleware)
router.get('/', getUserSummary)
router.get('/me/summary', getUserSummary)
router.get('/summary', getUserSummary)
router.patch('/me', updateMe)

module.exports = router
