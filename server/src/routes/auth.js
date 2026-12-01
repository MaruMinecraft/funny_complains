const router = require('express').Router()
const bcrypt = require('bcryptjs')
const Joi = require('joi')
const prisma = require('../db')
const { validate } = require('../utils')

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(50).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(6).max(100).required(),
})
const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required(),
})

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = validate(registerSchema, req.body)
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await bcrypt.hash(password, 10), role: 'USER' },
    })
    req.session.userId = user.id
    res.status(201).json({ id: user.id, name: user.name, role: user.role })
  } catch (e) { next(e) }
})

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = validate(loginSchema, req.body)
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Неверный email или пароль' })
    }
    req.session.userId = user.id
    res.json({ id: user.id, name: user.name, role: user.role })
  } catch (e) { next(e) }
})

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid')
    res.json({ ok: true })
  })
})

router.get('/me', (req, res) => {
  res.json(req.user ? { id: req.user.id, name: req.user.name, role: req.user.role } : null)
})

module.exports = router