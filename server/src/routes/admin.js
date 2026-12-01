const router = require('express').Router()
const Joi = require('joi')
const prisma = require('../db')
const { requireAuth, requireRole } = require('../middleware/auth')
const { ApiError, ok, validate, parseId } = require('../utils')

const schema = Joi.object({
  status: Joi.string().valid('NEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'),
  answer: Joi.string().trim().max(1000).allow(''),
}).min(1)

router.patch('/complaints/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const id = parseId(req.params.id)
  const data = validate(schema, req.body)
  const current = await prisma.complaint.findUnique({ where: { id } })
  if (!current) throw new ApiError(404, 'Жалоба не найдена')

  const status = data.status ?? current.status
  const answer = data.answer ?? current.answer
  if ((status === 'RESOLVED' || status === 'REJECTED') && !answer) {
    throw new ApiError(400, 'Для этого статуса нужен ответ администратора')
  }
  ok(res, await prisma.complaint.update({
    where: { id }, data: { status, answer: answer || null },
    include: { category: true, author: { select: { name: true } } },
  }))
})

module.exports = router