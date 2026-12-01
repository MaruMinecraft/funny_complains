const prisma = require('../db')

async function loadUser(req, res, next) {
  try {
    req.user = null
    if (req.session.userId) {
      req.user = await prisma.user.findUnique({
        where: { id: req.session.userId },
        select: { id: true, name: true, email: true, role: true },
      })
    }
    next()
  } catch (e) { next(e) }
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Нужно войти' })
  next()
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Только для администратора' })
  next()
}

module.exports = { loadUser, requireAuth, requireAdmin }