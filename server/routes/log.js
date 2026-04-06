const express = require('express')
const db = require('../db')

const router = express.Router()

/**
 * Calculate current streak from an array of check-in rows (ordered by created_at DESC).
 * Used for the public log view.
 */
function calculateStreakFromRows(rows) {
  if (rows.length === 0) return 0

  const oneDayMs = 86400000
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  // Get unique days descending
  const seen = new Set()
  const days = []
  for (const row of rows) {
    const d = new Date(row.created_at)
    d.setUTCHours(0, 0, 0, 0)
    const key = d.getTime()
    if (!seen.has(key)) {
      seen.add(key)
      days.push(d)
    }
  }

  const mostRecent = days[0]
  // If most recent check-in is older than yesterday, streak is 0
  if (mostRecent.getTime() < today.getTime() - oneDayMs) return 0

  let streak = 0
  let expected = mostRecent.getTime() === today.getTime() ? today : mostRecent
  for (const day of days) {
    if (day.getTime() === expected.getTime()) {
      streak++
      expected = new Date(expected.getTime() - oneDayMs)
    } else {
      break
    }
  }

  return streak
}

router.get('/:username', async (req, res) => {
  const { username } = req.params

  try {
    const userResult = await db.query('SELECT id, username FROM users WHERE username = $1', [username])
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' })
    }
    const user = userResult.rows[0]

    const checkinsResult = await db.query(
      `SELECT id, entry, mood, coach_response, streak_day, created_at
       FROM checkins
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [user.id]
    )

    const checkins = checkinsResult.rows
    const streak = calculateStreakFromRows(checkins)

    return res.json({ username: user.username, streak, checkins })
  } catch (err) {
    console.error('log error:', err)
    return res.status(500).json({ error: 'Database error' })
  }
})

module.exports = router
