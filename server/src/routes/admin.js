const router = require('express').Router()
const Joi = require('joi')
const prisma = require('../db')
const { requireAdmin } = require('../middleware/auth')
const { validate, parseId } = require('../utils')

const schema = Joi.object({
  status: Joi.string().valid('NEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'),
  answer: Joi.string().trim().max(1000).allow(''),
}).min(1)

router.patch('/complaints/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const data = validate(schema, req.body)
    const current = await prisma.complaint.findUnique({ where: { id } })
    if (!current) return res.status(404).json({ error: 'Жалоба не найдена' })

    const status = data.status ?? current.status
    const answer = data.answer ?? current.answer
    if ((status === 'RESOLVED' || status === 'REJECTED') && !answer) {
      return res.status(400).json({ error: 'Для этого статуса нужен ответ' })
    }
    const updated = await prisma.complaint.update({
      where: { id }, data: { status, answer: answer || null },
      include: { category: true, author: { select: { name: true } } },
    })
    res.json(updated)
  } catch (e) { next(e) }
})

module.exports = router