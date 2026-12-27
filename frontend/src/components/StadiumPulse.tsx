import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Legend
} from 'recharts'
import { Activity, TrendingUp, TrendingDown, Minus, Zap } from 'lucide-react'
import { PulseData } from '../types'
import api from '../utils/api'

interface Props {
  matchId: string
}

function MomentumGauge({ score, label, trend }: { score: number; label: string; trend: string }) {
  const color = score > 60 ? '#00ff88' : score > 40 ? '#fbbf24' : '#ef4444'
  const TrendIcon = trend === 'rising' ? TrendingUp : trend === 'falling' ? TrendingDown : Minus

  return (
    <div className="bg-navy-800 rounded-xl p-4 border border-white/5 text-center">
      <p className="text-xs text-white/40 mb-2 font-medium">{label}</p>
      <div className="relative w-24 h-24 mx-auto mb-2">
        <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#ffffff08" strokeWidth="3" />
          <motion.circle
            cx="18" cy="18" r="15.9"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeDasharray={`${score} 100`}
            strokeLinecap="round"
            initial={{ strokeDasharray: '0 100' }}
            animate={{ strokeDasharray: `${score} 100` }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black" style={{ color }}>
            {score}
          </span>
          <span className="text-xs text-white/30">/100</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-1 text-xs" style={{ color }}>
        <TrendIcon className="w-3.5 h-3.5" />
        <span className="capitalize">{trend}</span>
      </div>
    </div>
  )
}

export default function StadiumPulse({ matchId }: Props) {
  const [data, setData] = useState<PulseData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data: d } = await api.get(`/matches/${matchId}/pulse`)
        if (Array.isArray(d?.over_data) && d.innings1_momentum && d.innings2_momentum) setData(d)
      } catch {}
      setLoading(false)
    }
    fetch()
    const interval = setInterval(fetch, 10000)
    return () => clearInterval(interval)
  }, [matchId])

  if (loading) {
    return (
      <div className="card animate-pulse">
        <div className="h-48 bg-white/5 rounded-xl" />
      </div>
    )
  }

  if (!data) return null

  const chartData = data.over_data
    .filter((o) => o.innings === 1 || o.innings === 2)
    .map((o) => ({
      over: `Ov ${o.over}`,
      inn1: o.innings === 1 ? o.runs : undefined,
      inn2: o.innings === 2 ? o.runs : undefined,
      wickets: o.wickets,
      boundaries: o.boundaries,
    }))

  // Merge by over
  const merged: Record<string, { over: string; inn1?: number; inn2?: number; wickets: number }> = {}
  for (const o of data.over_data) {
    const key = `Ov ${o.over}`
    if (!merged[key]) merged[key] = { over: key, wickets: 0 }
    if (o.innings === 1) merged[key].inn1 = o.runs
    if (o.innings === 2) merged[key].inn2 = o.runs
    merged[key].wickets += o.wickets
  }
  const mergedData = Object.values(merged)

  const team1Name = 'India XI'
  const team2Name = 'Australia XI'

  return (
    <div className="card space-y-5">
      <div className="flex items-center gap-2">
        <Zap className="w-5 h-5 text-neon-green" />
        <div>
          <h3 className="font-bold text-white">Stadium Pulse</h3>
          <p className="text-xs text-white/40">Custom momentum metric · Not official win probability</p>
        </div>
        <Activity className="w-4 h-4 text-neon-green/50 ml-auto animate-pulse" />
      </div>

      {/* Momentum gauges */}
      <div className="grid grid-cols-2 gap-4">
        <MomentumGauge
          score={data.innings1_momentum.score}
          label={`${team1Name} Momentum`}
          trend={data.innings1_momentum.trend}
        />
        <MomentumGauge
          score={data.innings2_momentum.score}
          label={`${team2Name} Momentum`}
          trend={data.innings2_momentum.trend}
        />
      </div>

      {/* Runs per over chart */}
      {mergedData.length > 0 && (
        <div>
          <p className="text-xs text-white/40 mb-3 font-medium uppercase tracking-wider">
            Runs Per Over
          </p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mergedData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                <XAxis dataKey="over" tick={{ fill: '#ffffff30', fontSize: 10 }} />
                <YAxis tick={{ fill: '#ffffff30', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: '#0f2040',
                    border: '1px solid #00ff8833',
                    borderRadius: 8,
                    color: '#fff',
                  }}
                />
                <Legend wrapperStyle={{ color: '#ffffff50', fontSize: 12 }} />
                <Bar dataKey="inn1" name="Innings 1" fill="#00ff88" radius={[2, 2, 0, 0]} />
                <Bar dataKey="inn2" name="Innings 2" fill="#fbbf24" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <p className="text-xs text-white/20 italic text-center">{data.disclaimer}</p>
    </div>
  )
}
