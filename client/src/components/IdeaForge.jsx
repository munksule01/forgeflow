import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForge } from '../context/ForgeContext'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function IdeaForge() {
  const navigate = useNavigate()
  const { setUsername, setProjectId, setBrief } = useForge()

  const [usernameInput, setUsernameInput] = useState('')
  const [idea, setIdea] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    if (!usernameInput.trim()) return setError('Username is required.')
    if (!idea.trim()) return setError('Your idea cannot be empty.')

    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/forge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput.trim(), idea: idea.trim() }),
      })
      const data = await res.json()
      if (!res.ok) return setError(data.error || 'Something went wrong.')

      setUsername(usernameInput.trim())
      setProjectId(data.projectId)
      setBrief(data.brief)
      navigate('/brief')
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-2xl">
        <h1 className="text-4xl font-black text-white mb-2">
          🔨 Forge Your Idea
        </h1>
        <p className="text-zinc-400 mb-8">Dump your rough idea. Claude will stress-test it.</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            placeholder="Your username"
            value={usernameInput}
            onChange={e => setUsernameInput(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-amber-500"
          />
          <textarea
            placeholder="Describe your idea, however messy..."
            value={idea}
            onChange={e => setIdea(e.target.value)}
            rows={8}
            className="bg-zinc-900 border border-zinc-700 text-white rounded-lg px-4 py-3 resize-none focus:outline-none focus:border-amber-500"
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-bold text-lg px-6 py-3 rounded-lg transition-colors"
          >
            {loading ? 'Forging...' : 'Forge It 🔥'}
          </button>
        </form>
      </div>
    </div>
  )
}
