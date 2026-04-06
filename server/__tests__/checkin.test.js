const request = require('supertest')

jest.mock('../db', () => ({ query: jest.fn() }))
jest.mock('../lib/streak', () => ({ calculateStreak: jest.fn().mockResolvedValue(3) }))
const mockCreate = jest.fn()
jest.mock('@anthropic-ai/sdk', () => {
  return jest.fn().mockImplementation(() => ({
    messages: { create: mockCreate },
  }))
})

const db = require('../db')
const app = require('../index')

const mockBrief = { problem: 'p', solution: 's', mvp: 'm' }

describe('POST /api/checkin', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })                    // find user
      .mockResolvedValueOnce({ rows: [{ id: 10, brief: mockBrief }] }) // find project
      .mockResolvedValueOnce({ rows: [] })                              // insert checkin
    mockCreate.mockResolvedValue({
      content: [{ text: 'Great work today!' }],
    })
  })

  test('returns 400 when entry is empty', async () => {
    const res = await request(app).post('/api/checkin').send({ username: 'alice', projectId: 10, entry: '', mood: 'okay' })
    expect(res.status).toBe(400)
  })

  test('returns 400 when mood is invalid', async () => {
    const res = await request(app).post('/api/checkin').send({ username: 'alice', projectId: 10, entry: 'built stuff', mood: 'happy' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/mood/i)
  })

  test('returns 400 when mood is missing', async () => {
    const res = await request(app).post('/api/checkin').send({ username: 'alice', projectId: 10, entry: 'built stuff' })
    expect(res.status).toBe(400)
  })

  test('returns 200 with coachResponse and streak on success', async () => {
    const res = await request(app).post('/api/checkin').send({ username: 'alice', projectId: 10, entry: 'built stuff', mood: 'flowing' })
    expect(res.status).toBe(200)
    expect(res.body.coachResponse).toBe('Great work today!')
    expect(res.body.streak).toBe(3)
  })

  test('returns 404 when user not found', async () => {
    db.query.mockReset()
    db.query.mockResolvedValueOnce({ rows: [] }) // user not found
    const res = await request(app).post('/api/checkin').send({ username: 'ghost', projectId: 10, entry: 'built stuff', mood: 'okay' })
    expect(res.status).toBe(404)
  })
})
