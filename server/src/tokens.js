const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const config = require('./config')
const { saveRefresh } = require('./redis')

async function issueTokens(user) {
  const accessToken = jwt.sign({ sub: String(user.id), role: user.role }, config.accessSecret, {
    expiresIn: config.accessTtl,
  })
  const jti = crypto.randomUUID()
  const refreshToken = jwt.sign({ sub: String(user.id), jti }, config.refreshSecret, {
    expiresIn: config.refreshTtlSec,
  })
  await saveRefresh(user.id, jti, config.refreshTtlSec)
  return { accessToken, refreshToken }
}

module.exports = { issueTokens }