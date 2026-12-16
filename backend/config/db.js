const mongoose = require('mongoose')

async function connectDB() {
  if (!process.env.MONGO_URI) {
    console.error('Set MONGO_URI to connect SplitMate to MongoDB.')
    return
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
    console.log('MongoDB connected')
  } catch (error) {
    // Mongoose reconnects after an established connection drops, but an initial
    // failure needs an explicit retry. Keep secrets and hostnames out of logs.
    console.error('MongoDB connection failed. Retrying in 15s.', error.code || error.name)
    setTimeout(connectDB, 15000).unref()
  }
}

function unavailable() {
  if (!process.env.JWT_SECRET?.trim())
    return { code: 'AUTH_CONFIG', message: 'Sign-in is unavailable until the server is configured.' }
  if (mongoose.connection.readyState !== 1)
    return { code: 'DB_UNAVAILABLE', message: 'The database is unavailable. Please try again shortly.' }
}

module.exports = { connectDB, unavailable }
