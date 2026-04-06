require('dotenv').config()
const express = require('express')
const cors = require('cors')

const forgeRouter = require('./routes/forge')
const checkinRouter = require('./routes/checkin')
const logRouter = require('./routes/log')

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({ origin: process.env.CLIENT_URL }))
app.use(express.json())

app.use('/api/forge', forgeRouter)
app.use('/api/checkin', checkinRouter)
app.use('/api/log', logRouter)

app.get('/health', (req, res) => res.json({ status: 'ok' }))

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`ForgeFlow API running on port ${PORT}`)
  })
}

module.exports = app
