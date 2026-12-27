import { useMatchStore } from '../store/matchStore'
import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface BatsmanForm {
  name: string
  runs: number
  balls: number
  fours: number
  sixes: number
  strikeRate: number
  trend: 'hot' | 'cold' | 'steady'
}

interface BowlerForm {
  name: string
  overs: number
  runs: number
  wickets: number
  economy: number
  trend: 'hot' | 'cold' | 'steady'
}

export default function PlayerFormCards() {
  const { balls, match } = useMatchStore()

  if (!match || balls.length === 0) return null

  const currentInn = match.current_innings
  const innBalls = balls.filter(b => b.is_legal && b.innings === currentInn)

  // Batsman stats
  const batsmanMap: Record<string, BatsmanForm> = {}
  for (const b of innBalls) {
    if (!b.batsman) continue
    if (!batsmanMap[b.batsman]) {
      batsmanMap[b.batsman] = { name: b.batsman, runs: 0, balls: 0, fours: 0, sixes: 0, strikeRate: 0, trend: 'steady' }
    }
    batsmanMap[b.batsman].balls += 1
    batsmanMap[b.batsman].runs += b.runs_off_bat
    if (b.is_boundary) batsmanMap[b.batsman].fours += 1
    if (b.is_six) batsmanMap[b.batsman].sixes += 1
  }

  // Calculate strike rates and trends
  const batsmen = Object.values(batsmanMap).map(b => {
    const sr = b.balls > 0 ? Math.round((b.runs / b.balls) * 100) : 0
    const trend = sr > 150 ? 'hot' : sr < 60 ? 'cold' : 'steady'
    return { ...b, strikeRate: sr, trend: trend as 'hot' | 'cold' | 'steady' }
  }).sort((a, b) => b.runs - a.runs).slice(0, 4)

  // Bowler stats
  const bowlerMap: Record<string, BowlerForm> = {}
  for (const b of innBalls) {
    if (!b.bowler) continue
    if (!bowlerMap[b.bowler]) {
      bowlerMap[b.bowler] = { name: b.bowler, overs: 0, runs: 0, wickets: 0, economy: 0, trend: 'steady' }
    }
    bowlerMap[b.bowler].runs += b.total_runs
    if (b.is_wicket) bowlerMap[b.bowler].wickets += 1
  }

  const bowlers = Object.entries(bowlerMap).map(([name, s]) => {
    const bowlerBalls = innBalls.filter(b => b.bowler === name).length
    const overs = Math.floor(bowlerBalls / 6) + (bowlerBalls % 6) / 10
    const economy = overs > 0 ? Math.round((s.runs / overs) * 10) / 10 : 0
    const trend = economy < 7 ? 'hot' : economy > 11 ? 'cold' : 'steady'
    return { ...s, name, overs, economy, trend: trend as 'hot' | 'cold' | 'steady' }
  }).sort((a, b) => b.wickets - a.wickets).slice(0, 4)

  const TrendIcon = ({ trend }: { trend: string }) =>
    trend === 'hot' ? <TrendingUp className="w-3 h-3 text-neon-green" /> :
    trend === 'cold' ? <TrendingDown className="w-3 h-3 text-red-400" /> :
    <Minus className="w-3 h-3 text-white/30" />

  const trendColor = (trend: string) =>
    trend === 'hot' ? 'border-neon-green/30' :
    trend === 'cold' ? 'border-red-500/30' :
    'border-white/5'

  return (
    <div className="space-y-4">
      {/* Batsmen */}
      <div className="card">
        <h3 className="font-bold text-white mb-3 flex items-center gap-2">
          🏏 <span>Batsmen Form</span>
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {batsmen.map((b, i) => (
            <motion.div
              key={b.name}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className={`p-3 rounded-xl bg-white/3 border ${trendColor(b.trend)}`}
            >
              <div className="flex items-start justify-between mb-2">
                <p className="text-xs font-semibold text-white/80 truncate flex-1">{b.name.split(' ').pop()}</p>
                <TrendIcon trend={b.trend} />
              </div>
              <p className="text-2xl font-black text-white">{b.runs}</p>
              <p className="text-xs text-white/40">{b.balls}b · SR {b.strikeRate}</p>
              <div className="flex gap-2 mt-1 text-xs">
                <span className="text-blue-400">{b.fours}×4</span>
                <span className="text-yellow-400">{b.sixes}×6</span>
              </div>
            </motion.div>
          ))}
          {batsmen.length === 0 && (
            <p className="text-white/30 text-sm col-span-2 text-center py-2">No data yet</p>
          )}
        </div>
      </div>

      {/* Bowlers */}
      <div className="card">
        <h3 className="font-bold text-white mb-3 flex items-center gap-2">
          🎯 <span>Bowlers Form</span>
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {bowlers.map((b, i) => (
            <motion.div
              key={b.name}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className={`p-3 rounded-xl bg-white/3 border ${trendColor(b.trend)}`}
            >
              <div className="flex items-start justify-between mb-2">
                <p className="text-xs font-semibold text-white/80 truncate flex-1">{b.name.split(' ').pop()}</p>
                <TrendIcon trend={b.trend} />
              </div>
              <p className="text-2xl font-black text-neon-green">{b.wickets}W</p>
              <p className="text-xs text-white/40">{b.overs.toFixed(1)}ov · Eco {b.economy}</p>
              <p className="text-xs text-white/30 mt-1">{b.runs} runs</p>
            </motion.div>
          ))}
          {bowlers.length === 0 && (
            <p className="text-white/30 text-sm col-span-2 text-center py-2">No data yet</p>
          )}
        </div>
      </div>
    </div>
  )
}
