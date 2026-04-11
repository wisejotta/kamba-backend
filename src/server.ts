import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import dotenv from 'dotenv'
import routes from './routes.js'
import { prisma } from './config/prisma.js'
import { errorHandler, notFoundHandler } from './middleware/error-handler.js'
import { requestLogger } from './middleware/request-logger.js'

dotenv.config()

const app = express()

app.use(helmet())
app.use(compression())
app.use(cors({ origin: true, credentials: true }))
app.use(express.json())
app.use(requestLogger)

app.get('/api/health', (_, res) =>
  res.json({ status: 'ok', app: 'kamba-backend' })
)

app.get('/api/health/db', async (_, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    return res.json({ status: 'ok', database: 'reachable' })
  } catch {
    return res.status(503).json({ status: 'degraded', database: 'unreachable' })
  }
})

app.use('/api', routes)
app.use(notFoundHandler)
app.use(errorHandler)

const PORT = Number(process.env.PORT || 3000)
app.listen(PORT, () => {
  console.log(`KAMBA backend running on port ${PORT}`)
})
