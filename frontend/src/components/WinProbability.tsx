import { useMatchStore } from '../store/matchStore'
import { motion } from 'framer-motion'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts'
import { TrendingUp } from 'lucide-react'

function calcWinProb(
  runsScored: number,
  wickets: number,
  oversDone: number,
  target: number | undefined,
  totalOvers: number
): { team1: number; team2: number } {
  if (!target) {
    // Innings 1: estimate based on run rate vs par
    const par = (oversDone / totalOvers) * 160
    const ahead = runsScored - par
    const wicketFactor = (10 - wickets) / 10
    const raw = 50 + ahead * 0.5 * wicketFactor
    const t1 = Math.max(5, Math.min(95, raw))
    return { team1: Math.round(t1), team2: Math.round(100 - t1) }
  }
  // Innings 2: runs needed vs resources
  const runsNeeded = target - runsScored
  const oversLeft = totalOvers - oversDone
  const wicketsLeft = 10 - wickets
  if (runsNeeded <= 0) return { team1: 5, team2: 95 }
  if (oversLeft <= 0 || wicketsLeft <= 0) return { team1: 95, team2: 5 }
  const rrRequired = runsNeeded / oversLeft
  const resourceFactor = (wicketsLeft / 10) * (oversLeft / totalOvers)
  const raw = 50 + (8 - rrRequired) * 5 + resourceFactor * 20
  const t2 = Math.max(5, Math.min(95, raw))
  return { team1: Math.round(100 - t2), team2: Math.round(t2) }
}

export default function WinProbability() {
  const { balls, match } = useMatchStore()

  if (!match || balls.length === 0) return null

  const currentInn = match.innings_list.find(i => i.innings_number === match.current_innings)
  const target = currentInn?.target

  // Build chart data from last 30 balls
  const recent = [...balls].reverse().slice(-30)
  const data = recent.map(b => {
    const prob = calcWinProb(
      b.score_runs, b.score_wickets, b.score_overs,
      target, match.overs_per_innings
    )
    return {
      ball: `${b.over}.${b.ball_in_over}`,
      team1: prob.team1,
      team2: prob.team2,
    }
  })

  const latest = data[data.length - 1]
  const team1 = match.current_innings === 1 ? match.team1 : match.team2
  const team2 = match.current_innings === 1 ? match.team2 : match.team1

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-2">
        <TrendingUp className="w-5 h-5 text-neon-green" />
        <h3 className="font-bold text-white">Win Probability</h3>
        <span className="text-xs text-white/30 ml-auto">Statistical estimate only</span>
      </div>

      {/* Current prob bars */}
      {latest && (
        <div className="space-y-2 mb-4">
          {[
            { name: team1?.short_name || 'T1', prob: latest.team1, color: team1?.color || '#00ff88' },
            { name: team2?.short_name || 'T2', prob: latest.team2, color: '#fbbf24' },
          ].map(t => (
            <div key={t.name}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-white/60 font-medium">{t.name}</span>
                <span className="font-bold" style={{ color: t.color }}>{t.prob}%</span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: t.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${t.prob}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Chart */}
      {data.length > 2 && (
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: -25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="ball" tick={{ fill: '#ffffff20', fontSize: 9 }} interval={4} />
              <YAxis domain={[0, 100]} tick={{ fill: '#ffffff20', fontSize: 9 }} />
              <Tooltip
                contentStyle={{ background: '#0f2040', border: '1px solid #00ff8833', borderRadius: 8, color: '#fff', fontSize: 12 }}
                formatter={(val: number) => [`${val}%`]}
              />
              <ReferenceLine y={50} stroke="#ffffff20" strokeDasharray="3 3" />
              <Line type="monotone" dataKey="team1" stroke={team1?.color || '#00ff88'} dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="team2" stroke="#fbbf24" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-xs text-white/20 italic text-center mt-2">
        Statistical model — not official cricket probability
      </p>
    </div>
  )
}
