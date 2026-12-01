const router = require('express').Router()
const Joi = require('joi')
const prisma = require('../db')
const { requireAuth } = require('../middleware/auth')
const { validate, parseId } = require('../utils')

const STATUSES = ['NEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED']
const include = { category: true, author: { select: { name: true } } }
const PAGE_SIZE = 10

const createSchema = Joi.object({
  title: Joi.string().trim().min(5).max(100).required(),
  description: Joi.string().trim().min(10).max(2000).required(),
  categoryId: Joi.number().integer().required(),
})
const updateSchema = Joi.object({
  title: Joi.string().trim().min(5).max(100),
  description: Joi.string().trim().min(10).max(2000),
  categoryId: Joi.number().integer(),
}).min(1)
const querySchema = Joi.object({
  categoryId: Joi.number().integer(),
  status: Joi.string().valid(...STATUSES),
  page: Joi.number().integer().min(1).default(1),
})

async function list(where, query) {
  const { page } = query
  const [items, total] = await Promise.all([
    prisma.complaint.findMany({
      where, include, orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
    }),
    prisma.complaint.count({ where }),
  ])
  return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) }
}

router.get('/', async (req, res, next) => {
  try {
    const q = validate(querySchema, req.query)
    const where = {}
    if (q.categoryId) where.categoryId = q.categoryId
    if (q.status) where.status = q.status
    res.json(await list(where, q))
  } catch (e) { next(e) }
})

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const q = validate(querySchema, req.query)
    res.json(await list({ authorId: req.user.id }, q))
  } catch (e) { next(e) }
})

router.get('/:id', async (req, res, next) => {
  try {
    const complaint = await prisma.complaint.findUnique({ where: { id: parseId(req.params.id) }, include })
    if (!complaint) return res.status(404).json({ error: 'Жалоба не найдена' })
    res.json(complaint)
  } catch (e) { next(e) }
})

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const data = validate(createSchema, req.body)
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } })
    if (!category) return res.status(400).json({ error: 'Категория не существует' })
    const complaint = await prisma.complaint.create({
      data: { ...data, authorId: req.user.id }, include,
    })
    res.status(201).json(complaint)
  } catch (e) { next(e) }
})

async function getOwnNew(req, res) {
  const complaint = await prisma.complaint.findUnique({ where: { id: parseId(req.params.id) } })
  if (!complaint) { res.status(404).json({ error: 'Жалоба не найдена' }); return null }
  if (complaint.authorId !== req.user.id) { res.status(403).json({ error: 'Это не ваша жалоба' }); return null }
  if (complaint.status !== 'NEW') { res.status(409).json({ error: 'Жалоба уже в рассмотрении' }); return null }
  return complaint
}

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const data = validate(updateSchema, req.body)
    const complaint = await getOwnNew(req, res)
    if (!complaint) return
    if (data.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: data.categoryId } })
      if (!category) return res.status(400).json({ error: 'Категория не существует' })
    }
    res.json(await prisma.complaint.update({ where: { id: complaint.id }, data, include }))
  } catch (e) { next(e) }
})

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const complaint = await getOwnNew(req, res)
    if (!complaint) return
    await prisma.complaint.delete({ where: { id: complaint.id } })
    res.status(204).end()
  } catch (e) { next(e) }
})

module.exports = router