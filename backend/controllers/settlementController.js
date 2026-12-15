const { requestKey, validMoney } = require('../utils/amount')
const mongoose = require('mongoose')
const Expense = require('../models/Expense')
const Group = require('../models/Group')
const Settlement = require('../models/Settlement')
const User = require('../models/User')
const calculateBalances = require('../utils/calculateBalances')
const simplifyDebts = require('../utils/simplifyDebts')

const getId = (val) => (val && val._id ? val._id : val)
const isSameId = (left, right) => {
  const l = getId(left)
  const r = getId(right)
  return Boolean(l && r && l.toString() === r.toString())
}
const isMember = (group, userId) => group.members.some((member) => isSameId(member.user, userId))
const validId = (id) => mongoose.Types.ObjectId.isValid(getId(id))

const findGroup = async (groupId) => (validId(groupId) ? Group.findById(groupId) : null)

const getGroupBalances = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (!isMember(group, request.user._id))
      return response.status(403).json({ message: 'You must be a group member' })

    const expenses = await Expense.find({ group: group._id }).select('paidBy amount splits').lean()
    const settlements = await Settlement.find({ group: group._id, status: 'completed' })
    const balances = calculateBalances(expenses)
    const balanceMap = new Map(group.members.map((member) => [member.user.toString(), 0]))
    balances.forEach((balance) => balanceMap.set(balance.user, balance.netBalance))

    settlements.forEach((settlement) => {
      const from = settlement.from.toString()
      const to = settlement.to.toString()
      balanceMap.set(from, Number(((balanceMap.get(from) || 0) + settlement.amount).toFixed(2)))
      balanceMap.set(to, Number(((balanceMap.get(to) || 0) - settlement.amount).toFixed(2)))
    })

    const adjustedBalances = Array.from(balanceMap, ([user, netBalance]) => ({
      user,
      userId: user,
      netBalance,
      amountMinor: Math.round(netBalance * 100),
    }))

    const rawDebts = simplifyDebts(adjustedBalances)
    const suggestions = rawDebts.map((debt) => ({
      from: debt.from,
      fromUserId: debt.from,
      to: debt.to,
      toUserId: debt.to,
      amount: debt.amount,
      amountMinor: Math.round(debt.amount * 100),
    }))

    const totalSpentMinor = expenses.reduce((sum, e) => sum + Math.round(Number(e.amount || 0) * 100), 0)

    return response.status(200).json({
      balances: adjustedBalances,
      suggestions,
      transactions: rawDebts,
      totalSpentMinor,
    })
  } catch (error) {
    console.error(`Balance lookup failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to calculate balances' })
  }
}

const recordSettlement = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (!isMember(group, request.user._id))
      return response.status(403).json({ message: 'You must be a group member' })

    const from = request.body.fromUserId || request.body.from
    const to = request.body.toUserId || request.body.to
    const rawAmount =
      request.body.amountMinor !== undefined ? Number(request.body.amountMinor) / 100 : Number(request.body.amount)
    const numericAmount = Number(rawAmount)

    if (!validId(from) || !validId(to) || from.toString() === to.toString()) {
      return response.status(400).json({ message: 'Valid different from and to users are required' })
    }
    if (!validMoney(numericAmount)) {
      return response.status(400).json({ message: 'Settlement amount must be positive' })
    }
    if (!isMember(group, from) || !isMember(group, to)) {
      return response.status(400).json({ message: 'Settlement users must be group members' })
    }

    if (request.body.status && !['pending', 'sent', 'completed'].includes(request.body.status))
      return response.sendStatus(400)
    if (['pending', 'sent'].includes(request.body.status) && !isSameId(request.user._id, from)) {
      return response.status(403).json({ message: 'Only the payer can request confirmation.' })
    }
    const toUser = await User.findById(to)
    const upiLink =
      group.currency === 'INR' && toUser?.upiId
        ? `upi://pay?pa=${encodeURIComponent(toUser.upiId)}&pn=${encodeURIComponent(toUser.name)}&am=${numericAmount.toFixed(2)}&cu=INR`
        : undefined

    const settlement = await Settlement.create({
      group: group._id,
      from,
      to,
      requestKey: requestKey(request),
      method: request.body.method,
      transactionRef: request.body.transactionRef,
      note: request.body.note,
      amount: Number(numericAmount.toFixed(2)),
      status: request.body.status || 'completed',
    })

    const populated = await Settlement.findById(settlement._id)
      .populate('from', 'name email avatar avatarColor')
      .populate('to', 'name email avatar avatarColor')

    const result = populated.toObject ? populated.toObject() : populated
    delete result.requestKey
    if (upiLink) result.upiLink = upiLink

    return response.status(201).json({ settlement: result })
  } catch (error) {
    if (error.code === 11000)
      return response.status(409).json({ message: 'Already recorded. Refresh to see the settlement.' })
    console.error(`Settlement creation failed: ${error.message}`)
    return response.status(500).json({ message: error.message || 'Unable to record settlement' })
  }
}

const updateSettlement = async (request, response) => {
  try {
    const { groupId, settlementId } = request.params
    const group = await findGroup(groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (!isMember(group, request.user._id))
      return response.status(403).json({ message: 'You must be a group member' })

    const status = { confirmed: 'completed', cancelled: 'rejected' }[request.body.status] || request.body.status
    if (!['completed', 'rejected', 'sent'].includes(status)) return response.sendStatus(400)
    const actor = status === 'completed' ? { to: request.user._id } : { from: request.user._id }
    const settlement = await Settlement.findOneAndUpdate(
      { _id: settlementId, group: group._id, ...actor, status: { $in: ['sent', 'pending'] } },
      { ...(status ? { status } : {}) },
      { returnDocument: 'after' },
    )
      .populate('from', 'name email avatar avatarColor')
      .populate('to', 'name email avatar avatarColor')

    if (!settlement) return response.status(404).json({ message: 'Settlement not found' })

    return response.status(200).json({ settlement })
  } catch (error) {
    console.error(`Settlement update failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to update settlement' })
  }
}

const getGroupSettlements = async (request, response) => {
  try {
    const group = await findGroup(request.params.groupId)
    if (!group) return response.status(404).json({ message: 'Group not found' })
    if (!isMember(group, request.user._id))
      return response.status(403).json({ message: 'You must be a group member' })

    const settlements = await Settlement.find({ group: group._id })
      .sort({ settledAt: -1 })
      .populate('from', 'name email avatar avatarColor')
      .populate('to', 'name email avatar avatarColor')

    const normalized = settlements.map((s) => {
      const obj = s.toObject ? s.toObject() : s
      return {
        ...obj,
        fromUserId: obj.from,
        toUserId: obj.to,
        amountMinor: Math.round(Number(obj.amount || 0) * 100),
      }
    })
    return response.status(200).json({ settlements: normalized })
  } catch (error) {
    console.error(`Settlement lookup failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to fetch settlements' })
  }
}

module.exports = { getGroupBalances, getGroupSettlements, recordSettlement, updateSettlement }
