const mongoose = require('mongoose')
const Expense = require('../models/Expense')
const Group = require('../models/Group')

const CENTS_TOLERANCE = 0.01

const getId = (val) => (val && val._id ? val._id : val)
const isSameId = (left, right) => {
  const l = getId(left)
  const r = getId(right)
  return Boolean(l && r && l.toString() === r.toString())
}

const toCents = (amount) => Math.round(Number(amount) * 100)

const fromCents = (cents) => Number((cents / 100).toFixed(2))

const getMemberIds = (group) => group.members.map((member) => getId(member.user))

const isGroupMember = (group, userId) => getMemberIds(group).some((memberId) => isSameId(memberId, userId))

const validationError = (message) => {
  const error = new Error(message)
  error.statusCode = 400
  return error
}

const validateParticipants = (group, splits) => {
  if (!Array.isArray(splits) || splits.length === 0) {
    throw validationError('At least one split participant is required')
  }

  const seenUsers = new Set()
  splits.forEach((split) => {
    if (!split || !mongoose.Types.ObjectId.isValid(split.user)) {
      throw validationError('Each split must include a valid user')
    }

    const userId = split.user.toString()
    if (seenUsers.has(userId)) {
      throw validationError('A user cannot appear in splits more than once')
    }
    seenUsers.add(userId)

    if (!isGroupMember(group, split.user)) {
      throw validationError('Every split participant must be a group member')
    }
  })
}

const resolveSplits = (amount, splitType, splits, group) => {
  const totalCents = toCents(amount)
  if (!Number.isFinite(totalCents) || totalCents <= 0) {
    throw validationError('Amount must be a positive number')
  }

  validateParticipants(group, splits)

  if (!['equal', 'exact', 'percentage'].includes(splitType)) {
    throw validationError('Split type must be equal, exact, or percentage')
  }

  if (splitType === 'equal') {
    const baseCents = Math.floor(totalCents / splits.length)
    const remainderCents = totalCents - (baseCents * splits.length)
    return splits.map((split, index) => ({
      user: split.user,
      amountOwed: fromCents(baseCents + (index === 0 ? remainderCents : 0)),
    }))
  }

  if (splitType === 'exact') {
    const totalProvided = splits.reduce((sum, split) => sum + Number(split.amountOwed), 0)
    if (!splits.every((split) => Number.isFinite(Number(split.amountOwed)) && Number(split.amountOwed) >= 0)) {
      throw validationError('Exact split amounts must be non-negative numbers')
    }
    if (Math.abs(totalProvided - Number(amount)) > CENTS_TOLERANCE) {
      throw validationError(`Exact split amounts must total ${Number(amount).toFixed(2)}`)
    }

    return splits.map((split) => ({ user: split.user, amountOwed: Number(Number(split.amountOwed).toFixed(2)) }))
  }

  const percentages = splits.map((split) => Number(split.amountOwed))
  if (!percentages.every((percentage) => Number.isFinite(percentage) && percentage >= 0)) {
    throw validationError('Percentages must be non-negative numbers')
  }
  const percentageTotal = percentages.reduce((sum, percentage) => sum + percentage, 0)
  if (Math.abs(percentageTotal - 100) > CENTS_TOLERANCE) {
    throw validationError('Percentages must total 100')
  }

  const amounts = percentages.map((percentage) => Math.floor((totalCents * percentage) / 100))
  const remainderCents = totalCents - amounts.reduce((sum, cents) => sum + cents, 0)
  return splits.map((split, index) => ({
    user: split.user,
    amountOwed: fromCents(amounts[index] + (index === 0 ? remainderCents : 0)),
  }))
}

const findGroup = async (groupId) => {
  if (!mongoose.Types.ObjectId.isValid(groupId)) {
    return null
  }
  return Group.findById(groupId)
}

const findExpense = async (expenseId) => {
  if (!mongoose.Types.ObjectId.isValid(expenseId)) {
    return null
  }
  return Expense.findById(expenseId)
}

const populateExpense = (query) => query.populate('paidBy', 'name email avatar avatarColor').populate('splits.user', 'name email avatar avatarColor')

const mapExpense = (expense) => {
  if (!expense) return null
  const obj = expense.toObject ? expense.toObject() : { ...expense }
  obj.title = obj.description || obj.title || 'Expense'
  obj.amountMinor = Math.round(Number(obj.amount || 0) * 100)
  obj.expenseDate = obj.date || obj.createdAt
  return obj
}

