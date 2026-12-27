import { useMatchStore } from '../store/matchStore'
import { motion } from 'framer-motion'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { TrendingUp } from 'lucide-react'

export default function WinProbability() {
  const { balls, match } = useMatchStore()
  if (!match || balls.length < 3) return null

  const currentInn = match.innings.find(i => i.innings_number === match.current_innings)
  const target = match.target

  const recent = [...balls].reverse().slice(-40)
  const data = recent.map(b => {
    let t1 = 50, t2 = 50
    if (!target) {
      const par = (b.score_overs / match.overs_per_innings) * 150
      const raw = 50 + (b.score_runs - par) * 0.4 * ((10 - b.score_wickets) / 10)
      t1 = Math.round(Math.max(5, Math.min(95, raw)))
      t2 = 100 - t1
    } else {
      const runsNeeded = target - b.score_runs
      const ballsDone = Math.round(b.score_overs * 6)
      const ballsLeft = match.overs_per_innings * 6 - ballsDone
      const wicketsLeft = 10 - b.score_wickets
      if (runsNeeded <= 0) { t1 = 5; t2 = 95 }
      else if (ballsLeft <= 0 || wicketsLeft <= 0) { t1 = 95; t2 = 5 }
      else {
        const rrr = (runsNeeded / ballsLeft) * 6
        const raw = 50 + (8 - rrr) * 4 + (wicketsLeft / 10) * 15
        t2 = Math.round(Math.max(5, Math.min(95, raw)))
        t1 = 100 - t2
      }
    }
    return { ball: `${b.over}.${b.ball_in_over}`, t1, t2 }
  })

  const latest = data[data.length - 1]

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp className="w-5 h-5 text-neon-green" />
        <h3 className="font-bold text-white">Win Probability</h3>
        <span className="text-xs text-white/30 ml-auto">Statistical estimate</span>
      </div>

      {latest && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          {[
            { name: match.team1, prob: latest.t1, color: '#00ff88' },
            { name: match.team2, prob: latest.t2, color: '#fbbf24' },
          ].map(t => (
            <div key={t.name}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-white/60 truncate">{t.name}</span>
                <span className="font-bold ml-2" style={{ color: t.color }}>{t.prob}%</span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                <motion.div className="h-full rounded-full" style={{ background: t.color }}
                  initial={{ width: 0 }} animate={{ width: `${t.prob}%` }} transition={{ duration: 0.5 }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {data.length > 3 && (
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: -25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="ball" tick={{ fill: '#ffffff20', fontSize: 9 }} interval={5} />
              <YAxis domain={[0, 100]} tick={{ fill: '#ffffff20', fontSize: 9 }} />
              <Tooltip contentStyle={{ background: '#0f2040', border: '1px solid #00ff8833', borderRadius: 8, color: '#fff', fontSize: 11 }}
                formatter={(v: number) => [`${v}%`]} />
              <ReferenceLine y={50} stroke="#ffffff15" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="t1" stroke="#00ff88" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="t2" stroke="#fbbf24" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="text-xs text-white/20 italic text-center mt-2">Not official win probability</p>
    </div>
  )
}
