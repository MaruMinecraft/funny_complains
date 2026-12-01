const config = require('./config')
const app = require('./app')

process.on('unhandledRejection', (e) => console.error('unhandledRejection', e))
process.on('uncaughtException', (e) => console.error('uncaughtException', e))

app.listen(config.port, '0.0.0.0', () => console.log(`Server on :${config.port}`))