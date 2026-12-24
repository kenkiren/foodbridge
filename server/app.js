import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import prisma from './src/config/db.js'

const app = express()

app.use(helmet())
app.use(morgan('dev'))
app.use(express.json())

app.get('/api/health', (_request, response) => {
  response.json({ success: true, message: 'FoodBridge API is healthy' })
})

app.get('/api/health/db', async (_request, response) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    response.json({ success: true, message: 'Database connection is healthy' })
  } catch (_error) {
    response.status(503).json({
      success: false,
      message: 'Database connection is unavailable',
    })
  }
})

export default app
