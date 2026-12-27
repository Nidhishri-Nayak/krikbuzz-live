import { useMatchStore } from '../store/matchStore'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts'
import { BarChart2 } from 'lucide-react'

export default function RunProgressChart() {
  const { balls, match } = useMatchStore()

  if (!match || balls.length === 0) return null

  const currentInn = match.current_innings

  // Build cumulative run data per over
  const innBalls = [...balls]
    .filter(b => b.innings === currentInn)
    .reverse()

  // Group by over
  const overMap: Record<number, { runs: number; wickets: number; balls: number }> = {}
  for (const b of innBalls) {
    if (!overMap[b.over]) overMap[b.over] = { runs: 0, wickets: 0, balls: 0 }
    overMap[b.over].runs += b.total_runs
    if (b.is_wicket) overMap[b.over].wickets += 1
    overMap[b.over].balls += 1
  }

  // Build chart data with cumulative runs
  let cumulative = 0
  const data = Object.entries(overMap)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([over, stats]) => {
      cumulative += stats.runs
      return {
        over: `Ov ${Number(over) + 1}`,
        runs: stats.runs,
        cumulative,
        wickets: stats.wickets,
      }
    })

  if (data.length < 2) return null

  // Par line (8 runs per over for T20)
  const parData = data.map((d, i) => ({
    over: d.over,
    par: (i + 1) * 8,
  }))

  // Merge par into data
  const chartData = data.map((d, i) => ({
    ...d,
    par: (i + 1) * 8,
  }))

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null
    return (
      <div className="bg-navy-800 border border-white/10 rounded-xl px-3 py-2 text-xs">
        <p className="text-white font-bold mb-1">{label}</p>
        <p className="text-neon-green">Runs this over: {payload[0]?.payload?.runs}</p>
        <p className="text-white">Total: {payload[0]?.payload?.cumulative}</p>
        {payload[0]?.payload?.wickets > 0 && (
          <p className="text-red-400">Wickets: {payload[0]?.payload?.wickets}</p>
        )}
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <BarChart2 className="w-5 h-5 text-neon-green" />
        <h3 className="font-bold text-white">Run Progression</h3>
        <span className="text-xs text-white/40 ml-auto">Innings {currentInn}</span>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="runGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00ff88" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#00ff88" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
            <XAxis dataKey="over" tick={{ fill: '#ffffff30', fontSize: 10 }} interval={2} />
            <YAxis tick={{ fill: '#ffffff30', fontSize: 10 }} />
            <Tooltip content={<CustomTooltip />} />
            {/* Par line */}
            <Area
              type="monotone"
              dataKey="par"
              stroke="#ffffff15"
              fill="none"
              strokeDasharray="4 4"
              dot={false}
            />
            {/* Actual runs */}
            <Area
              type="monotone"
              dataKey="cumulative"
              stroke="#00ff88"
              strokeWidth={2}
              fill="url(#runGradient)"
              dot={false}
              activeDot={{ r: 4, fill: '#00ff88' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="flex gap-4 mt-2 text-xs text-white/40 justify-center">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-neon-green inline-block" />
          Actual runs
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-white/20 inline-block border-dashed" />
          Par (8/over)
        </span>
      </div>
    </div>
  )
}
