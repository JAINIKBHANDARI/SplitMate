const express = require('express')
const authMiddleware = require('../middleware/authMiddleware')
const {
  addExpense,
  getReceipt,
  deleteExpense,
  getExpenseById,
  getGroupExpenses,
  updateExpense,
} = require('../controllers/expenseController')

const nestedRouter = express.Router()
nestedRouter.use(authMiddleware)
nestedRouter.post('/:groupId/expenses', addExpense)
nestedRouter.get('/:groupId/expenses', getGroupExpenses)
nestedRouter.get('/:groupId/expenses/:expenseId', getExpenseById)
nestedRouter.get('/:groupId/expenses/:expenseId/receipt', getReceipt)
nestedRouter.put('/:groupId/expenses/:expenseId', updateExpense)
nestedRouter.patch('/:groupId/expenses/:expenseId', updateExpense)
nestedRouter.delete('/:groupId/expenses/:expenseId', deleteExpense)

const expenseRouter = express.Router()
expenseRouter.use(authMiddleware)
expenseRouter.get('/:expenseId', getExpenseById)
expenseRouter.put('/:expenseId', updateExpense)
expenseRouter.patch('/:expenseId', updateExpense)
expenseRouter.delete('/:expenseId', deleteExpense)

module.exports = { expenseRouter, nestedRouter }
