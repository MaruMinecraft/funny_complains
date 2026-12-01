const router = require('express').Router()
const Joi = require('joi')
const prisma = require('../db')
const { requireAuth, requireRole } = require('../middleware/auth')
const { ApiError, ok, validate, parseId, pageMeta } = require('../utils')

const bodySchema = Joi.object({ name: Joi.string().trim().min(2).max(50).required() })
const querySchema = Joi.object({
  search: Joi.string().trim().max(50),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
})
const admin = [requireAuth, requireRole('ADMIN')]

router.get('/', async (req, res) => {
  const q = validate(querySchema, req.query)
  const where = q.search ? { name: { contains: q.search, mode: 'insensitive' } } : {}
  const [items, total] = await Promise.all([
    prisma.category.findMany({ where, orderBy: { name: 'asc' }, skip: (q.page - 1) * q.limit, take: q.limit }),
    prisma.category.count({ where }),
  ])
  ok(res, items, 200, pageMeta(q.page, q.limit, total))
})

router.get('/:id', async (req, res) => {
  const category = await prisma.category.findUnique({ where: { id: parseId(req.params.id) } })
  if (!category) throw new ApiError(404, 'Категория не найдена')
  ok(res, category)
})

router.post('/', admin, async (req, res) => {
  ok(res, await prisma.category.create({ data: validate(bodySchema, req.body) }), 201)
})

router.patch('/:id', admin, async (req, res) => {
  const data = validate(bodySchema, req.body)
  ok(res, await prisma.category.update({ where: { id: parseId(req.params.id) }, data }))
})

router.delete('/:id', admin, async (req, res) => {
  const id = parseId(req.params.id)
  await prisma.category.delete({ where: { id } })
  ok(res, { id })
})

module.exports = router