const { calculateStreak } = require('../lib/streak')

function makeDb(days) {
  // days: array of Date objects representing past check-in dates
  return {
    query: async () => ({
      rows: days.map(d => ({ day: d.toISOString().split('T')[0] })),
    }),
  }
}

function daysAgo(n) {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  d.setUTCDate(d.getUTCDate() - n)
  return d
}

describe('calculateStreak', () => {
  test('returns 1 when no prior check-ins', async () => {
    const db = makeDb([])
    expect(await calculateStreak(1, 1, db)).toBe(1)
  })

  test('returns 1 when first check-in today', async () => {
    const db = makeDb([daysAgo(0)])
    expect(await calculateStreak(1, 1, db)).toBe(1)
  })

  test('continues streak when last check-in was yesterday', async () => {
    const db = makeDb([daysAgo(1)])
    expect(await calculateStreak(1, 1, db)).toBe(2)
  })

  test('continues multi-day streak', async () => {
    const db = makeDb([daysAgo(1), daysAgo(2), daysAgo(3)])
    expect(await calculateStreak(1, 1, db)).toBe(4)
  })

  test('does not increment streak on same day (already checked in today)', async () => {
    const db = makeDb([daysAgo(0), daysAgo(1), daysAgo(2)])
    expect(await calculateStreak(1, 1, db)).toBe(3)
  })

  test('resets to 1 when last check-in was 2+ days ago', async () => {
    const db = makeDb([daysAgo(2)])
    expect(await calculateStreak(1, 1, db)).toBe(1)
  })

  test('resets to 1 when streak has a gap', async () => {
    // checked in 1 day ago and 3 days ago (gap on day 2)
    const db = makeDb([daysAgo(1), daysAgo(3)])
    expect(await calculateStreak(1, 1, db)).toBe(2)
  })
})
