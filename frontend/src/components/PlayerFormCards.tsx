import { useMatchStore } from '../store/matchStore'
import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

export default function PlayerFormCards() {
  const { match } = useMatchStore()
  if (!match) return null

  const currentInn = match.innings.find(i => i.innings_number === match.current_innings)
  if (!currentInn) return null

  const batters = (currentInn.batters || []).slice(0, 4)
  const bowlers = (currentInn.bowlers || []).slice(0, 4)

  const getTrend = (sr: number, avg: number) => sr > avg * 1.3 ? 'hot' : sr < avg * 0.7 ? 'cold' : 'steady'
  const trendColor = (t: string) => t === 'hot' ? 'border-neon-green/30' : t === 'cold' ? 'border-red-500/30' : 'border-white/5'
  const TrendIcon = ({ t }: { t: string }) =>
    t === 'hot' ? <TrendingUp className="w-3 h-3 text-neon-green" /> :
    t === 'cold' ? <TrendingDown className="w-3 h-3 text-red-400" /> :
    <Minus className="w-3 h-3 text-white/30" />

  return (
    <div className="space-y-4">
      <div className="card">
        <h3 className="font-bold text-white mb-3">🏏 Batsmen Form</h3>
        <div className="grid grid-cols-2 gap-2">
          {batters.map((b: any, i: number) => {
            const trend = getTrend(b.strikeRate ?? 100, 130)
            return (
              <motion.div key={b.name} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className={`p-3 rounded-xl bg-white/3 border ${trendColor(trend)}`}>
                <div className="flex items-start justify-between mb-1">
                  <p className="text-xs font-semibold text-white/80 truncate flex-1">{b.name.split(' ').pop()}</p>
                  <TrendIcon t={trend} />
                </div>
                <p className="text-2xl font-black text-white">{b.runs}</p>
                <p className="text-xs text-white/40">({b.balls}b) SR {b.strikeRate?.toFixed(0) ?? 0}</p>
                <div className="flex gap-2 mt-1 text-xs">
                  <span className="text-blue-400">{b.fours}×4</span>
                  <span className="text-yellow-400">{b.sixes}×6</span>
                  {b.out && <span className="text-red-400 text-xs">{b.howOut?.split(' ')[0]}</span>}
                </div>
              </motion.div>
            )
          })}
          {batters.length === 0 && <p className="text-white/30 text-sm col-span-2 text-center py-2">No data yet</p>}
        </div>
      </div>

      <div className="card">
        <h3 className="font-bold text-white mb-3">🎯 Bowlers Form</h3>
        <div className="grid grid-cols-2 gap-2">
          {bowlers.map((b: any, i: number) => {
            const trend = getTrend(10, b.economy ?? 8) // low economy = hot
            return (
              <motion.div key={b.name} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className={`p-3 rounded-xl bg-white/3 border ${trendColor(b.economy < 7 ? 'hot' : b.economy > 11 ? 'cold' : 'steady')}`}>
                <div className="flex items-start justify-between mb-1">
                  <p className="text-xs font-semibold text-white/80 truncate flex-1">{b.name.split(' ').pop()}</p>
                  <TrendIcon t={b.economy < 7 ? 'hot' : b.economy > 11 ? 'cold' : 'steady'} />
                </div>
                <p className="text-2xl font-black text-neon-green">{b.wickets}W</p>
                <p className="text-xs text-white/40">{b.overs}ov · Eco {b.economy}</p>
                <p className="text-xs text-white/30 mt-1">{b.runs} runs</p>
              </motion.div>
            )
          })}
          {bowlers.length === 0 && <p className="text-white/30 text-sm col-span-2 text-center py-2">No data yet</p>}
        </div>
      </div>
    </div>
  )
}
