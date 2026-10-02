const cors = require('cors')
const dotenv = require('dotenv')
const express = require('express')
const connectDB = require('./config/db')

dotenv.config()

const app = express()
const port = process.env.PORT || 5000

app.use(cors())
app.use(express.json())
app.use('/api/health', require('./routes/healthRoutes'))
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

connectDB()

app.listen(port, () => {
  console.log(`SplitMate backend running on port ${port}`)
})