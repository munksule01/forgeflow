import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForge } from '../context/ForgeContext'

export default function BuildBrief() {
  const navigate = useNavigate()
  const { brief, projectId } = useForge()

  useEffect(() => {
    if (!brief) navigate('/forge')
  }, [brief, navigate])

  if (!brief) return null

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-black text-white mb-2">📋 Build Brief</h1>
            <p className="text-zinc-400">Your idea, analyzed and structured.</p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="text-zinc-400 hover:text-white transition-colors"
          >
            ← Home
          </button>
        </div>

        <div className="mb-6 p-4 bg-zinc-900 border border-zinc-800 rounded-lg">
          <p className="text-amber-500 text-xs uppercase tracking-widest mb-2">Summary</p>
          <p className="text-zinc-200 text-lg">{brief.summary}</p>
          <div className="mt-3 inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
               style={{
                 backgroundColor: brief.verdict === 'strong' ? '#10b981' : brief.verdict === 'weak' ? '#ef4444' : '#f59e0b',
                 color: '#000'
               }}>
            {brief.verdict}
          </div>
        </div>

        <div className="flex flex-col gap-6 font-mono text-sm">
          <Section label="💪 Strengths" value={brief.strengths} isList />
          <Section label="⚠️ Weaknesses" value={brief.weaknesses} isList />
          <Section label="🚨 Risks" value={brief.risks} isList />
          <Section label="✨ Improvements" value={brief.improvements} isList />
          <Section label="🎯 Execution Plan" value={brief.execution_plan} isList numbered />
        </div>

        <button
          onClick={() => navigate('/checkin')}
          className="mt-10 w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-lg px-6 py-3 rounded-lg transition-colors"
        >
          Start Building ⚡
        </button>
      </div>
    </div>
  )
}

function Section({ label, value, isList, numbered }) {
  return (
    <div className="border border-zinc-800 bg-zinc-900 rounded-lg p-4">
      <p className="text-amber-500 text-xs uppercase tracking-widest mb-2">{label}</p>
      {isList ? (
        numbered ? (
          <ol className="list-decimal list-inside text-zinc-300 space-y-1">
            {value.map((item, i) => <li key={i}>{item}</li>)}
          </ol>
        ) : (
          <ul className="list-disc list-inside text-zinc-300 space-y-1">
            {value.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        )
      ) : (
        <p className="text-zinc-300">{value}</p>
      )}
    </div>
  )
}
