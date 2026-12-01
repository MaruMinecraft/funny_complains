const router = require('express').Router()
const prisma = require('../db')

router.get('/', async (req, res, next) => {
  try {
    res.json(await prisma.category.findMany({ orderBy: { name: 'asc' } }))
  } catch (e) { next(e) }
})

module.exports = router