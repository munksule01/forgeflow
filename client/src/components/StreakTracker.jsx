export default function StreakTracker({ streak }) {
  if (streak === null || streak === undefined) return null
  return (
    <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3">
      <span className="text-2xl">🔥</span>
      <div>
        <p className="text-amber-500 font-bold text-xl">{streak}</p>
        <p className="text-zinc-500 text-xs uppercase tracking-widest">day streak</p>
      </div>
    </div>
  )
}
