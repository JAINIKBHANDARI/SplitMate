const express = require('express')
const authMiddleware = require('../middleware/authMiddleware')
const { getUserSummary } = require('../controllers/summaryController')
const { updateMe } = require('../controllers/authController')

const router = express.Router()
router.use(authMiddleware)
router.get('/', getUserSummary)
router.get('/me/summary', getUserSummary)
router.get('/summary', getUserSummary)
router.get('/settlements', async (req, res) => {
  const groups = await require('../models/Group').find({ 'members.user': req.user._id }).select('_id')
  const settlements = await require('../models/Settlement')
    .find({ group: { $in: groups.map((g) => g._id) } })
    .sort({ settledAt: -1 })
    .populate('group', 'name currency')
    .populate('from to', 'name')
    .lean()
  res.json({ settlements })
})
router.patch('/me', updateMe)

module.exports = router
