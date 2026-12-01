jest.mock('../src/redis', () => {
  const store = new Set()
  return {
    saveRefresh: async (u, j) => { store.add(`${u}:${j}`) },
    hasRefresh: async (u, j) => store.has(`${u}:${j}`),
    deleteRefresh: async (u, j) => { store.delete(`${u}:${j}`) },
  }
})

const request = require('supertest')
const bcrypt = require('bcryptjs')
const app = require('../src/app')
const prisma = require('../src/db')

const tag = Date.now()
const mail = (n) => `${n}_${tag}@test.dev`
const password = 'secret123'
const auth = (t) => ({ Authorization: `Bearer ${t}` })

let alice, bob, admin, categoryId, complaintId

async function register(name) {
  const res = await request(app).post('/api/auth/register').send({ name, email: mail(name), password })
  return { id: res.body.data.user.id, ...res.body.data }
}

beforeAll(async () => {
  alice = await register('alice')
  bob = await register('bob')
  await prisma.user.create({
    data: { name: 'admin', email: mail('admin'), passwordHash: await bcrypt.hash(password, 10), role: 'ADMIN' },
  })
  const res = await request(app).post('/api/auth/login').send({ email: mail('admin'), password })
  admin = res.body.data
})

afterAll(async () => {
  await prisma.complaint.deleteMany({ where: { author: { email: { contains: String(tag) } } } })
  await prisma.user.deleteMany({ where: { email: { contains: String(tag) } } })
  await prisma.category.deleteMany({ where: { name: { startsWith: `Тест ${tag}` } } })
  await prisma.$disconnect()
})

describe('Auth', () => {
  test('регистрация возвращает 201 и токены', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'carol', email: mail('carol'), password })
    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data.accessToken).toBeDefined()
    expect(res.body.data.user.role).toBe('USER')
    expect(res.body.data.user.passwordHash).toBeUndefined()
  })

  test('повторный email даёт 409', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'alice', email: mail('alice'), password })
    expect(res.status).toBe(409)
    expect(res.body.success).toBe(false)
  })

  test('невалидные данные дают 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'a', email: 'bad', password: '1' })
    expect(res.status).toBe(400)
    expect(res.body.error.details.length).toBeGreaterThan(0)
  })

  test('логин с верным паролем возвращает 200', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: mail('alice'), password })
    expect(res.status).toBe(200)
    expect(res.body.data.refreshToken).toBeDefined()
  })

  test('логин с неверным паролем даёт 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: mail('alice'), password: 'wrong-pass' })
    expect(res.status).toBe(401)
  })

  test('refresh выдаёт новую пару, старый токен отзывается', async () => {
    const first = await request(app).post('/api/auth/refresh').send({ refreshToken: bob.refreshToken })
    expect(first.status).toBe(200)
    expect(first.body.data.accessToken).toBeDefined()
    const reuse = await request(app).post('/api/auth/refresh').send({ refreshToken: bob.refreshToken })
    expect(reuse.status).toBe(401)
    bob = { ...bob, ...first.body.data }
  })
})

describe('Категории и права', () => {
  test('обычный пользователь не может создать категорию (403)', async () => {
    const res = await request(app).post('/api/categories').set(auth(alice.accessToken)).send({ name: `Тест ${tag}` })
    expect(res.status).toBe(403)
  })

  test('админ создаёт категорию (201)', async () => {
    const res = await request(app).post('/api/categories').set(auth(admin.accessToken)).send({ name: `Тест ${tag}` })
    expect(res.status).toBe(201)
    categoryId = res.body.data.id
  })
})

describe('Жалобы', () => {
  const payload = () => ({ title: 'Кот занимает рабочее место', description: 'Сидит на клавиатуре и осуждает', categoryId })

  test('без токена создать жалобу нельзя (401)', async () => {
    const res = await request(app).post('/api/complaints').send(payload())
    expect(res.status).toBe(401)
  })

  test('авторизованный пользователь создаёт жалобу (201)', async () => {
    const res = await request(app).post('/api/complaints').set(auth(alice.accessToken)).send(payload())
    expect(res.status).toBe(201)
    expect(res.body.data.status).toBe('NEW')
    expect(res.body.data.authorId).toBe(alice.id)
    complaintId = res.body.data.id
  })

  test('список поддерживает фильтры и пагинацию', async () => {
    const res = await request(app).get(`/api/complaints?categoryId=${categoryId}&status=NEW&page=1&limit=5`)
    expect(res.status).toBe(200)
    expect(res.body.meta).toMatchObject({ page: 1, limit: 5 })
    expect(res.body.data.length).toBeGreaterThanOrEqual(1)
  })

  test('чужую жалобу изменить нельзя (403)', async () => {
    const res = await request(app).patch(`/api/complaints/${complaintId}`).set(auth(bob.accessToken)).send({ title: 'Взлом чужой жалобы' })
    expect(res.status).toBe(403)
  })

  test('владелец изменяет жалобу (200)', async () => {
    const res = await request(app).patch(`/api/complaints/${complaintId}`).set(auth(alice.accessToken)).send({ title: 'Кот стал начальником' })
    expect(res.status).toBe(200)
    expect(res.body.data.title).toBe('Кот стал начальником')
  })

  test('обычный пользователь не может менять статус (403)', async () => {
    const res = await request(app).patch(`/api/admin/complaints/${complaintId}`).set(auth(alice.accessToken)).send({ status: 'RESOLVED', answer: 'ok' })
    expect(res.status).toBe(403)
  })

  test('админ ставит статус и ответ (200)', async () => {
    const res = await request(app).patch(`/api/admin/complaints/${complaintId}`).set(auth(admin.accessToken)).send({ status: 'IN_PROGRESS', answer: 'Кот уведомлён' })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('IN_PROGRESS')
  })

  test('после начала рассмотрения владелец не может редактировать (409)', async () => {
    const res = await request(app).patch(`/api/complaints/${complaintId}`).set(auth(alice.accessToken)).send({ title: 'Уже поздно менять' })
    expect(res.status).toBe(409)
  })

  test('несуществующая жалоба даёт 404 в едином формате', async () => {
    const res = await request(app).get('/api/complaints/99999999')
    expect(res.status).toBe(404)
    expect(res.body).toMatchObject({ success: false, error: { message: expect.any(String) } })
  })

  test('админ удаляет жалобу (200)', async () => {
    const res = await request(app).delete(`/api/complaints/${complaintId}`).set(auth(admin.accessToken))
    expect(res.status).toBe(200)
  })
})