const Group = require('../models/Group')
const Expense = require('../models/Expense')
const Settlement = require('../models/Settlement')
const calculateBalances = require('../utils/calculateBalances')

const toCents = (amount) => Math.round(Number(amount || 0) * 100)
const fromCents = (cents) => Number((cents / 100).toFixed(2))
const sameId = (left, right) => left.toString() === right.toString()

const monthKey = (date) => {
  const value = new Date(date)
  return value.getFullYear() + '-' + String(value.getMonth() + 1).padStart(2, '0')
}

const getLastSixMonths = () => {
  const months = []
  const now = new Date()
  now.setDate(1)

  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    months.push({ key: monthKey(date), label: date.toLocaleString('en-US', { month: 'short' }), amount: 0 })
  }

  return months
}

const getUserSummary = async (request, response) => {
  try {
    const userId = request.user._id
    const groups = await Group.find({ 'members.user': userId }).populate('members.user', 'name email avatar')
    const groupIds = groups.map((group) => group._id)
    const expenses = groupIds.length ? await Expense.find({ group: { $in: groupIds } }).sort({ date: -1 }).populate('paidBy', 'name email avatar') : []
    const settlements = groupIds.length ? await Settlement.find({ group: { $in: groupIds } }).sort({ settledAt: -1 }).populate('from', 'name email').populate('to', 'name email') : []
    const paidByUser = expenses.filter((expense) => sameId(expense.paidBy?._id || expense.paidBy, userId))
    const categoryMap = new Map()
    const monthlyMap = new Map(getLastSixMonths().map((month) => [month.key, month]))

    paidByUser.forEach((expense) => {
      const amount = toCents(expense.amount)
      const category = expense.category || 'Other'
      categoryMap.set(category, (categoryMap.get(category) || 0) + amount)
      const month = monthlyMap.get(monthKey(expense.date))
      if (month) month.amount += amount
    })

    let totalOwedCents = 0
    let totalOwedToUserCents = 0

    for (const group of groups) {
      const groupExpenses = expenses.filter((expense) => sameId(expense.group, group._id))
      const groupSettlements = settlements.filter((settlement) => sameId(settlement.group, group._id) && settlement.status === 'completed')
      const balanceMap = new Map(group.members.map((member) => [(member.user?._id || member.user).toString(), 0]))
      calculateBalances(groupExpenses).forEach((balance) => balanceMap.set(balance.user, toCents(balance.netBalance)))

      groupSettlements.forEach((settlement) => {
        const from = (settlement.from?._id || settlement.from).toString()
        const to = (settlement.to?._id || settlement.to).toString()
        balanceMap.set(from, (balanceMap.get(from) || 0) + toCents(settlement.amount))
        balanceMap.set(to, (balanceMap.get(to) || 0) - toCents(settlement.amount))
      })

      const userBalance = balanceMap.get(userId.toString()) || 0
      if (userBalance < 0) totalOwedCents += Math.abs(userBalance)
      if (userBalance > 0) totalOwedToUserCents += userBalance
    }

    const totalPaidAmount = fromCents(paidByUser.reduce((sum, expense) => sum + toCents(expense.amount), 0))
    const totalOwedAmount = fromCents(totalOwedCents)
    const totalOwedToUserAmount = fromCents(totalOwedToUserCents)
    const totalSpentAcrossGroups = fromCents(expenses.reduce((sum, expense) => sum + toCents(expense.amount), 0))

    const categorySpending = Array.from(categoryMap, ([category, cents]) => ({
      _id: category,
      category,
      amount: fromCents(cents),
      amountMinor: cents,
    }))

    const monthlySpending = Array.from(monthlyMap.values()).map((month) => ({
      ...month,
      amount: fromCents(month.amount),
      amountMinor: month.amount,
    }))

    const topGroups = groups.map((g) => {
      const gExpenses = expenses.filter((e) => sameId(e.group, g._id))
      const totalMinor = gExpenses.reduce((sum, e) => sum + toCents(e.amount), 0)
      return {
        id: g._id,
        _id: g._id,
        name: g.name,
        amountMinor: totalMinor,
      }
    })

    const formattedRecent = expenses.slice(0, 5).map((e) => ({
      _id: e._id,
      title: e.description || e.title || 'Expense',
      category: e.category || 'Other',
      amountMinor: toCents(e.amount),
      currency: 'INR',
      groupId: groups.find((g) => sameId(g._id, e.group)) || { name: 'Group' },
      createdAt: e.date || e.createdAt,
    }))

    const pendingSettlements = settlements.slice(0, 5)

    return response.status(200).json({
      totalPaid: totalPaidAmount,
      totalOwed: totalOwedAmount,
      totalOwedToUser: totalOwedToUserAmount,
      categorySpending,
      category: categorySpending,
      categories: categorySpending,
      monthlySpending,
      monthly: monthlySpending,
      summary: {
        totalSpentMinor: toCents(totalSpentAcrossGroups),
        yourPaidMinor: toCents(totalPaidAmount),
        yourShareMinor: toCents(totalPaidAmount),
        youOweMinor: toCents(totalOwedAmount),
        youAreOwedMinor: toCents(totalOwedToUserAmount),
        activeGroups: groups.length,
      },
      recentExpenses: formattedRecent,
      topGroups,
      pendingSettlements,
      groups,
      budgetStatus: [],
      recurringDue: [],
    })
  } catch (error) {
    console.error(`Summary lookup failed: ${error.message}`)
    return response.status(500).json({ message: 'Unable to load summary' })
  }
}

module.exports = { getUserSummary }
