const mongoose = require('mongoose')
const Expense = require('../models/Expense')
const Group = require('../models/Group')

const PERCENT_TOLERANCE = 0.01
const { requestKey, validMoney } = require('../utils/amount')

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

// Convert finite decimal weights to a common integer scale before flooring.
// Floating point division can turn 29 of 100 cents into 28.999... cents.
function proportionalParts(cents, values, percentage) {
  const decimals = values.map((value) => {
    const [digits, exponent] = value.toExponential().split('e')
    const coefficient = digits.replace('.', '')
    return { units: BigInt(coefficient), places: coefficient.length - 1 - Number(exponent) }
  })
  const scale = decimals.reduce((max, d) => Math.max(max, d.places), 0)
  const weights = decimals.map((d) => d.units * 10n ** BigInt(scale - d.places))
  const denominator = percentage ? 100n * 10n ** BigInt(scale) : weights.reduce((a, b) => a + b, 0n)
  return weights.map((w) => Number((BigInt(cents) * w) / denominator))
}

const resolveSplits = (amount, splitType, splits, group) => {
  const totalCents = toCents(amount)
  if (!validMoney(amount)) {
    throw validationError('Amount must be a positive number')
  }

  validateParticipants(group, splits)

  if (!['equal', 'exact', 'percentage', 'shares'].includes(splitType)) {
    throw validationError('Split type must be equal, exact, percentage or shares')
  }

  if (splitType === 'equal') {
    const baseCents = Math.floor(totalCents / splits.length)
    const remainderCents = totalCents - baseCents * splits.length
    return splits.map((split, index) => ({
      user: split.user,
      amountOwed: fromCents(baseCents + (index === 0 ? remainderCents : 0)),
    }))
  }

  if (splitType === 'exact') {
    const totalProvided = splits.reduce((sum, split) => sum + toCents(split.amountOwed), 0)
    if (
      !splits.every(
        (split) => split.amountOwed === 0 || split.amountOwed === '0' || validMoney(split.amountOwed),
      )
    ) {
      throw validationError('Exact amounts must be non-negative with up to two decimal places')
    }
    if (totalProvided !== totalCents) {
      throw validationError(`Exact split amounts must total ${Number(amount).toFixed(2)}`)
    }

    return splits.map((split) => ({ user: split.user, amountOwed: fromCents(toCents(split.amountOwed)) }))
  }

  if (splitType === 'shares') {
    const weights = splits.map((split) => Number(split.weight ?? split.input ?? split.amountOwed))
    const total = weights.reduce((sum, n) => sum + n, 0)
    if (!weights.every((n) => n > 0 && Number.isFinite(n)) || !Number.isFinite(total)) {
      throw validationError('Enter a positive weight for every participant.')
    }
    const parts = proportionalParts(totalCents, weights, false)
    parts[0] += totalCents - parts.reduce((sum, n) => sum + n, 0)
    return splits.map((split, i) => ({
      user: split.user,
      input: weights[i],
      amountOwed: fromCents(parts[i]),
    }))
  }
  const percentages = splits.map((split) => Number(split.amountOwed))
  if (!percentages.every((percentage) => Number.isFinite(percentage) && percentage >= 0)) {
    throw validationError('Percentages must be non-negative numbers')
  }
  const percentageTotal = percentages.reduce((sum, percentage) => sum + percentage, 0)
  if (Math.abs(percentageTotal - 100) > PERCENT_TOLERANCE) {
    throw validationError('Percentages must total 100')
  }

  const amounts = proportionalParts(totalCents, percentages, true)
  const remainderCents = totalCents - amounts.reduce((sum, cents) => sum + cents, 0)
  if (amounts[0] + remainderCents < 0) throw validationError('Percentages must total 100')
  return splits.map((split, index) => ({
    user: split.user,
    input: percentages[index],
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

const populateExpense = (query) =>
  query
    .populate('paidBy', 'name email avatar avatarColor')
    .populate('splits.user', 'name email avatar avatarColor')

const mapExpense = (expense) => {
  if (!expense) return null
  const obj = expense.toObject ? expense.toObject() : { ...expense }
  delete obj.receipt
  delete obj.requestKey
  obj.title = obj.description || obj.title || 'Expense'
  obj.amountMinor = Math.round(Number(obj.amount || 0) * 100)
  obj.expenseDate = obj.date || obj.createdAt
  return obj
}

function participants(body) {
  if (body.splits && !(body.splitType === 'shares' && body.participants)) return body.splits
  if (!Array.isArray(body.participants)) return
  return body.participants
    .filter((p) => p.included !== false)
    .map((p) => ({
      user: p.userId || p.user,
      weight: p.weight,
      amountOwed: p.shareMinor !== undefined ? p.shareMinor / 100 : (p.percentage ?? p.amountOwed),
    }))
}

function parseReceipt(value) {
  if (!value) return {}
  const [type, content] = String(value).split(';base64,')
  const bytes = Buffer.from(content || '', 'base64')
  const formats = {
    'data:image/jpeg': 'ffd8ff',
    'data:image/png': '89504e470d0a1a0a',
    'data:application/pdf': '255044462d',
  }
  if (
    !formats[type] ||
    !bytes.subarray(0, 8).toString('hex').startsWith(formats[type]) ||
    bytes.length > 2 * 1024 * 1024
  ) {
    throw validationError('Use a JPEG, PNG or PDF receipt up to 2 MB.')
  }
  return { receipt: bytes, receiptType: type.slice(5) }
}

async function getReceipt(req, res) {
  const expense = await Expense.findOne({ _id: req.params.expenseId, group: req.params.groupId }).select(
    '+receipt',
  )
  const group = expense && (await findGroup(expense.group))
  if (!group || !isGroupMember(group, req.user._id) || !expense.receipt) return res.sendStatus(404)
  const extension = expense.receiptType.split('/')[1]
  res
    .set('X-Content-Type-Options', 'nosniff')
    .attachment('receipt.' + extension)
    .send(expense.receipt)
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
    const rawAmount =
      request.body.amountMinor !== undefined
        ? Number(request.body.amountMinor) / 100
        : Number(request.body.amount)
    const paidBy = request.body.paidBy || request.user._id
    const category = request.body.category || 'Other'
    const splitType = request.body.splitType ?? 'equal'
    const date = request.body.expenseDate || request.body.date || new Date()

    if (!title || !title.trim() || !mongoose.Types.ObjectId.isValid(paidBy)) {
      return response.status(400).json({ message: 'Title/description and a valid paidBy user are required' })
    }
    if (!isGroupMember(group, paidBy)) {
      return response.status(400).json({ message: 'paidBy must be a group member' })
    }

    const splits = participants(request.body) ?? group.members.map((m) => ({ user: m.user }))
    const resolvedSplits = resolveSplits(rawAmount, splitType, splits, group)
    const receipt = parseReceipt(request.body.receipt)
    let key = requestKey(request)
    // Two members can review the same recurring bill at once. Only one may post it.
    if (request.body.ruleId) {
      const rule = group.recurring.id(request.body.ruleId)
      if (
        !rule ||
        rule.status !== 'active' ||
        rule.nextOccurrenceDate.toISOString() !== request.body.occurrence
      ) {
        return response.status(409).json({ message: 'This bill changed. Refresh before recording it.' })
      }
      key = 'bill:' + rule._id + ':' + rule.nextOccurrenceDate.toISOString()
    }
    const expense = await Expense.create({
      group: group._id,
      ...receipt,
      requestKey: key,
      note: request.body.note,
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
    if (error.code === 11000)
      return response.status(409).json({ message: 'Already recorded. Refresh to see the expense.' })
    if (error.statusCode) return response.status(error.statusCode).json({ message: error.message })
    console.error(`Expense creation failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to create expense' })
  }
}

const getGroupExpenses = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (!isGroupMember(group, request.user._id))
      return response.status(403).json({ message: 'You must be a group member' })

    const query = Expense.find({ group: group._id }).sort({ date: -1, _id: -1 })
    if (request.query.limit === '5') query.limit(5)
    const expenses = await populateExpense(query.lean())
    return response.status(200).json({ expenses: expenses.map(mapExpense) })
  } catch (error) {
    console.error(`Expense lookup failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to fetch expenses' })
  }
}

const canManageExpense = (expense, group, userId) =>
  isSameId(expense.paidBy, userId) || isSameId(group.createdBy, userId)

const updateExpense = async (request, response) => {
  try {
    const expense = await findExpense(request.params.expenseId)
    if (!expense) return response.status(404).json({ message: 'Expense not found' })
    const group = await findGroup(expense.group)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (
      !isGroupMember(group, request.user._id) ||
      (request.params.groupId && !isSameId(request.params.groupId, expense.group)) ||
      !canManageExpense(expense, group, request.user._id)
    ) {
      return response.status(403).json({ message: 'Only the payer or group creator can edit this expense' })
    }

    const title = request.body.title || request.body.description
    const rawAmount =
      request.body.amountMinor !== undefined
        ? Number(request.body.amountMinor) / 100
        : request.body.amount !== undefined
          ? Number(request.body.amount)
          : expense.amount
    const nextAmount = Number(rawAmount)
    const paidBy = request.body.paidBy || expense.paidBy
    const category = request.body.category !== undefined ? request.body.category : expense.category
    const splitType = request.body.splitType ?? (expense.splitType || 'equal')
    const date = request.body.expenseDate || request.body.date || expense.date

    if (title && !title.trim()) {
      return response.status(400).json({ message: 'Expense title cannot be empty' })
    }
    if (!isGroupMember(group, paidBy)) {
      return response.status(400).json({ message: 'paidBy must be a group member' })
    }

    const splits = participants(request.body)
    const reuse = !splits && nextAmount === expense.amount && splitType === expense.splitType
    const prior = expense.splits.map((row) => ({ user: row.user, amountOwed: row.input ?? row.amountOwed }))
    if (!reuse && !splits && splitType === 'percentage' && expense.splits.some((row) => row.input == null))
      throw validationError('Supply percentages to change this expense.')
    const resolvedSplits = reuse
      ? expense.splits
      : resolveSplits(nextAmount, splitType, splits ?? prior, group)
    if (request.body.note !== undefined) expense.note = request.body.note
    if (request.body.receipt) Object.assign(expense, parseReceipt(request.body.receipt))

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
    if (error.code === 11000)
      return response.status(409).json({ message: 'Already recorded. Refresh to see the expense.' })
    if (error.statusCode) return response.status(error.statusCode).json({ message: error.message })
    console.error(`Expense update failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to update expense' })
  }
}

const deleteExpense = async (request, response) => {
  try {
    const expense = await findExpense(request.params.expenseId)
    if (!expense) return response.status(404).json({ message: 'Expense not found' })
    const group = await findGroup(expense.group)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (
      !isGroupMember(group, request.user._id) ||
      (request.params.groupId && !isSameId(request.params.groupId, expense.group)) ||
      !canManageExpense(expense, group, request.user._id)
    ) {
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
    const group = await findGroup(expense.group)
    if (
      !group ||
      !isGroupMember(group, request.user._id) ||
      (request.params.groupId && !isSameId(request.params.groupId, expense.group))
    )
      return response.sendStatus(403)
    await expense.populate('paidBy', 'name email avatar avatarColor')
    await expense.populate('splits.user', 'name email avatar avatarColor')
    return response.status(200).json({ expense: mapExpense(expense) })
  } catch (error) {
    return response.status(500).json({ message: 'Unable to fetch expense' })
  }
}

module.exports = {
  getReceipt,
  addExpense,
  deleteExpense,
  getExpenseById,
  getGroupExpenses,
  resolveSplits,
  updateExpense,
}
