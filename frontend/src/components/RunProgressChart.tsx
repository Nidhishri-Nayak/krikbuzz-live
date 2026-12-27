import { useMatchStore } from '../store/matchStore'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { BarChart2 } from 'lucide-react'

export default function RunProgressChart() {
  const { match, balls } = useMatchStore()
  if (!match || balls.length < 3) return null

  const currentInn = match.innings.find(i => i.innings_number === match.current_innings)

  // Use over_runs from match state if available
  const overRunsData = currentInn?.over_runs || []

  if (overRunsData.length > 1) {
    let cumulative = 0
    const data = overRunsData.map((o: any) => {
      cumulative += o.runs
      return {
        over: `Ov ${(o.over ?? 0) + 1}`,
        runs: o.runs,
        cumulative,
        par: ((o.over ?? 0) + 1) * (match.overs_per_innings <= 10 ? 10 : 8),
        wickets: o.wickets,
      }
    })

    return (
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 className="w-5 h-5 text-neon-green" />
          <h3 className="font-bold text-white">Run Progression</h3>
          <span className="text-xs text-white/40 ml-auto">Innings {match.current_innings}</span>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="runGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00ff88" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00ff88" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
              <XAxis dataKey="over" tick={{ fill: '#ffffff30', fontSize: 10 }} />
              <YAxis tick={{ fill: '#ffffff30', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: '#0f2040', border: '1px solid #00ff8833', borderRadius: 8, color: '#fff', fontSize: 11 }}
                formatter={(v: any, name: string) => [v, name === 'cumulative' ? 'Total' : name === 'par' ? 'Par' : 'This over']} />
              <Area type="monotone" dataKey="par" stroke="#ffffff15" fill="none" strokeDasharray="4 4" dot={false} />
              <Area type="monotone" dataKey="cumulative" stroke="#00ff88" strokeWidth={2} fill="url(#runGrad)" dot={false} activeDot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-4 mt-1 text-xs text-white/30 justify-center">
          <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-neon-green inline-block" />Actual</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-white/20 inline-block" />Par</span>
        </div>
      </div>
    )
  }

  return null
}
