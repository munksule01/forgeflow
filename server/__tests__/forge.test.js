const request = require('supertest')

// Mock db and anthropic before requiring app
jest.mock('../db', () => ({
  query: jest.fn(),
}))
const mockCreate = jest.fn()
jest.mock('@anthropic-ai/sdk', () => {
  return jest.fn().mockImplementation(() => ({
    messages: { create: mockCreate },
  }))
})

const db = require('../db')
const app = require('../index')

const validBrief = {
  problem: 'Builders lack structure',
  solution: 'ForgeFlow provides it.',
  gaps: ['gap1', 'gap2'],
  mvp: 'Basic forge + checkin',
  first_steps: ['step1', 'step2', 'step3'],
  encouragement: 'You got this!',
}

describe('POST /api/forge', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // upsert user
      .mockResolvedValueOnce({ rows: [{ id: 42 }] }) // insert project
    mockCreate.mockResolvedValue({
      content: [{ text: JSON.stringify(validBrief) }],
    })
  })

  test('returns 400 when idea is missing', async () => {
    const res = await request(app).post('/api/forge').send({ username: 'alice' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/idea/i)
  })

  test('returns 400 when idea is whitespace only', async () => {
    const res = await request(app).post('/api/forge').send({ username: 'alice', idea: '   ' })
    expect(res.status).toBe(400)
  })

  test('returns 400 when username is missing', async () => {
    const res = await request(app).post('/api/forge').send({ idea: 'my idea' })
    expect(res.status).toBe(400)
  })

  test('returns 200 with projectId and brief on success', async () => {
    const res = await request(app).post('/api/forge').send({ username: 'alice', idea: 'my idea' })
    expect(res.status).toBe(200)
    expect(res.body.projectId).toBe(42)
    expect(res.body.brief).toMatchObject(validBrief)
  })

  test('returns 502 when Claude throws', async () => {
    mockCreate.mockRejectedValue(new Error('API down'))
    const res = await request(app).post('/api/forge').send({ username: 'alice', idea: 'my idea' })
    expect(res.status).toBe(502)
  })
})
