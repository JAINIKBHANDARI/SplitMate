const simplifyDebts = (balances) => {
  const creditors = balances
    .filter((balance) => balance.netBalance >= 0.01)
    .map((balance) => ({ user: balance.user, cents: Math.round(balance.netBalance * 100) }))
    .sort((left, right) => right.cents - left.cents)
  const debtors = balances
    .filter((balance) => balance.netBalance <= -0.01)
    .map((balance) => ({ user: balance.user, cents: Math.round(Math.abs(balance.netBalance) * 100) }))
    .sort((left, right) => right.cents - left.cents)
  const transactions = []
  let creditorIndex = 0
  let debtorIndex = 0

  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const creditor = creditors[creditorIndex]
    const debtor = debtors[debtorIndex]
    const cents = Math.min(creditor.cents, debtor.cents)

    if (cents >= 1) {
      transactions.push({
        from: debtor.user,
        to: creditor.user,
        amount: Number((cents / 100).toFixed(2)),
      })
    }

    creditor.cents -= cents
    debtor.cents -= cents
    if (creditor.cents < 1) creditorIndex += 1
    if (debtor.cents < 1) debtorIndex += 1
  }

  return transactions
}

module.exports = simplifyDebts