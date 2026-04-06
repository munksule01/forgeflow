const fc = require('fast-check')
const request = require('supertest')

jest.mock('../db', () => ({ query: jest.fn() }))
jest.mock('../lib/streak', () => ({ calculateStreak: jest.fn().mockResolvedValue(1) }))
jest.mock('@anthropic-ai/sdk', () => jest.fn().mockImplementation(() => ({
  messages: { create: jest.fn().mockResolvedValue({ content: [{ text: 'coach response' }] }) },
})))

const db = require('../db')
const app = require('../index')

// Feature: forgeflow

const usernameArb = fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0 && !/[%#?/\\]/.test(s))
const entryArb = fc.string({ minLength: 1, maxLength: 200 }).filter(s => s.trim().length > 0)
const moodArb = fc.constantFrom('stuck', 'okay', 'flowing')

// Property 7: Public log returns only the requested user's check-ins
// Verified structurally: the DB query is called with the correct user_id
test('P7: log endpoint queries DB with the correct user id', async () => {
  // Feature: forgeflow, Property 7: Public log returns only the requested user's check-ins
  await fc.assert(
    fc.asyncProperty(usernameArb, async (username) => {
      db.query.mockReset()
      const userId = Math.floor(Math.random() * 1000) + 1
      db.query
        .mockResolvedValueOnce({ rows: [{ id: userId, username }] })
        .mockResolvedValueOnce({ rows: [] })
      await request(app).get(`/api/log/${username}`)
      // Second query must use the userId returned from the first query
      const secondCall = db.query.mock.calls[1]
      return secondCall && secondCall[1][0] === userId
    }),
    { numRuns: 100 }
  )
})

// Property 8: Unknown username returns 404
test('P8: unknown username returns HTTP 404', async () => {
  // Feature: forgeflow, Property 8: Public log 404 for unknown username
  await fc.assert(
    fc.asyncProperty(usernameArb, async (username) => {
      db.query.mockReset()
      db.query.mockResolvedValueOnce({ rows: [] }) // user not found
      const res = await request(app).get(`/api/log/${username}`)
      return res.status === 404
    }),
    { numRuns: 100 }
  )
})

// Property 10: Check-in round trip — stored values match submitted values
test('P10: check-in insert receives same entry, mood, userId, projectId as submitted', async () => {
  // Feature: forgeflow, Property 10: Check-in persistence round trip
  await fc.assert(
    fc.asyncProperty(
      usernameArb,
      entryArb,
      moodArb,
      fc.integer({ min: 1, max: 9999 }),
      async (username, entry, mood, projectId) => {
        db.query.mockReset()
        const userId = 42
        const brief = { problem: 'p', solution: 's', mvp: 'm' }
        db.query
          .mockResolvedValueOnce({ rows: [{ id: userId }] })
          .mockResolvedValueOnce({ rows: [{ id: projectId, brief }] })
          .mockResolvedValueOnce({ rows: [] }) // insert checkin

        await request(app).post('/api/checkin').send({ username, projectId, entry, mood })

        const insertCall = db.query.mock.calls[2]
        if (!insertCall) return false
        const [, params] = insertCall
        return (
          params[0] === userId &&
          params[1] === projectId &&
          params[2] === entry.trim() &&
          params[3] === mood
        )
      }
    ),
    { numRuns: 100 }
  )
})

// Property 11: FK integrity — DB rejects insert with non-existent user_id
// This is enforced at the DB level; we verify the route correctly propagates DB errors as 500
test('P11: DB FK violation on project insert surfaces as 500', async () => {
  // Feature: forgeflow, Property 11: Project-user FK integrity
  await fc.assert(
    fc.asyncProperty(usernameArb, entryArb, async (username, idea) => {
      db.query.mockReset()
      db.query
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // upsert user ok
        .mockRejectedValueOnce(Object.assign(new Error('FK violation'), { code: '23503' })) // project insert fails FK
      const res = await request(app).post('/api/forge').send({ username, idea })
      return res.status === 500 || res.status === 502
    }),
    { numRuns: 100 }
  )
})
