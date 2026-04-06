import { useNavigate } from 'react-router-dom'

export default function Landing() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-4">
      <div className="text-center max-w-2xl">
        <h1 className="text-6xl font-black text-white mb-4 tracking-tight">
          Forge<span className="text-amber-500">Flow</span>
        </h1>
        <p className="text-zinc-400 text-xl mb-2">
          Turn your vague idea into a real plan.
        </p>
        <p className="text-zinc-500 text-lg mb-10">
          Build daily. Ship faster.
        </p>
        <button
          onClick={() => navigate('/forge')}
          className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-lg px-8 py-4 rounded-lg transition-colors"
        >
          Start Forging 🔥
        </button>
      </div>
    </div>
  )
}
