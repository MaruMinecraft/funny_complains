const router = require('express').Router()
const Joi = require('joi')
const prisma = require('../db')
const { requireAuth } = require('../middleware/auth')
const { ApiError, ok, validate, parseId, pageMeta } = require('../utils')

const STATUSES = ['NEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED']
const include = { category: true, author: { select: { name: true } } }

const createSchema = Joi.object({
  title: Joi.string().trim().min(5).max(100).required(),
  description: Joi.string().trim().min(10).max(2000).required(),
  categoryId: Joi.number().integer().min(1).required(),
})
const updateSchema = Joi.object({
  title: Joi.string().trim().min(5).max(100),
  description: Joi.string().trim().min(10).max(2000),
  categoryId: Joi.number().integer().min(1),
}).min(1)
const querySchema = Joi.object({
  categoryId: Joi.number().integer().min(1),
  status: Joi.string().valid(...STATUSES),
  search: Joi.string().trim().max(100),
  order: Joi.string().valid('asc', 'desc').default('desc'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
})

async function list(req, res, extraWhere = {}) {
  const q = validate(querySchema, req.query)
  const where = { ...extraWhere }
  if (q.categoryId) where.categoryId = q.categoryId
  if (q.status) where.status = q.status
  if (q.search) where.title = { contains: q.search, mode: 'insensitive' }
  const [items, total] = await Promise.all([
    prisma.complaint.findMany({
      where, include, orderBy: { createdAt: q.order },
      skip: (q.page - 1) * q.limit, take: q.limit,
    }),
    prisma.complaint.count({ where }),
  ])
  ok(res, items, 200, pageMeta(q.page, q.limit, total))
}

async function assertCategory(categoryId) {
  if (!(await prisma.category.findUnique({ where: { id: categoryId } }))) {
    throw new ApiError(400, 'Категория не существует')
  }
}

async function findOwn(req, { allowAdmin = false } = {}) {
  const complaint = await prisma.complaint.findUnique({ where: { id: parseId(req.params.id) } })
  if (!complaint) throw new ApiError(404, 'Жалоба не найдена')
  const isAdmin = allowAdmin && req.user.role === 'ADMIN'
  if (!isAdmin) {
    if (complaint.authorId !== req.user.id) throw new ApiError(403, 'Это не ваша жалоба')
    if (complaint.status !== 'NEW') throw new ApiError(409, 'Жалоба уже в рассмотрении')
  }
  return complaint
}

router.get('/', (req, res) => list(req, res))
router.get('/mine', requireAuth, (req, res) => list(req, res, { authorId: req.user.id }))

router.get('/:id', async (req, res) => {
  const complaint = await prisma.complaint.findUnique({ where: { id: parseId(req.params.id) }, include })
  if (!complaint) throw new ApiError(404, 'Жалоба не найдена')
  ok(res, complaint)
})

router.post('/', requireAuth, async (req, res) => {
  const data = validate(createSchema, req.body)
  await assertCategory(data.categoryId)
  ok(res, await prisma.complaint.create({ data: { ...data, authorId: req.user.id }, include }), 201)
})

router.patch('/:id', requireAuth, async (req, res) => {
  const data = validate(updateSchema, req.body)
  const complaint = await findOwn(req)
  if (data.categoryId) await assertCategory(data.categoryId)
  ok(res, await prisma.complaint.update({ where: { id: complaint.id }, data, include }))
})

router.delete('/:id', requireAuth, async (req, res) => {
  const complaint = await findOwn(req, { allowAdmin: true })
  await prisma.complaint.delete({ where: { id: complaint.id } })
  ok(res, { id: complaint.id })
})

module.exports = router