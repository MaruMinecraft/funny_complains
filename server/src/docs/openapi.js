const ref = (n) => ({ $ref: `#/components/schemas/${n}` })
const json = (schema) => ({ 'application/json': { schema } })
const resp = (description, schema) => ({ description, content: json(schema) })
const one = (n) => ({ type: 'object', properties: { success: { type: 'boolean', example: true }, data: ref(n) } })
const many = (n) => ({
  type: 'object',
  properties: { success: { type: 'boolean', example: true }, data: { type: 'array', items: ref(n) }, meta: ref('Meta') },
})
const empty = { type: 'object', properties: { success: { type: 'boolean', example: true }, data: { nullable: true, example: null } } }
const E = (d) => resp(d, ref('Error'))
const body = (n) => ({ required: true, content: json(ref(n)) })
const secured = [{ bearerAuth: [] }]
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 1 } }
const q = (name, schema, description) => ({ name, in: 'query', schema, description })
const paging = [
  q('page', { type: 'integer', minimum: 1, default: 1 }, 'Номер страницы'),
  q('limit', { type: 'integer', minimum: 1, maximum: 50, default: 10 }, 'Размер страницы'),
]
const statusEnum = { type: 'string', enum: ['NEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'] }
const r400 = E('Ошибка валидации')
const r401 = E('Нет токена или он недействителен')
const r403 = E('Недостаточно прав или чужой ресурс')
const r404 = E('Не найдено')
const r409 = E('Конфликт')

