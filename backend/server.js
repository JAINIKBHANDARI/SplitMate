const cors = require('cors')
const dotenv = require('dotenv')
const express = require('express')
const { connectDB, unavailable } = require('./config/db')
const browserOrigins = require('./config/origins')

dotenv.config({ path: require('node:path').join(__dirname, '.env'), quiet: true })

const app = express()
const port = process.env.PORT || 5000

if (process.env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS))
app.use(cors({ origin: browserOrigins() }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
app.use(express.json({ limit: '3mb' }))
app.use('/api/health', require('./routes/healthRoutes'))
app.use('/api', (req, res, next) => {
  const issue = unavailable()
  if (issue) return res.status(503).json(issue)
  next()
})
app.use('/api/auth', require('./routes/authRoutes'))
app.use('/api/users', require('./routes/summaryRoutes'))
app.use('/api/dashboard', require('./routes/summaryRoutes'))
app.use('/api/groups', require('./routes/groupRoutes'))
const { expenseRouter, nestedRouter } = require('./routes/expenseRoutes')
app.use('/api/groups', nestedRouter)
app.use('/api/expenses', expenseRouter)
app.use('/api/groups', require('./routes/settlementRoutes'))
app.use('/api/notifications', (req, res) => res.status(200).json({ notifications: [] }))
app.use('/api/attachments', (req, res) => res.status(200).json({ attachments: [] }))

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  res.status(error.status || 500).json({ message: 'Could not complete this request. Please try again.' })
})

if (require.main === module) {
  connectDB().then(() => {
    app.listen(port, () => console.log(`SplitMate backend running on port ${port}`))
  })
}
module.exports = app
