const jwt = require('jsonwebtoken')
const User = require('../models/User')

const authMiddleware = async (request, response, next) => {
  try {
    const authorization = request.headers.authorization
    const [scheme, token] = authorization ? authorization.split(' ') : []

    if (scheme !== 'Bearer' || !token || !process.env.JWT_SECRET) {
      return response.status(401).json({ message: 'Not authorized' })
    }

    const decodedToken = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decodedToken.id)

    if (!user) {
      return response.status(401).json({ message: 'Not authorized' })
    }

    request.user = user
    return next()
  } catch (error) {
    return response.status(401).json({ message: 'Not authorized' })
  }
}

module.exports = authMiddleware