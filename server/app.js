import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'

const app = express()

app.use(helmet())
app.use(morgan('dev'))
app.use(express.json())

app.get('/api/health', (_request, response) => {
  response.json({ success: true, message: 'FoodBridge API is healthy' })
})

export default app