const addExpense = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) {
      return response.status(404).json({ message: 'Group not found' })
    }
    if (!isGroupMember(group, request.user._id)) {
      return response.status(403).json({ message: 'You must be a group member' })
    }

    const title = request.body.title || request.body.description
    const rawAmount = request.body.amountMinor !== undefined ? Number(request.body.amountMinor) / 100 : Number(request.body.amount)
    const paidBy = request.body.paidBy || request.user._id
    const category = request.body.category || 'Other'
    const splitType = ['equal', 'exact', 'percentage'].includes(request.body.splitType) ? request.body.splitType : 'equal'
    const date = request.body.expenseDate || request.body.date || new Date()

    if (!title || !title.trim() || !mongoose.Types.ObjectId.isValid(paidBy)) {
      return response.status(400).json({ message: 'Title/description and a valid paidBy user are required' })
    }
    if (!isGroupMember(group, paidBy)) {
      return response.status(400).json({ message: 'paidBy must be a group member' })
    }

    let splits = request.body.splits
    if (!splits && Array.isArray(request.body.participants)) {
      const active = request.body.participants.filter((p) => p.included !== false)
      if (splitType === 'equal') {
        splits = active.map((p) => ({ user: p.userId || p.user }))
      } else if (splitType === 'exact') {
        splits = active.map((p) => ({
          user: p.userId || p.user,
          amountOwed: p.shareMinor !== undefined ? p.shareMinor / 100 : (p.amountOwed || 0),
        }))
      } else if (splitType === 'percentage') {
        splits = active.map((p) => ({
          user: p.userId || p.user,
          amountOwed: p.percentage !== undefined ? p.percentage : (p.amountOwed || 0),
        }))
      }
    }

    if (!splits || !splits.length) {
      splits = group.members.map((m) => ({ user: m.user }))
    }

    const resolvedSplits = resolveSplits(rawAmount, splitType, splits, group)
    const expense = await Expense.create({
      group: group._id,
      description: title.trim(),
      amount: Number(rawAmount),
      category,
      paidBy,
      date,
      splitType,
      splits: resolvedSplits,
    })

    await expense.populate('paidBy', 'name email avatar avatarColor')
    await expense.populate('splits.user', 'name email avatar avatarColor')

    return response.status(201).json({ expense: mapExpense(expense) })
  } catch (error) {
    if (error.statusCode) return response.status(error.statusCode).json({ message: error.message })
    console.error(`Expense creation failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to create expense' })
  }
}

const getGroupExpenses = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (!isGroupMember(group, request.user._id)) return response.status(403).json({ message: 'You must be a group member' })

    const expenses = await populateExpense(Expense.find({ group: group._id }).sort({ date: -1 }))
    return response.status(200).json({ expenses: expenses.map(mapExpense) })
  } catch (error) {
    console.error(`Expense lookup failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to fetch expenses' })
  }
}

const canManageExpense = (expense, group, userId) => isSameId(expense.paidBy, userId) || isSameId(group.createdBy, userId)

const updateExpense = async (request, response) => {
  try {
    const expense = await findExpense(request.params.expenseId)
    if (!expense) return response.status(404).json({ message: 'Expense not found' })
    const group = await findGroup(expense.group)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (!canManageExpense(expense, group, request.user._id)) {
      return response.status(403).json({ message: 'Only the payer, group creator, or group members can edit this expense' })
    }

    const title = request.body.title || request.body.description
    const rawAmount = request.body.amountMinor !== undefined
      ? Number(request.body.amountMinor) / 100
      : (request.body.amount !== undefined ? Number(request.body.amount) : expense.amount)
    const nextAmount = Number(rawAmount)
    const paidBy = request.body.paidBy || expense.paidBy
    const category = request.body.category !== undefined ? request.body.category : expense.category
    const splitType = ['equal', 'exact', 'percentage'].includes(request.body.splitType)
      ? request.body.splitType
      : (expense.splitType || 'equal')
    const date = request.body.expenseDate || request.body.date || expense.date

    if (title && !title.trim()) {
      return response.status(400).json({ message: 'Expense title cannot be empty' })
    }
    if (!isGroupMember(group, paidBy)) {
      return response.status(400).json({ message: 'paidBy must be a group member' })
    }

    let splits = request.body.splits
    if (!splits && Array.isArray(request.body.participants)) {
      const active = request.body.participants.filter((p) => p.included !== false)
      if (splitType === 'equal') {
        splits = active.map((p) => ({ user: p.userId || p.user }))
      } else if (splitType === 'exact') {
        splits = active.map((p) => ({
          user: p.userId || p.user,
          amountOwed: p.shareMinor !== undefined ? p.shareMinor / 100 : (p.amountOwed || 0),
        }))
      } else if (splitType === 'percentage') {
        splits = active.map((p) => ({
          user: p.userId || p.user,
          amountOwed: p.percentage !== undefined ? p.percentage : (p.amountOwed || 0),
        }))
      }
    }

    if (!splits || !splits.length) {
      splits = expense.splits && expense.splits.length ? expense.splits : group.members.map((m) => ({ user: m.user }))
    }

    const resolvedSplits = resolveSplits(nextAmount, splitType, splits, group)

    if (title) expense.description = title.trim()
    expense.amount = nextAmount
    expense.category = category || 'Other'
    expense.paidBy = paidBy
    expense.date = date
    expense.splitType = splitType
    expense.splits = resolvedSplits

    await expense.save()
    await expense.populate('paidBy', 'name email avatar avatarColor')
    await expense.populate('splits.user', 'name email avatar avatarColor')

    return response.status(200).json({ expense: mapExpense(expense) })
  } catch (error) {
    if (error.statusCode) return response.status(error.statusCode).json({ message: error.message })
    console.error(`Expense update failed: ${error.message}`)
    return response.status(500).json({ message: error.message || 'Unable to update expense' })
  }
}

const deleteExpense = async (request, response) => {
  try {
    const expense = await findExpense(request.params.expenseId)
    if (!expense) return response.status(404).json({ message: 'Expense not found' })
    const group = await findGroup(expense.group)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (!canManageExpense(expense, group, request.user._id)) {
      return response.status(403).json({ message: 'Only the payer or group creator can delete this expense' })
    }

    await expense.deleteOne()
    return response.status(200).json({ message: 'Expense deleted successfully' })
  } catch (error) {
    console.error(`Expense deletion failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to delete expense' })
  }
}

const getExpenseById = async (request, response) => {
  try {
    const expense = await findExpense(request.params.expenseId)
    if (!expense) return response.status(404).json({ message: 'Expense not found' })
    await expense.populate('paidBy', 'name email avatar avatarColor')
    await expense.populate('splits.user', 'name email avatar avatarColor')
    return response.status(200).json({ expense: mapExpense(expense) })
  } catch (error) {
    return response.status(500).json({ message: 'Unable to fetch expense' })
  }
}

module.exports = { addExpense, deleteExpense, getExpenseById, getGroupExpenses, resolveSplits, updateExpense }