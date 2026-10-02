const express = require('express')
const authMiddleware = require('../middleware/authMiddleware')
const { getGroupBalances, getGroupSettlements, recordSettlement, updateSettlement } = require('../controllers/settlementController')

const router = express.Router()
router.use(authMiddleware)
router.get('/:groupId/balances', getGroupBalances)
router.post('/:groupId/settlements', recordSettlement)
router.get('/:groupId/settlements', getGroupSettlements)
router.patch('/:groupId/settlements/:settlementId', updateSettlement)

module.exports = router