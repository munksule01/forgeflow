/**
 * Calculate the current streak for a user/project.
 * Returns the streak count to assign to the new check-in being submitted.
 *
 * @param {number} userId
 * @param {number} projectId
 * @param {object} db - mysql2 Pool
 * @returns {Promise<number>}
 */
async function calculateStreak(userId, projectId, db) {
  const result = await db.query(
    `SELECT DISTINCT DATE(created_at) AS day
     FROM checkins
     WHERE user_id = $1 AND project_id = $2
     ORDER BY day DESC`,
    [userId, projectId]
  )
  const rows = result.rows

  if (rows.length === 0) return 1

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  const days = rows.map(r => {
    const d = new Date(r.day)
    d.setUTCHours(0, 0, 0, 0)
    return d
  })

  // If already checked in today, count consecutive days from today backwards
  const mostRecent = days[0]
  const todayTime = today.getTime()
  const mostRecentTime = mostRecent.getTime()
  const oneDayMs = 86400000

  const startDay = mostRecentTime === todayTime ? today : mostRecent

  // Count consecutive days
  let streak = 0
  let expected = new Date(startDay)
  for (const day of days) {
    if (day.getTime() === expected.getTime()) {
      streak++
      expected = new Date(expected.getTime() - oneDayMs)
    } else {
      break
    }
  }

  // If most recent was yesterday, we're continuing the streak (+1 for today)
  if (mostRecentTime === todayTime - oneDayMs) {
    return streak + 1
  }

  // If most recent was today, return current streak (same day, no increment)
  if (mostRecentTime === todayTime) {
    return streak
  }

  // Streak broken
  return 1
}

module.exports = { calculateStreak }
