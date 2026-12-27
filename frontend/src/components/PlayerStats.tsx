import { useMatchStore } from '../store/matchStore'
import { User, Target } from 'lucide-react'

interface BatsmanStat {
  name: string
  runs: number
  balls: number
  fours: number
  sixes: number
}

interface BowlerStat {
  name: string
  wickets: number
  runs: number
  overs: number
}

export default function PlayerStats() {
  const { balls, match } = useMatchStore()

  if (!match || balls.length === 0) return null

  const currentInn = match.current_innings
  const innBalls = balls.filter((b) => b.innings === currentInn)

  // Build batsman stats
  const batsmanMap: Record<string, BatsmanStat> = {}
  for (const b of innBalls) {
    if (!b.batsman) continue
    if (!batsmanMap[b.batsman]) {
      batsmanMap[b.batsman] = { name: b.batsman, runs: 0, balls: 0, fours: 0, sixes: 0 }
    }
    if (b.is_legal) {
      batsmanMap[b.batsman].balls += 1
      batsmanMap[b.batsman].runs += b.runs_off_bat
      if (b.is_boundary) batsmanMap[b.batsman].fours += 1
      if (b.is_six) batsmanMap[b.batsman].sixes += 1
    }
  }

  // Build bowler stats
  const bowlerMap: Record<string, BowlerStat> = {}
  for (const b of innBalls) {
    if (!b.bowler) continue
    if (!bowlerMap[b.bowler]) {
      bowlerMap[b.bowler] = { name: b.bowler, wickets: 0, runs: 0, overs: 0 }
    }
    bowlerMap[b.bowler].runs += b.total_runs
    if (b.is_wicket) bowlerMap[b.bowler].wickets += 1
  }

  // Calculate overs for each bowler
  for (const bowler of Object.values(bowlerMap)) {
    const bowlerBalls = innBalls.filter((b) => b.bowler === bowler.name && b.is_legal)
    const legal = bowlerBalls.length
    bowler.overs = Math.floor(legal / 6) + (legal % 6) / 10
  }

  const batsmen = Object.values(batsmanMap)
    .sort((a, b) => b.runs - a.runs)
    .slice(0, 5)

  const bowlers = Object.values(bowlerMap)
    .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)
    .slice(0, 5)

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Batsmen */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <User className="w-5 h-5 text-neon-green" />
          <h3 className="font-bold">Batting</h3>
          <span className="text-xs text-white/40 ml-auto">Innings {currentInn}</span>
        </div>
        <div className="space-y-1">
          <div className="grid grid-cols-5 text-xs text-white/40 font-medium pb-1 border-b border-white/5">
            <span className="col-span-2">Batsman</span>
            <span className="text-right">R</span>
            <span className="text-right">B</span>
            <span className="text-right">4s/6s</span>
          </div>
          {batsmen.map((b) => (
            <div key={b.name} className="grid grid-cols-5 text-sm py-1.5 border-b border-white/3">
              <span className="col-span-2 text-white/80 truncate">{b.name}</span>
              <span className="text-right font-bold text-white">{b.runs}</span>
              <span className="text-right text-white/50">{b.balls}</span>
              <span className="text-right text-white/50">{b.fours}/{b.sixes}</span>
            </div>
          ))}
          {batsmen.length === 0 && (
            <p className="text-white/30 text-sm text-center py-4">No data yet</p>
          )}
        </div>
      </div>

      {/* Bowlers */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-5 h-5 text-neon-green" />
          <h3 className="font-bold">Bowling</h3>
          <span className="text-xs text-white/40 ml-auto">Innings {currentInn}</span>
        </div>
        <div className="space-y-1">
          <div className="grid grid-cols-4 text-xs text-white/40 font-medium pb-1 border-b border-white/5">
            <span className="col-span-2">Bowler</span>
            <span className="text-right">W</span>
            <span className="text-right">R</span>
          </div>
          {bowlers.map((b) => (
            <div key={b.name} className="grid grid-cols-4 text-sm py-1.5 border-b border-white/3">
              <span className="col-span-2 text-white/80 truncate">{b.name}</span>
              <span className="text-right font-bold text-neon-green">{b.wickets}</span>
              <span className="text-right text-white/50">{b.runs}</span>
            </div>
          ))}
          {bowlers.length === 0 && (
            <p className="text-white/30 text-sm text-center py-4">No data yet</p>
          )}
        </div>
      </div>
    </div>
  )
}
