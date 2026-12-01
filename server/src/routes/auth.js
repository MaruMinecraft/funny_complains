const router = require('express').Router()
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const Joi = require('joi')
const prisma = require('../db')
const config = require('../config')
const { issueTokens } = require('../tokens')
const { hasRefresh, deleteRefresh } = require('../redis')
const { requireAuth } = require('../middleware/auth')
const { ApiError, ok, validate } = require('../utils')

const userSelect = { id: true, name: true, email: true, role: true, createdAt: true }
const email = Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required()
const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(50).required(),
  email,
  password: Joi.string().min(6).max(100).required(),
})
const loginSchema = Joi.object({ email, password: Joi.string().required() })
const refreshSchema = Joi.object({ refreshToken: Joi.string().required() })

router.post('/register', async (req, res) => {
  const { name, email, password } = validate(registerSchema, req.body)
  if (await prisma.user.findUnique({ where: { email } })) {
    throw new ApiError(409, 'Email уже зарегистрирован')
  }
  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10), role: 'USER' },
    select: userSelect,
  })
  ok(res, { user, ...(await issueTokens(user)) }, 201)
})

router.post('/login', async (req, res) => {
  const { email, password } = validate(loginSchema, req.body)
  const found = await prisma.user.findUnique({ where: { email } })
  if (!found || !(await bcrypt.compare(password, found.passwordHash))) {
    throw new ApiError(401, 'Неверный email или пароль')
  }
  const user = await prisma.user.findUnique({ where: { id: found.id }, select: userSelect })
  ok(res, { user, ...(await issueTokens(user)) })
})

router.post('/refresh', async (req, res) => {
  const { refreshToken } = validate(refreshSchema, req.body)
  const payload = jwt.verify(refreshToken, config.refreshSecret)
  const userId = Number(payload.sub)
  if (!(await hasRefresh(userId, payload.jti))) throw new ApiError(401, 'Refresh-токен отозван')
  await deleteRefresh(userId, payload.jti)
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userSelect })
  if (!user) throw new ApiError(401, 'Пользователь не найден')
  ok(res, await issueTokens(user))
})

router.post('/logout', async (req, res) => {
  const { refreshToken } = validate(refreshSchema, req.body)
  try {
    const payload = jwt.verify(refreshToken, config.refreshSecret)
    await deleteRefresh(Number(payload.sub), payload.jti)
  } catch { /* токен уже недействителен */ }
  ok(res, null)
})

router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: userSelect })
  if (!user) throw new ApiError(401, 'Пользователь не найден')
  ok(res, user)
})

module.exports = router