import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForge } from '../context/ForgeContext'
import StreakTracker from './StreakTracker'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'
const MOODS = ['stuck', 'okay', 'flowing']

export default function DailyCheckin() {
  const navigate = useNavigate()
  const { username, projectId } = useForge()
  const [entry, setEntry] = useState('')
  const [mood, setMood] = useState(null)
  const [coachResponse, setCoachResponse] = useState(null)
  const [streak, setStreak] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!entry.trim()) return setError('Entry cannot be empty.')
    if (!mood) return setError('Please select a mood.')

    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, projectId, entry: entry.trim(), mood }),
      })
      const data = await res.json()
      if (!res.ok) return setError(data.error || 'Something went wrong.')
      setCoachResponse(data.coachResponse)
      setStreak(data.streak)
      setEntry('')
      setMood(null)
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const moodColors = { stuck: 'border-red-500 text-red-400', okay: 'border-yellow-500 text-yellow-400', flowing: 'border-green-500 text-green-400' }

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-black text-white mb-2">⚡ Daily Check-In</h1>
            <p className="text-zinc-400">Log what you built. Get coached.</p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="text-zinc-400 hover:text-white transition-colors"
          >
            ← Home
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <textarea
            placeholder="What did you build today? (even tiny wins count)"
            value={entry}
            onChange={e => setEntry(e.target.value)}
            rows={5}
            className="bg-zinc-900 border border-zinc-700 text-white rounded-lg px-4 py-3 resize-none focus:outline-none focus:border-amber-500"
          />

          <div>
            <p className="text-zinc-400 text-sm mb-2">How are you feeling?</p>
            <div className="flex gap-3">
              {MOODS.map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`flex-1 py-2 rounded-lg border font-mono text-sm capitalize transition-colors ${
                    mood === m
                      ? moodColors[m] + ' bg-zinc-800'
                      : 'border-zinc-700 text-zinc-500 hover:border-zinc-500'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-bold text-lg px-6 py-3 rounded-lg transition-colors"
          >
            {loading ? 'Submitting...' : 'Submit Check-In'}
          </button>
        </form>

        {coachResponse && (
          <div className="mt-8 flex flex-col gap-4">
            <StreakTracker streak={streak} />
            <div className="border border-amber-500/30 bg-amber-500/5 rounded-lg p-5">
              <p className="text-amber-400 text-xs uppercase tracking-widest mb-2">Coach Response</p>
              <p className="text-zinc-200 leading-relaxed">{coachResponse}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
