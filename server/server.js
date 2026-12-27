import 'dotenv/config'
import { assertEnvironment } from './src/config/env.js'
import app from './app.js'

assertEnvironment()
const port = process.env.PORT || 5000

app.listen(port, () => {
  console.log(`FoodBridge API listening on port ${port}`)
})
