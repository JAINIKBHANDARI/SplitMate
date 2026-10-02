const express = require('express')
const authMiddleware = require('../middleware/authMiddleware')
const {
  addGuestMember,
  addMember,
  archiveGroup,
  createGroup,
  deleteGroup,
  deleteGroupBudget,
  deleteGroupRecurring,
  getGroupActivity,
  getGroupBudgets,
  getGroupById,
  getGroupRecurring,
  getInvitationPreview,
  getUserGroups,
  joinGroupByCode,
  removeMember,
  saveGroupBudget,
  saveGroupRecurring,
  updateGroup,
} = require('../controllers/groupController')

const router = express.Router()

router.use(authMiddleware)

// Invitations & Joining
router.get('/invitations/:token/preview', getInvitationPreview)
router.post('/join/:token', joinGroupByCode)

// Groups CRUD
router.post('/', createGroup)
router.get('/', getUserGroups)
router.get('/:groupId', getGroupById)
router.patch('/:groupId', updateGroup)
router.delete('/:groupId', deleteGroup)
router.post('/:groupId/archive', archiveGroup)

// Members
router.post('/:groupId/members', addMember)
router.post('/:groupId/members/guest', addGuestMember)
router.delete('/:groupId/members/:userId', removeMember)

// Activity, Recurring, Budgets
router.get('/:groupId/activity', getGroupActivity)
router.get('/:groupId/recurring', getGroupRecurring)
router.post('/:groupId/recurring', saveGroupRecurring)
router.patch('/:groupId/recurring/:recurringId', saveGroupRecurring)
router.delete('/:groupId/recurring/:recurringId', deleteGroupRecurring)
router.get('/:groupId/budgets', getGroupBudgets)
router.post('/:groupId/budgets', saveGroupBudget)
router.patch('/:groupId/budgets/:budgetId', saveGroupBudget)
router.delete('/:groupId/budgets/:budgetId', deleteGroupBudget)

module.exports = router