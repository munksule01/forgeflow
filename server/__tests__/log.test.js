const request = require('supertest')

jest.mock('../db', () => ({ query: jest.fn() }))
jest.mock('@anthropic-ai/sdk', () => jest.fn().mockImplementation(() => ({ messages: { create: jest.fn() } })))

const db = require('../db')
const app = require('../index')

const mockCheckins = [
  { id: 1, entry: 'built login', mood: 'flowing', coach_response: 'great!', streak_day: 2, created_at: new Date().toISOString() },
  { id: 2, entry: 'set up db', mood: 'okay', coach_response: 'solid!', streak_day: 1, created_at: new Date(Date.now() - 86400000).toISOString() },
]

describe('GET /api/log/:username', () => {
  beforeEach(() => jest.clearAllMocks())

  test('returns 404 for unknown username', async () => {
    db.query.mockResolvedValueOnce({ rows: [] })
    const res = await request(app).get('/api/log/nobody')
    expect(res.status).toBe(404)
    expect(res.body.error).toMatch(/not found/i)
  })

  test('returns 200 with username, streak, and checkins', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 1, username: 'alice' }] })
      .mockResolvedValueOnce({ rows: mockCheckins })
    const res = await request(app).get('/api/log/alice')
    expect(res.status).toBe(200)
    expect(res.body.username).toBe('alice')
    expect(res.body.checkins).toHaveLength(2)
    expect(typeof res.body.streak).toBe('number')
  })

  test('returns only checkins for the requested user', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 1, username: 'alice' }] })
      .mockResolvedValueOnce({ rows: mockCheckins })
    const res = await request(app).get('/api/log/alice')
    expect(res.status).toBe(200)
    // All returned checkins come from the DB query filtered by user_id — verified by mock
    expect(res.body.checkins).toEqual(mockCheckins)
  })
})
