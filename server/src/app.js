const config = require('./config')
const path = require('path')
const express = require('express')
const swaggerUi = require('swagger-ui-express')
const openapi = require('./docs/openapi')
const errorHandler = require('./middleware/errorHandler')
const { ApiError, ok } = require('./utils')

const app = express()
app.set('trust proxy', 1)
app.use(express.json())

app.get('/api/health', (req, res) => ok(res, { status: 'ok' }))
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi))
app.use('/api/auth', require('./routes/auth'))
app.use('/api/categories', require('./routes/categories'))
app.use('/api/complaints', require('./routes/complaints'))
app.use('/api/admin', require('./routes/admin'))
app.use('/api', (req, res, next) => next(new ApiError(404, 'Маршрут не найден')))

const clientDist = path.join(__dirname, '../../client/dist')
app.use(express.static(clientDist))
app.use((req, res, next) => {
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) next(new ApiError(404, 'Страница не найдена'))
  })
})

app.use(errorHandler)
module.exports = app