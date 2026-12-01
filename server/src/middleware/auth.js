const jwt = require('jsonwebtoken')
const config = require('../config')
const { ApiError } = require('../utils')

function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ')
  if (type !== 'Bearer' || !token) throw new ApiError(401, 'Требуется авторизация')
  const payload = jwt.verify(token, config.accessSecret)
  req.user = { id: Number(payload.sub), role: payload.role }
  next()
}

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new ApiError(403, 'Недостаточно прав')
  next()
}

module.exports = { requireAuth, requireRole }