module.exports = {
  openapi: '3.0.3',
  info: { title: 'Бюро нелепых жалоб API', version: '1.0.0', description: 'REST API сервиса жалоб' },
  servers: [{ url: '/' }],
  tags: [{ name: 'System' }, { name: 'Auth' }, { name: 'Categories' }, { name: 'Complaints' }, { name: 'Admin' }],
  paths: {
    '/api/health': { get: { tags: ['System'], summary: 'Проверка работоспособности', responses: { 200: resp('OK', empty) } } },

    '/api/auth/register': { post: { tags: ['Auth'], summary: 'Регистрация', requestBody: body('RegisterInput'),
      responses: { 201: resp('Пользователь создан', one('AuthResult')), 400: r400, 409: r409 } } },
    '/api/auth/login': { post: { tags: ['Auth'], summary: 'Вход', requestBody: body('LoginInput'),
      responses: { 200: resp('Успешный вход', one('AuthResult')), 400: r400, 401: r401 } } },
    '/api/auth/refresh': { post: { tags: ['Auth'], summary: 'Обновление пары токенов', requestBody: body('RefreshInput'),
      responses: { 200: resp('Новая пара токенов', one('Tokens')), 400: r400, 401: r401 } } },
    '/api/auth/logout': { post: { tags: ['Auth'], summary: 'Выход (отзыв refresh-токена)', requestBody: body('RefreshInput'),
      responses: { 200: resp('Готово', empty), 400: r400 } } },
    '/api/auth/me': { get: { tags: ['Auth'], summary: 'Текущий пользователь', security: secured,
      responses: { 200: resp('Профиль', one('User')), 401: r401 } } },

    '/api/categories': {
      get: { tags: ['Categories'], summary: 'Список категорий',
        parameters: [q('search', { type: 'string' }, 'Поиск по названию'), ...paging],
        responses: { 200: resp('Список', many('Category')), 400: r400 } },
      post: { tags: ['Categories'], summary: 'Создать категорию (ADMIN)', security: secured, requestBody: body('CategoryInput'),
        responses: { 201: resp('Создана', one('Category')), 400: r400, 401: r401, 403: r403, 409: r409 } },
    },
    '/api/categories/{id}': {
      get: { tags: ['Categories'], summary: 'Получить категорию', parameters: [idParam],
        responses: { 200: resp('Категория', one('Category')), 400: r400, 404: r404 } },
      patch: { tags: ['Categories'], summary: 'Изменить категорию (ADMIN)', security: secured, parameters: [idParam], requestBody: body('CategoryInput'),
        responses: { 200: resp('Обновлена', one('Category')), 400: r400, 401: r401, 403: r403, 404: r404, 409: r409 } },
      delete: { tags: ['Categories'], summary: 'Удалить категорию (ADMIN)', security: secured, parameters: [idParam],
        responses: { 200: resp('Удалена', empty), 401: r401, 403: r403, 404: r404, 409: r409 } },
    },

    '/api/complaints': {
      get: { tags: ['Complaints'], summary: 'Лента жалоб с фильтрами и пагинацией',
        parameters: [
          q('categoryId', { type: 'integer' }, 'Фильтр по категории'),
          q('status', statusEnum, 'Фильтр по статусу'),
          q('search', { type: 'string' }, 'Поиск по заголовку'),
          q('order', { type: 'string', enum: ['asc', 'desc'], default: 'desc' }, 'Сортировка по дате'),
          ...paging,
        ],
        responses: { 200: resp('Список', many('Complaint')), 400: r400 } },
      post: { tags: ['Complaints'], summary: 'Создать жалобу', security: secured, requestBody: body('ComplaintInput'),
        responses: { 201: resp('Создана', one('Complaint')), 400: r400, 401: r401 } },
    },
    '/api/complaints/mine': {
      get: { tags: ['Complaints'], summary: 'Мои жалобы', security: secured,
        parameters: [q('status', statusEnum, 'Фильтр по статусу'), ...paging],
        responses: { 200: resp('Список', many('Complaint')), 400: r400, 401: r401 } },
    },
    '/api/complaints/{id}': {
      get: { tags: ['Complaints'], summary: 'Получить жалобу', parameters: [idParam],
        responses: { 200: resp('Жалоба', one('Complaint')), 400: r400, 404: r404 } },
      patch: { tags: ['Complaints'], summary: 'Изменить свою жалобу (только статус NEW)', security: secured, parameters: [idParam], requestBody: body('ComplaintUpdate'),
        responses: { 200: resp('Обновлена', one('Complaint')), 400: r400, 401: r401, 403: r403, 404: r404, 409: r409 } },
      delete: { tags: ['Complaints'], summary: 'Удалить жалобу (владелец при NEW или ADMIN)', security: secured, parameters: [idParam],
        responses: { 200: resp('Удалена', empty), 401: r401, 403: r403, 404: r404, 409: r409 } },
    },
    '/api/admin/complaints/{id}': {
      patch: { tags: ['Admin'], summary: 'Изменить статус и ответ (ADMIN)', security: secured, parameters: [idParam], requestBody: body('AdminComplaintUpdate'),
        responses: { 200: resp('Обновлена', one('Complaint')), 400: r400, 401: r401, 403: r403, 404: r404 } },
    },
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      User: { type: 'object', properties: {
        id: { type: 'integer' }, name: { type: 'string' }, email: { type: 'string', format: 'email' },
        role: { type: 'string', enum: ['USER', 'ADMIN'] }, createdAt: { type: 'string', format: 'date-time' } } },
      Category: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string', example: 'Соседи' } } },
      CategoryInput: { type: 'object', required: ['name'], properties: { name: { type: 'string', minLength: 2, maxLength: 50 } } },
      Complaint: { type: 'object', properties: {
        id: { type: 'integer' }, title: { type: 'string' }, description: { type: 'string' }, status: statusEnum,
        answer: { type: 'string', nullable: true }, authorId: { type: 'integer' }, categoryId: { type: 'integer' },
        category: ref('Category'), author: { type: 'object', properties: { name: { type: 'string' } } },
        createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
      ComplaintInput: { type: 'object', required: ['title', 'description', 'categoryId'], properties: {
        title: { type: 'string', minLength: 5, maxLength: 100 }, description: { type: 'string', minLength: 10, maxLength: 2000 },
        categoryId: { type: 'integer' } } },
      ComplaintUpdate: { type: 'object', properties: {
        title: { type: 'string', minLength: 5, maxLength: 100 }, description: { type: 'string', minLength: 10, maxLength: 2000 },
        categoryId: { type: 'integer' } } },
      AdminComplaintUpdate: { type: 'object', properties: { status: statusEnum, answer: { type: 'string', maxLength: 1000 } } },
      RegisterInput: { type: 'object', required: ['name', 'email', 'password'], properties: {
        name: { type: 'string' }, email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 6 } } },
      LoginInput: { type: 'object', required: ['email', 'password'], properties: {
        email: { type: 'string', format: 'email' }, password: { type: 'string' } } },
      RefreshInput: { type: 'object', required: ['refreshToken'], properties: { refreshToken: { type: 'string' } } },
      Tokens: { type: 'object', properties: { accessToken: { type: 'string' }, refreshToken: { type: 'string' } } },
      AuthResult: { type: 'object', properties: { user: ref('User'), accessToken: { type: 'string' }, refreshToken: { type: 'string' } } },
      Meta: { type: 'object', properties: {
        page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, pages: { type: 'integer' } } },
      Error: { type: 'object', properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'object', properties: {
          message: { type: 'string' },
          details: { type: 'array', items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } } } } } } },
    },
  },
}