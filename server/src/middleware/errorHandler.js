const { ApiError } = require('../utils')

module.exports = (err, req, res, next) => {
  let status = 500
  let message = 'Внутренняя ошибка сервера'
  let details

  if (err instanceof ApiError) {
    ;({ status, message, details } = err)
  } else if (err.type === 'entity.parse.failed') {
    status = 400; message = 'Некорректный JSON в теле запроса'
  } else if (err.name === 'TokenExpiredError') {
    status = 401; message = 'Срок действия токена истёк'
  } else if (err.name === 'JsonWebTokenError') {
    status = 401; message = 'Недействительный токен'
  } else if (err.code === 'P2002') {
    status = 409; message = 'Такая запись уже существует'
  } else if (err.code === 'P2003') {
    status = 409; message = 'Есть связанные записи'
  } else if (err.code === 'P2025') {
    status = 404; message = 'Запись не найдена'
  } else if (err.status && err.status < 500) {
    status = err.status; message = err.message
  }

  if (status === 500) console.error(err)
  res.status(status).json({ success: false, error: { message, ...(details ? { details } : {}) } })
}