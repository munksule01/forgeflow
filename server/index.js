require('dotenv').config()
const express = require('express')
const cors = require('cors')
const fs = require('fs')
const path = require('path')
const pool = require('./db')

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

// Initialize database schema
async function initializeDatabase() {
  try {
    const schemaPath = path.join(__dirname, 'db', 'schema-mysql.sql')
    const schema = fs.readFileSync(schemaPath, 'utf8')
    
    // Execute schema - split by statements and filter empty ones
    const statements = schema.split(';').filter(stmt => stmt.trim())
    for (const statement of statements) {
      await pool.query(statement)
    }
    
    console.log('✓ Database schema initialized')
  } catch (error) {
    console.error('✗ Database initialization error:', error.message)
    // Continue anyway - schema might already exist
  }
}

if (require.main === module) {
  initializeDatabase().then(() => {
    app.listen(PORT, () => {
      console.log(`ForgeFlow API running on port ${PORT}`)
    })
  }).catch(error => {
    console.error('Failed to start server:', error)
    process.exit(1)
  })
}

module.exports = app
