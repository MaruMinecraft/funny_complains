const Redis = require('ioredis')
const config = require('./config')

const redis = new Redis(config.redisUrl)
redis.on('error', (e) => console.error('Redis:', e.message))

const key = (userId, jti) => `refresh:${userId}:${jti}`

module.exports = {
  saveRefresh: (userId, jti, ttl) => redis.set(key(userId, jti), '1', 'EX', ttl),
  hasRefresh: async (userId, jti) => (await redis.exists(key(userId, jti))) === 1,
  deleteRefresh: (userId, jti) => redis.del(key(userId, jti)),
}