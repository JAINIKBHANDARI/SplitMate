const mongoose = require('mongoose')

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI

  if (!mongoUri) {
    console.warn('MONGO_URI is not set; starting without a database connection.')
    return
  }

  try {
    await mongoose.connect(mongoUri)

    console.log('MongoDB connected')
    console.log('MongoDB Host:', mongoose.connection.host)
    console.log('Database Name:', mongoose.connection.name)

  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`)
  }
}

module.exports = connectDB