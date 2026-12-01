function validate(schema, data) {
  const { value, error } = schema.validate(data, { abortEarly: false, stripUnknown: true })
  if (error) {
    const err = new Error(error.details.map((d) => d.message).join('; '))
    err.status = 400
    throw err
  }
  return value
}

function parseId(raw) {
  const id = Number(raw)
  if (!Number.isInteger(id) || id < 1) {
    const err = new Error('Некорректный номер')
    err.status = 400
    throw err
  }
  return id
}

module.exports = { validate, parseId }