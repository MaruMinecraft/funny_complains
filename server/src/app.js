const path = require('path')
const express = require('express')
const session = require('express-session')
const { loadUser } = require('./middleware/auth')

const app = express()
app.set('trust proxy', 1)
app.use(express.json())

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
}))
app.use(loadUser)

app.use('/api/auth', require('./routes/auth'))
app.use('/api/categories', require('./routes/categories'))
app.use('/api/complaints', require('./routes/complaints'))
app.use('/api/admin', require('./routes/admin'))
app.use('/api', (req, res) => res.status(404).json({ error: 'Маршрут не найден' }))

const clientDist = path.join(__dirname, '../../client/dist')
app.use(express.static(clientDist))
app.use((req, res) => res.sendFile(path.join(clientDist, 'index.html')))

app.use((err, req, res, next) => {
  if (err.code === 'P2025') return res.status(404).json({ error: 'Не найдено' })
  if (err.code === 'P2002') return res.status(409).json({ error: 'Такая запись уже существует' })
  if (!err.status) console.error(err)
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Ошибка сервера' })
})

module.exports = app