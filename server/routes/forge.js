const express = require('express')
const { GoogleGenerativeAI } = require('@google/generative-ai')
const OpenAI = require('openai')
const db = require('../db')

const router = express.Router()
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
const geminiModel = genAI.getGenerativeModel({ model: 'gemini-flash-latest' })
const deepseek = new OpenAI({ 
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: 'https://api.deepseek.com'
})

const REQUIRED_FIELDS = ['summary', 'strengths', 'weaknesses', 'risks', 'improvements', 'execution_plan', 'verdict']

const FORGE_PROMPT = (idea, mode = 'standard') => `You are ForgeFlow — a ruthless startup advisor, product strategist, and execution coach.
Your task is to **analyze a user-submitted idea** and return actionable insights.

---
INPUT:
Mode: ${mode}  # light | standard | brutal
User Idea: ${idea}

---
INSTRUCTIONS:
1. Analyze the idea critically:
   - Identify unclear or missing details
   - Highlight assumptions that could fail
   - Check if it solves a real problem
   - Determine practical risks (market, technical, execution, adoption)

2. Generate actionable improvements

3. Produce step-by-step execution plan (concrete steps only)

---
OUTPUT FORMAT (STRICT JSON ONLY):
{
  "summary": "1-2 sentence clear description of the idea",
  "strengths": [
    "Specific advantage 1",
    "Specific advantage 2"
  ],
  "weaknesses": [
    "Concrete flaw or missing detail",
    "Another real issue"
  ],
  "risks": [
    "Practical real-world risk 1",
    "Practical real-world risk 2"
  ],
  "improvements": [
    "Specific actionable improvement 1",
    "Specific actionable improvement 2"
  ],
  "execution_plan": [
    "Step 1: concrete action",
    "Step 2: next concrete action",
    "Step 3: next..."
  ],
  "verdict": "strong | average | weak"
}

---
RULES:
- Output must be valid JSON; no extra text
- Be specific and practical; avoid generic phrases
- Do not repeat points across sections
- Focus on real-world viability
- If the idea is weak, clearly mark verdict as "weak"

---
Tone based on Mode:
- light → constructive, encouraging
- standard → analytical, balanced
- brutal → harsh, direct, critical`

router.post('/', async (req, res) => {
  const { username, idea } = req.body

  if (!username || typeof username !== 'string' || !username.trim()) {
    return res.status(400).json({ error: 'username is required' })
  }
  if (!idea || typeof idea !== 'string' || !idea.trim()) {
    return res.status(400).json({ error: 'idea is required and cannot be empty' })
  }

  try {
    // Upsert user (PostgreSQL)
    const userResult = await db.query(
      `INSERT INTO users (username) VALUES ($1)
       ON CONFLICT (username) DO UPDATE SET username = EXCLUDED.username
       RETURNING id`,
      [username.trim()]
    )
    const userId = userResult.rows[0].id

    // Call AI (Gemini first, DeepSeek as fallback)
    let brief
    try {
      // Try Gemini first
      try {
        const result = await geminiModel.generateContent(FORGE_PROMPT(idea.trim()))
        const response = await result.response
        const text = response.text()
        // Extract JSON from markdown code blocks if present
        const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/```\s*([\s\S]*?)\s*```/)
        const jsonText = jsonMatch ? jsonMatch[1] : text
        brief = JSON.parse(jsonText)
      } catch (geminiErr) {
        console.log('Gemini failed, trying DeepSeek...', geminiErr.message)
        // Fallback to DeepSeek
        const completion = await deepseek.chat.completions.create({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: FORGE_PROMPT(idea.trim()) }],
          temperature: 0.7,
          max_tokens: 1024
        })
        const text = completion.choices[0].message.content
        const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/```\s*([\s\S]*?)\s*```/)
        const jsonText = jsonMatch ? jsonMatch[1] : text
        brief = JSON.parse(jsonText)
      }
    } catch (err) {
      console.error('AI error (both providers failed):', err)
      return res.status(502).json({ error: 'AI service unavailable or returned invalid response' })
    }

    // Validate brief fields
    for (const field of REQUIRED_FIELDS) {
      if (!brief[field]) {
        return res.status(502).json({ error: 'Invalid AI response format' })
      }
    }

    // Save project
    const projectResult = await db.query(
      'INSERT INTO projects (user_id, brief) VALUES ($1, $2) RETURNING id',
      [userId, JSON.stringify(brief)]
    )
    const projectId = projectResult.rows[0].id

    return res.json({ projectId, brief })
  } catch (err) {
    console.error('forge error:', err)
    return res.status(500).json({ error: 'Database error' })
  }
})

module.exports = router
