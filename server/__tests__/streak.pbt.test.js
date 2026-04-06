const fc = require('fast-check')
const { calculateStreak } = require('../lib/streak')

// Feature: forgeflow

function makeDbFromDays(days) {
  // days: array of Date objects (already checked-in days, NOT including today's new submission)
  const sorted = [...days].sort((a, b) => b - a)
  return {
    query: async () => ({
      rows: sorted.map(d => {
        const copy = new Date(d)
        copy.setUTCHours(0, 0, 0, 0)
        return { day: copy.toISOString().split('T')[0] }
      }),
    }),
  }
}

function utcDay(offsetDays) {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  d.setUTCDate(d.getUTCDate() + offsetDays)
  return d
}

// Property 4: Streak monotonically increases on new days
// For a sequence of consecutive past days (no gaps), each new submission increments streak by 1
test('P4: streak increments by 1 for each consecutive new day', async () => {
  // Feature: forgeflow, Property 4: Streak monotonically increases on new days
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 1, max: 30 }),
      async (n) => {
        // n consecutive days ending yesterday
        const days = Array.from({ length: n }, (_, i) => utcDay(-(i + 1)))
        const db = makeDbFromDays(days)
        const streak = await calculateStreak(1, 1, db)
        return streak === n + 1
      }
    ),
    { numRuns: 100 }
  )
})

// Property 5: Same-day check-ins do not increment streak
test('P5: submitting again today does not increment streak', async () => {
  // Feature: forgeflow, Property 5: Same-day check-ins do not increment streak
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 1, max: 20 }),
      async (n) => {
        // n consecutive days ending today (already checked in today)
        const days = Array.from({ length: n }, (_, i) => utcDay(-i))
        const db = makeDbFromDays(days)
        const streak = await calculateStreak(1, 1, db)
        return streak === n
      }
    ),
    { numRuns: 100 }
  )
})

// Property 6: Streak resets to 1 after a missed day
test('P6: streak resets to 1 when last check-in was 2+ days ago', async () => {
  // Feature: forgeflow, Property 6: Streak resets after a missed day
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 2, max: 30 }),
      fc.integer({ min: 1, max: 10 }),
      async (gapDays, priorStreak) => {
        // Last check-in was gapDays ago (gap > 1 means streak broken)
        const days = Array.from({ length: priorStreak }, (_, i) => utcDay(-(gapDays + i)))
        const db = makeDbFromDays(days)
        const streak = await calculateStreak(1, 1, db)
        return streak === 1
      }
    ),
    { numRuns: 100 }
  )
})
