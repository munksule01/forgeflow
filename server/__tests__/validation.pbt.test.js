const fc = require('fast-check')
const request = require('supertest')

jest.mock('../db', () => ({ query: jest.fn() }))
jest.mock('../lib/streak', () => ({ calculateStreak: jest.fn().mockResolvedValue(1) }))
jest.mock('@anthropic-ai/sdk', () => jest.fn().mockImplementation(() => ({
  messages: { create: jest.fn() },
})))

const db = require('../db')
const app = require('../index')

// Feature: forgeflow

const whitespaceArb = fc.stringOf(fc.constantFrom(' ', '\t', '\n'), { minLength: 0, maxLength: 20 })

// Property 2: Whitespace-only idea is rejected, DB unchanged
test('P2: whitespace-only idea is rejected before hitting DB', async () => {
  // Feature: forgeflow, Property 2: Empty and whitespace idea rejection
  await fc.assert(
    fc.asyncProperty(whitespaceArb, async (idea) => {
      db.query.mockClear()
      const res = await request(app).post('/api/forge').send({ username: 'alice', idea })
      return res.status === 400 && db.query.mock.calls.length === 0
    }),
    { numRuns: 100 }
  )
})

// Property 3: Whitespace-only check-in entry is rejected, DB unchanged
test('P3: whitespace-only check-in entry is rejected before hitting DB', async () => {
  // Feature: forgeflow, Property 3: Empty check-in entry rejection
  await fc.assert(
    fc.asyncProperty(whitespaceArb, async (entry) => {
      db.query.mockClear()
      const res = await request(app).post('/api/checkin').send({
        username: 'alice', projectId: 1, entry, mood: 'okay',
      })
      return res.status === 400 && db.query.mock.calls.length === 0
    }),
    { numRuns: 100 }
  )
})

// Property 9: Invalid mood values are rejected with 400, DB unchanged
test('P9: invalid mood values are rejected with HTTP 400', async () => {
  // Feature: forgeflow, Property 9: Mood validation — only valid values accepted
  const validMoods = new Set(['stuck', 'okay', 'flowing'])
  await fc.assert(
    fc.asyncProperty(
      fc.string({ minLength: 1, maxLength: 20 }).filter(s => !validMoods.has(s)),
      async (mood) => {
        db.query.mockClear()
        const res = await request(app).post('/api/checkin').send({
          username: 'alice', projectId: 1, entry: 'built something', mood,
        })
        return res.status === 400 && db.query.mock.calls.length === 0
      }
    ),
    { numRuns: 100 }
  )
})
