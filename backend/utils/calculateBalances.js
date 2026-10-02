const toCents = (amount) => Math.round(Number(amount || 0) * 100)

const calculateBalances = (expenses) => {
  const balances = new Map()

  const addBalance = (user, cents) => {
    const userId = user.toString()
    balances.set(userId, (balances.get(userId) || 0) + cents)
  }

  expenses.forEach((expense) => {
    addBalance(expense.paidBy._id || expense.paidBy, toCents(expense.amount))
    expense.splits.forEach((split) => {
      addBalance(split.user._id || split.user, -toCents(split.amountOwed))
    })
  })

  return Array.from(balances, ([user, cents]) => ({
    user,
    netBalance: Number((cents / 100).toFixed(2)),
  }))
}

module.exports = calculateBalances