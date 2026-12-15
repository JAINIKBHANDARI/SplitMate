function requestKey(req) {
  const key = req.get('Idempotency-Key')
  if (key && /^[a-zA-Z0-9-]{8,80}$/.test(key)) return req.user._id + ':' + req.params.groupId + ':' + key
}
function validMoney(value) {
  const cents = Math.round(value * 100)
  return Number.isSafeInteger(cents) && cents > 0 && cents / 100 === Number(value)
}
module.exports = { requestKey, validMoney }
