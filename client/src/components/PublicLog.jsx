import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import StreakTracker from './StreakTracker'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

const moodBadge = {
  stuck: 'bg-red-900/50 text-red-400',
  okay: 'bg-yellow-900/50 text-yellow-400',
  flowing: 'bg-green-900/50 text-green-400',
}

export default function PublicLog() {
  const { username } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/log/${username}`)
      .then(res => {
        if (!res.ok) return res.json().then(d => { throw new Error(d.error) })
        return res.json()
      })
      .then(setData)
      .catch(err => setError(err.message))
  }, [username])

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <p className="text-red-400">{error}</p>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <p className="text-zinc-500">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-black text-white mb-1">
          🔥 {data.username}
        </h1>
        <p className="text-zinc-500 mb-6">Build log</p>

        <div className="mb-8">
          <StreakTracker streak={data.streak} />
        </div>

        {data.checkins.length === 0 ? (
          <p className="text-zinc-600">No check-ins yet.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {data.checkins.map(c => (
              <div key={c.id} className="border border-zinc-800 bg-zinc-900 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-mono px-2 py-0.5 rounded capitalize ${moodBadge[c.mood]}`}>
                    {c.mood}
                  </span>
                  <span className="text-zinc-600 text-xs">
                    Day {c.streak_day} · {new Date(c.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-zinc-200 mb-3">{c.entry}</p>
                {c.coach_response && (
                  <div className="border-t border-zinc-800 pt-3">
                    <p className="text-amber-500 text-xs uppercase tracking-widest mb-1">Coach</p>
                    <p className="text-zinc-400 text-sm">{c.coach_response}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
