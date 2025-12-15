import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import dotenv from 'dotenv'
import routes from './routes.js'

dotenv.config()

const app = express()

app.use(helmet())
app.use(compression())
app.use(cors({ origin: process.env.FRONTEND_URL || true, credentials: true }))
app.use(express.json())

app.get('/api/health', (_, res) => res.json({ status: 'ok', app: 'kamba-backend' }))
app.use('/api', routes)

const PORT = Number(process.env.PORT || 4000)
app.listen(PORT, () => console.log(`KAMBA backend running on port ${PORT}`))
