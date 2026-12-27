import { useMatchStore } from '../store/matchStore'
import { User, Target } from 'lucide-react'

export default function PlayerStats() {
  const { match } = useMatchStore()
  if (!match) return null

  const currentInn = match.innings.find((i) => i.innings_number === match.current_innings)
  if (!currentInn) return null

  const batters = currentInn.batters || []
  const bowlers = currentInn.bowlers || []

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Batsmen */}
      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <User className="w-5 h-5 text-neon-green" />
          <h3 className="font-bold text-white">Batting</h3>
          <span className="text-xs text-white/40 ml-auto">{currentInn.batting_team}</span>
        </div>
        <div className="space-y-0.5">
          <div className="grid grid-cols-5 text-xs text-white/30 pb-1 border-b border-white/5 font-medium">
            <span className="col-span-2">Batter</span>
            <span className="text-right">R</span>
            <span className="text-right">B</span>
            <span className="text-right">SR</span>
          </div>
          {batters.map((b: any) => (
            <div key={b.name} className={`grid grid-cols-5 text-sm py-1.5 border-b border-white/3 ${!b.out ? 'bg-neon-green/3 rounded' : ''}`}>
              <span className="col-span-2 text-white/80 truncate text-xs">
                {b.name}
                {!b.out && <span className="text-neon-green ml-1">*</span>}
              </span>
              <span className="text-right font-bold text-white">{b.runs}</span>
              <span className="text-right text-white/50">{b.balls}</span>
              <span className="text-right text-white/40 text-xs">{b.strikeRate?.toFixed(0)}</span>
            </div>
          ))}
          {batters.length === 0 && <p className="text-white/30 text-sm text-center py-3">No data yet</p>}
        </div>
        <p className="text-xs text-neon-green mt-2 font-medium">
          {currentInn.fours} fours · {currentInn.sixes} sixes · {currentInn.extras} extras
        </p>
      </div>

      {/* Bowlers */}
      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <Target className="w-5 h-5 text-neon-green" />
          <h3 className="font-bold text-white">Bowling</h3>
        </div>
        <div className="space-y-0.5">
          <div className="grid grid-cols-5 text-xs text-white/30 pb-1 border-b border-white/5 font-medium">
            <span className="col-span-2">Bowler</span>
            <span className="text-right">O</span>
            <span className="text-right">W</span>
            <span className="text-right">Eco</span>
          </div>
          {bowlers.map((b: any) => (
            <div key={b.name} className={`grid grid-cols-5 text-sm py-1.5 border-b border-white/3 ${b.name === currentInn.current_bowler ? 'bg-neon-green/3 rounded' : ''}`}>
              <span className="col-span-2 text-white/80 truncate text-xs">
                {b.name}
                {b.name === currentInn.current_bowler && <span className="text-neon-green ml-1">*</span>}
              </span>
              <span className="text-right text-white/50 text-xs">{b.overs}</span>
              <span className="text-right font-bold text-neon-green">{b.wickets}</span>
              <span className="text-right text-white/40 text-xs">{b.economy}</span>
            </div>
          ))}
          {bowlers.length === 0 && <p className="text-white/30 text-sm text-center py-3">No data yet</p>}
        </div>
      </div>
    </div>
  )
}
