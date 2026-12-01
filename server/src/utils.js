class ApiError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

const ok = (res, data, status = 200, meta) =>
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) })

function validate(schema, data) {
  const { value, error } = schema.validate(data, { abortEarly: false, stripUnknown: true })
  if (error) {
    throw new ApiError(400, 'Ошибка валидации', error.details.map((d) => ({
      field: d.path.join('.'), message: d.message,
    })))
  }
  return value
}

function parseId(raw) {
  const id = Number(raw)
  if (!Number.isInteger(id) || id < 1) throw new ApiError(400, 'Некорректный идентификатор')
  return id
}

const pageMeta = (page, limit, total) => ({
  page, limit, total, pages: Math.max(1, Math.ceil(total / limit)),
})

module.exports = { ApiError, ok, validate, parseId, pageMeta }