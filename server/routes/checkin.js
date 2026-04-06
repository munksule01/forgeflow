const express = require('express')
const { GoogleGenerativeAI } = require('@google/generative-ai')
const OpenAI = require('openai')
const db = require('../db')
const { calculateStreak } = require('../lib/streak')

const router = express.Router()
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
const geminiModel = genAI.getGenerativeModel({ model: 'gemini-flash-latest' })
const deepseek = new OpenAI({ 
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: 'https://api.deepseek.com'
})

const VALID_MOODS = ['stuck', 'okay', 'flowing']

const COACH_PROMPT = (brief, entry, mood) => `You are a warm, direct accountability coach for a builder.
Their Build Brief:
- Problem: ${brief.problem}
- Solution: ${brief.solution}
- MVP: ${brief.mvp}

Today's check-in:
- What they built: "${entry}"
- How they're feeling: ${mood} (stuck/okay/flowing)

Respond as their coach in 3-4 sentences:
1. Acknowledge what they built (even if small, celebrate it)
2. If stuck: give ONE concrete unblocking suggestion
3. If flowing: give ONE suggestion to keep momentum
4. End with their next micro-step for tomorrow

Keep it human, warm, and direct. No fluff.`

router.post('/', async (req, res) => {
  const { username, projectId, entry, mood } = req.body

  if (!username || typeof username !== 'string' || !username.trim()) {
    return res.status(400).json({ error: 'username is required' })
  }
  if (!projectId) {
    return res.status(400).json({ error: 'projectId is required' })
  }
  if (!entry || typeof entry !== 'string' || !entry.trim()) {
    return res.status(400).json({ error: 'entry is required and cannot be empty' })
  }
  if (!mood || !VALID_MOODS.includes(mood)) {
    return res.status(400).json({ error: 'mood must be stuck, okay, or flowing' })
  }

  try {
    // Look up user
    const userResult = await db.query('SELECT id FROM users WHERE username = $1', [username.trim()])
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' })
    }
    const userId = userResult.rows[0].id

    // Fetch project brief
    const projectResult = await db.query(
      'SELECT id, brief FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, userId]
    )
    if (projectResult.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' })
    }
    const brief = projectResult.rows[0].brief

    // Calculate streak
    const streak = await calculateStreak(userId, projectId, db)

    // Call AI (Gemini first, DeepSeek as fallback)
    let coachResponse
    try {
      // Try Gemini first
      try {
        const result = await geminiModel.generateContent(COACH_PROMPT(brief, entry.trim(), mood))
        const response = await result.response
        coachResponse = response.text()
      } catch (geminiErr) {
        console.log('Gemini failed, trying DeepSeek...', geminiErr.message)
        // Fallback to DeepSeek
        const completion = await deepseek.chat.completions.create({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: COACH_PROMPT(brief, entry.trim(), mood) }],
          temperature: 0.7,
          max_tokens: 512
        })
        coachResponse = completion.choices[0].message.content
      }
    } catch (err) {
      console.error('AI error (both providers failed):', err)
      return res.status(502).json({ error: 'AI service unavailable' })
    }

    // Save check-in
    await db.query(
      'INSERT INTO checkins (user_id, project_id, entry, mood, coach_response, streak_day) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, projectId, entry.trim(), mood, coachResponse, streak]
    )

    return res.json({ coachResponse, streak })
  } catch (err) {
    console.error('checkin error:', err)
    return res.status(500).json({ error: 'Database error' })
  }
})

module.exports = router
