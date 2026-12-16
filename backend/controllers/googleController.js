const { randomBytes } = require('node:crypto')
const mongoose = require('mongoose')
const { OAuth2Client } = require('google-auth-library')
const User = require('../models/User')
const { session } = require('./authController')

const google = new OAuth2Client()
const Challenge = mongoose.model(
  'GoogleChallenge',
  new mongoose.Schema({
    _id: String,
    expiresAt: { type: Date, expires: 0 },
  }),
)

async function challenge(req, res) {
  if (!process.env.GOOGLE_CLIENT_ID?.trim())
    return res.status(503).json({ message: 'Google sign-in is unavailable. Use email instead.' })
  const nonce = randomBytes(32).toString('hex')
  await Challenge.create({ _id: nonce, expiresAt: new Date(Date.now() + 600000) })
  res.set('Cache-Control', 'no-store').json({ nonce })
}

async function loginGoogle(req, res) {
  const audience = process.env.GOOGLE_CLIENT_ID?.trim()
  const { credential, password } = req.body || {}
  const invalid = () =>
    res.status(401).json({ message: 'Google sign-in expired or could not be verified. Try again.' })
  if (!audience || typeof credential !== 'string' || credential.length > 8192) return invalid()
  let claims
  try {
    const ticket = await google.verifyIdToken({ idToken: credential, audience })
    claims = ticket.getPayload()
  } catch {
    return invalid()
  }
  if (
    !claims ||
    !['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) ||
    claims.aud !== audience ||
    !Number.isFinite(claims.exp) ||
    claims.exp * 1000 <= Date.now() ||
    typeof claims.sub !== 'string' ||
    !claims.sub ||
    typeof claims.email !== 'string' ||
    claims.email_verified !== true ||
    typeof claims.nonce !== 'string'
  )
    return invalid()
  const filter = { _id: claims.nonce, expiresAt: { $gt: new Date() } }
  if (!(await Challenge.exists(filter))) return invalid()
  const email = claims.email.trim().toLowerCase()
  let user = await User.findOne({ googleSub: claims.sub })
  let link
  if (!user) {
    link = await User.findOne({ email }).select('+password +googleSub')
    if (link) {
      if (link.googleSub)
        return res.status(403).json({ message: 'Use the sign-in method already linked to this account.' })
      // A matching Google email alone must never grant access to an existing ledger.
      if (!password)
        return res
          .status(409)
          .json({
            message: 'Confirm your SplitMate password to link this Google account.',
            code: 'LINK_PASSWORD',
            email,
          })
      if (typeof password !== 'string' || !(await link.comparePassword(password))) {
        return res.status(403).json({ message: 'Incorrect SplitMate password.' })
      }
    } else if (!email.endsWith('@gmail.com') && !claims.hd) {
      return res
        .status(403)
        .json({ message: 'Create a password account for this email first, then link Google with your password.' })
    }
  }
  if (!(await Challenge.findOneAndDelete(filter))) return invalid()
  try {
    if (link) {
      user = await User.findOneAndUpdate(
        { _id: link._id, password: link.password, googleSub: { $exists: false } },
        { $set: { googleSub: claims.sub, googleLinked: true } },
        { returnDocument: 'after' },
      )
      if (!user) return invalid()
    }
    if (!user)
      user = await User.create({
        googleSub: claims.sub,
        googleLinked: true,
        hasPassword: false,
        email,
        name: claims.name?.trim() || email.split('@')[0],
      })
    return res.json(session(user))
  } catch (error) {
    if (error.code === 11000) return invalid()
    throw error
  }
}
module.exports = { challenge, loginGoogle }
