const express = require('express')
const { unavailable } = require('../config/db')
const router = express.Router()

router.get('/', (request, response) => {
  const issue = unavailable()
  if (issue) return response.status(503).json({ status: 'unavailable', ...issue })
  response.json({ status: 'ok' })
})

module.exports = router
