const { before, after, test, mock } = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const { OAuth2Client } = require('google-auth-library')

const database = 'splitmate_test_' + crypto.randomUUID().replaceAll('-', '')
const port = Number(process.env.TEST_MONGO_PORT || 27017)
process.env.MONGO_URI = 'mongodb://127.0.0.1:' + port + '/' + database
process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex')
process.env.GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com'
process.env.FRONTEND_URL = 'https://getsplitmate.vercel.app'
process.env.ALLOWED_ORIGINS = ''
process.env.NODE_ENV = 'production'
process.env.MAIL_FROM = 'qa@example.test'
process.env.SMTP_URL = 'smtp://localhost'
let base, server, mail
const keys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
before(async () => {
  mock.method(require('nodemailer'), 'createTransport', () => ({
    sendMail: async (message) => {
      mail = message.text
    },
  }))
  mock.method(OAuth2Client.prototype, 'getFederatedSignonCertsAsync', async () => ({
    certs: { local: keys.publicKey.export({ type: 'spki', format: 'pem' }) },
  }))
  const app = require('./server')
  assert.equal(require('./config/db').unavailable().code, 'DB_UNAVAILABLE')
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 4000 })
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve)
  })
  base = 'http://127.0.0.1:' + server.address().port + '/api'
})
after(async () => {
  server?.close()
  const conn = mongoose.connection
  if (conn.readyState === 1 && conn.host === '127.0.0.1' && conn.name === database) await conn.dropDatabase()
  await mongoose.disconnect()
  mock.restoreAll()
})
async function call(path, body, token, status = 200, method = body ? 'POST' : 'GET', headers = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...headers,
    },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  assert.equal(res.status, status, path + ' status ' + res.status)
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
const password = 'LocalTest123'
const signup = (name) => call('/auth/signup', { email: name + '@example.test', password, name }, null, 201)
test('published origin can reach auth, including preflight, without trusting other sites', async () => {
  const site = 'https://getsplitmate.vercel.app'
  const origins = require('./config/origins')
  assert.deepEqual(origins({ RENDER: 'true' }), [site])
  assert.deepEqual(origins({ NODE_ENV: 'production' }), [site])
  assert.ok(origins({}).includes('http://localhost:5173'))
  assert.deepEqual(origins({ FRONTEND_URL: site + '/signup' }), [site])
  assert.deepEqual(origins({ ALLOWED_ORIGINS: 'https://example.org/, https://other.example/' }), [
    'https://example.org',
    'https://other.example',
  ])
  for (const path of ['/auth/login', '/auth/signup', '/auth/google/challenge', '/auth/google']) {
    for (const origin of [site, site + '.example.org', 'https://other.vercel.app', 'null']) {
      const preflight = await fetch(base + path, {
        method: 'OPTIONS',
        headers: {
          origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'content-type',
        },
      })
      assert.equal(preflight.status, 204)
      assert.equal(preflight.headers.get('access-control-allow-origin'), origin === site ? site : null)
      assert.match(preflight.headers.get('access-control-allow-methods'), /POST/)
    }
  }
  for (const path of ['/auth/login', '/auth/signup']) {
    const res = await fetch(base + path, {
      method: 'POST',
      headers: { origin: site, 'Content-Type': 'application/json' },
      body: '{}',
    })
    assert.equal(res.headers.get('access-control-allow-origin'), site)
    assert.equal(res.status, path === '/auth/signup' ? 400 : 401)
  }
})
test('provider discovery and readiness report missing configuration safely', async () => {
  const provider = () => call('/auth/providers')
  const { GOOGLE_CLIENT_ID, JWT_SECRET } = process.env
  try {
    assert.deepEqual(await provider(), { googleClientId: GOOGLE_CLIENT_ID })
    delete process.env.GOOGLE_CLIENT_ID
    assert.deepEqual(await provider(), { googleClientId: null })
    await call('/auth/google/challenge', {}, null, 503)
    delete process.env.JWT_SECRET
    assert.equal((await call('/health', undefined, null, 503)).code, 'AUTH_CONFIG')
    assert.equal((await call('/auth/signup', {}, null, 503)).code, 'AUTH_CONFIG')
  } finally {
    Object.assign(process.env, { GOOGLE_CLIENT_ID, JWT_SECRET })
  }
  assert.equal((await call('/health')).status, 'ok')
})
test('existing API smoke suite', () => require('./test_api')(base))
test('existing recovery, edit and settlement suite with captured mail', async () => {
  await require('./test_all_features')(base, () => mail.split('#token=')[1])
  await call('/auth/reset-password', { password, token: mail.split('#token=')[1] }, null, 400)
})
test('Google ID token verification, single-use challenge and explicit linking', async () => {
  const challenge = async () => (await call('/auth/google/challenge', {})).nonce
  const google = (credential, status = 200, pass) =>
    call('/auth/google', { credential, password: pass }, null, status)
  const sign = (nonce, sub, email, overrides = {}) =>
    jwt.sign(
      {
        iss: 'https://accounts.google.com',
        aud: process.env.GOOGLE_CLIENT_ID,
        sub,
        nonce,
        email,
        email_verified: true,
        exp: Math.floor(Date.now() / 1000) + 120,
        ...overrides,
      },
      keys.privateKey,
      { algorithm: 'RS256', keyid: 'local' },
    )
  const nonce = await challenge()
  const token = sign(nonce, 'stable-id', 'person@gmail.com')
  await google('bogus', 401)
  for (const bad of [
    { aud: 'wrong' },
    { iss: 'wrong' },
    { exp: 1 },
    { nonce: 'invalid' },
    { email_verified: false },
  ])
    await google(sign(nonce, 'stable-id', 'person@gmail.com', bad), 401)
  const created = await google(token)
  assert.equal(created.user.googleSub, undefined)
  assert.equal(created.user.hasPassword, false)
  await google(token, 401)
  const again = await google(sign(await challenge(), 'stable-id', 'other@gmail.com'))
  assert.equal(again.user._id, created.user._id)
  const account = await signup('existing')
  const proof = sign(await challenge(), 'other-id', account.user.email)
  assert.equal((await google(proof, 409)).code, 'LINK_PASSWORD')
  await google(proof, 403, 'incorrect')
  const linked = await google(proof, 200, password)
  assert.equal(linked.user._id, account.user._id)
  assert.ok(linked.user.googleLinked)
  await google(sign(await challenge(), 'third-id', account.user.email), 403)
  await call('/auth/logout-all', {}, linked.token)
  await call('/auth/me', undefined, linked.token, 401)
})
test('membership, rounding, idempotency, account isolation and multi-currency totals', async () => {
  const [a, b, c, out] = await Promise.all(['one', 'two', 'three', 'outsider'].map(signup))
  const { group } = await call('/groups', { name: 'Test', currency: 'USD' }, a.token, 201)
  const url = '/groups/' + group._id
  for (const u of [b, c]) await call('/groups/join/' + group.inviteCode, {}, u.token)
  await call('/groups/join/' + group._id, {}, out.token, 404)
  for (const path of ['', '/expenses', '/balances', '/activity', '/settlements', '/budgets', '/recurring'])
    await call(url + path, undefined, out.token, 403)
  for (const path of ['/members/guest', '/expenses', '/settlements', '/archive', '/budgets', '/recurring'])
    await call(url + path, {}, out.token, 403)
  const create = (body, key, status = 201) =>
    call(url + '/expenses', body, a.token, status, 'POST', { 'Idempotency-Key': key })
  const equal = { title: 'Lunch', amountMinor: 1001, splitType: 'equal' }
  const { expense } = await create(equal, 'equal-key')
  await create(equal, 'equal-key', 409)
  const item = url + '/expenses/' + expense._id
  await call(item, undefined, out.token, 403)
  await call(item, {}, b.token, 403, 'PATCH')
  assert.deepEqual(
    expense.splits.map((s) => s.amountOwed),
    [3.35, 3.33, 3.33],
  )
  const splits = (values) => values.map((amountOwed, i) => ({ user: [a, b, c][i].user._id, amountOwed }))
  for (const [splitType, values, expected] of [
    ['exact', [5.01, 3, 2], [5.01, 3, 2]],
    ['percentage', [50, 25, 25], [5.01, 2.5, 2.5]],
    ['shares', [1, 2, 3], [1.68, 3.33, 5]],
  ]) {
    const edited = await call(item, { splitType, splits: splits(values) }, a.token, 200, 'PATCH')
    assert.deepEqual(
      edited.expense.splits.map((s) => s.amountOwed),
      expected,
    )
    assert.equal(
      (await call(url + '/balances', undefined, b.token)).balances.reduce((sum, b) => sum + b.amountMinor, 0),
      0,
    )
  }
  await create({ ...equal, splitType: 'exact', splits: splits([5, 3, 2]) }, 'wrong-sum', 400)
  await create({ ...equal, splitType: 'exact', splits: splits([5.011, 3, 2]) }, 'wrong-precision', 400)
  await create({ ...equal, splitType: 'unknown' }, 'wrong-method', 400)
  const weighted = await create(
    { ...equal, amountMinor: 100, splitType: 'shares', splits: splits([0.71, 0.29]) },
    'decimal-shares',
  )
  assert.deepEqual(
    weighted.expense.splits.map((s) => s.amountOwed),
    [0.71, 0.29],
  )
  await call(url + '/expenses/' + weighted.expense._id, undefined, a.token, 200, 'DELETE')
  await create({ ...equal, amountMinor: 0 }, 'wrong-amount', 400)
  const template = {
    title: 'Internet',
    paidBy: a.user._id,
    frequency: 'monthly',
    startDate: '2026-12-15',
    amountMinor: 100,
    splitType: 'shares',
    splits: splits([71, 29]),
  }
  const { recurring } = await call(url + '/recurring', template, a.token, 201)
  assert.deepEqual(
    recurring.splits.map((s) => s.input),
    [71, 29],
  )
  const due = { ...template, ruleId: recurring._id, occurrence: recurring.nextOccurrenceDate }
  const { expense: posted } = await create(due, 'first-post')
  await call(url + '/expenses', due, b.token, 409, 'POST', { 'Idempotency-Key': 'another-post' })
  await call(url + '/expenses/' + posted._id, undefined, a.token, 200, 'DELETE')
  const payment = { from: c.user._id, to: a.user._id, amountMinor: 500, status: 'sent' }
  const settle = (status) =>
    call(url + '/settlements', payment, c.token, status, 'POST', { 'Idempotency-Key': 'payment-test' })
  const { settlement } = await settle(201)
  await settle(409)
  const confirm = (token, status) =>
    call(url + '/settlements/' + settlement._id, { status: 'completed' }, token, status, 'PATCH')
  await confirm(b.token, 404)
  await confirm(a.token, 200)
  await confirm(a.token, 404)
  assert.equal((await call('/dashboard?currency=USD', undefined, a.token)).summary.youAreOwedMinor, 333)
  assert.equal((await call('/dashboard?currency=INR', undefined, a.token)).summary.youAreOwedMinor, 0)
  await call(item, undefined, a.token, 200, 'DELETE')
  assert.equal(
    (await call(url + '/balances', undefined, a.token)).balances.find((b) => b.user === a.user._id)
      .amountMinor,
    -500,
  )
})
