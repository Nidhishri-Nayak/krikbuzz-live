import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Target, Lock, CheckCircle, Trophy, Crown, Star, Zap } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'
import { useWebSocket } from '../hooks/useWebSocket'
import ScoreBoard from '../components/ScoreBoard'
import { useAuthStore } from '../store/authStore'
import api from '../utils/api'

const BUCKETS = ['0-5', '6-10', '11+'] as const
type Bucket = typeof BUCKETS[number]

interface LeaderboardEntry {
  rank: number
  user_id: number
  user_name: string
  total_points: number
  correct_predictions: number
  total_predictions: number
  streak: number
  max_streak: number
}

function getBadge(entry: LeaderboardEntry) {
  const acc = entry.total_predictions > 0
    ? (entry.correct_predictions / entry.total_predictions) * 100 : 0
  if (acc >= 70 && entry.total_predictions >= 10)
    return { label: 'Legend', icon: <Crown className="w-3.5 h-3.5" />, color: 'text-purple-400', bg: 'bg-purple-500/20 border-purple-500/50' }
  if (acc >= 50 && entry.total_predictions >= 5)
    return { label: 'Gold', icon: <Trophy className="w-3.5 h-3.5" />, color: 'text-yellow-400', bg: 'bg-yellow-500/20 border-yellow-500/50' }
  if (acc >= 30 && entry.total_predictions >= 3)
    return { label: 'Silver', icon: <Star className="w-3.5 h-3.5" />, color: 'text-gray-400', bg: 'bg-gray-500/20 border-gray-500/50' }
  if (entry.total_predictions >= 1)
    return { label: 'Bronze', icon: <Zap className="w-3.5 h-3.5" />, color: 'text-orange-400', bg: 'bg-orange-500/20 border-orange-500/50' }
  return null
}

export default function Predict() {
  const { matchId = 'demo' } = useParams()
  const { setMatch, setBalls, match } = useMatchStore()
  const { user } = useAuthStore()
  const [selected, setSelected] = useState<Bucket | null>(null)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [myPredictions, setMyPredictions] = useState<any[]>([])

  const loadData = async () => {
    try {
      const r = await api.get(`/matches/${matchId}`)
      if (r?.data) setMatch(r.data)
    } catch {}
    try {
      const r = await api.get(`/matches/${matchId}/balls?since=0`)
      const raw = r?.data
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.balls) ? raw.balls : [])
      if (list.length > 0) setBalls(list)
    } catch {}
    try {
      const r = await api.get(`/matches/${matchId}/leaderboard`)
      const raw = r?.data
      const list = Array.isArray(raw) ? raw
        : Array.isArray(raw?.entries) ? raw.entries
        : Array.isArray(raw?.leaderboard) ? raw.leaderboard
        : []
      setLeaderboard(list.slice(0, 10))
    } catch {}
  }

  useEffect(() => {
    loadData()
    const t = setInterval(loadData, 15000)
    return () => clearInterval(t)
  }, [matchId])

  useWebSocket({ matchId })

  // Determine next over to predict
  const currentInn = match?.innings?.find(i => i.innings_number === (match?.current_innings ?? 1))
  const currentOverNum = currentInn ? Math.floor(currentInn.legal_balls / 6) + 1 : 1
  const nextOver = currentOverNum + 1

  const submitPrediction = async () => {
    if (!selected || !user) return
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      await api.post(`/matches/${matchId}/predictions`, {
        innings: match?.current_innings ?? 1,
        over: nextOver,
        bucket: selected,
      })
      setSuccess(`✓ Locked: ${selected} runs in over ${nextOver}!`)
      setSelected(null)
      setTimeout(loadData, 1000)
    } catch (err: any) {
      const status = err?.response?.status
      const detail = err?.response?.data?.detail || err?.response?.data?.message || ''
      if (status === 409) setError('Already predicted for this over.')
      else if (status === 400) setError(detail || 'Prediction not allowed right now.')
      else if (status === 404) setError('Prediction feature not available on this server.')
      else setError(detail || 'Could not submit. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const bucketColors: Record<Bucket, string> = {
    '0-5': 'border-blue-500/40 hover:border-blue-400 hover:bg-blue-500/10 text-blue-300',
    '6-10': 'border-neon-green/40 hover:border-neon-green hover:bg-neon-green/10 text-neon-green',
    '11+': 'border-orange-500/40 hover:border-orange-400 hover:bg-orange-500/10 text-orange-300',
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3">
        <Target className="w-7 h-7 text-neon-green" />
        <div>
          <h1 className="text-2xl font-black text-white">Fan Prediction Arena</h1>
          <p className="text-white/40 text-sm">Predict. Earn points. Rule the leaderboard.</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Scoreboard */}
        <div>
          <ScoreBoard />
        </div>

        {/* Prediction */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-5 h-5 text-neon-green" />
            <div>
              <h3 className="font-bold text-white">Make a Prediction</h3>
              <p className="text-xs text-white/40">
                How many runs in over {nextOver}? · Inn {match?.current_innings ?? 1}
              </p>
            </div>
            <Lock className="w-4 h-4 text-white/20 ml-auto" />
          </div>

          {!user ? (
            <div className="text-center py-8">
              <p className="text-white/40 text-sm mb-4">Log in to make predictions</p>
              <a href="/login" className="btn-primary text-sm py-2.5 px-6">Login to Predict</a>
            </div>
          ) : (
            <>
              <p className="text-sm text-white/50 mb-4">
                Runs scored in over {nextOver}:
              </p>

              <div className="grid grid-cols-3 gap-3 mb-5">
                {BUCKETS.map(bucket => (
                  <button key={bucket} onClick={() => setSelected(bucket)}
                    className={`py-5 rounded-xl border-2 font-bold text-xl transition-all ${
                      selected === bucket
                        ? 'border-neon-green bg-neon-green/20 text-neon-green scale-105 shadow-lg'
                        : `border-white/10 ${bucketColors[bucket]}`
                    }`}>
                    {bucket}
                    <p className="text-xs font-normal text-white/40 mt-1">runs</p>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs text-white/30 mb-4 bg-white/3 rounded-xl px-3 py-2">
                <CheckCircle className="w-3.5 h-3.5 text-neon-green flex-shrink-0" />
                Exact = 10pts · Adjacent = 3pts · Wrong = 0pts
              </div>

              {error && <p className="text-red-400 text-sm bg-red-500/10 px-3 py-2 rounded-lg mb-3">{error}</p>}
              {success && <p className="text-neon-green text-sm bg-neon-green/10 px-3 py-2 rounded-lg mb-3">{success}</p>}

              <button onClick={submitPrediction} disabled={!selected || loading}
                className="btn-primary w-full py-3.5 disabled:opacity-40 text-base font-bold">
                {loading ? 'Locking...' : '🔒 Lock My Prediction'}
              </button>
            </>
          )}
        </div>

        {/* Leaderboard with badges */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <h3 className="font-bold text-white">Top Predictors</h3>
          </div>

          {/* Badge legend */}
          <div className="grid grid-cols-4 gap-1.5 mb-4">
            {[
              { label: 'Legend', color: 'text-purple-400', bg: 'bg-purple-500/20 border-purple-500/30', icon: <Crown className="w-3.5 h-3.5" /> },
              { label: 'Gold', color: 'text-yellow-400', bg: 'bg-yellow-500/20 border-yellow-500/30', icon: <Trophy className="w-3.5 h-3.5" /> },
              { label: 'Silver', color: 'text-gray-400', bg: 'bg-gray-500/20 border-gray-500/30', icon: <Star className="w-3.5 h-3.5" /> },
              { label: 'Bronze', color: 'text-orange-400', bg: 'bg-orange-500/20 border-orange-500/30', icon: <Zap className="w-3.5 h-3.5" /> },
            ].map(b => (
              <div key={b.label} className={`flex flex-col items-center gap-1 p-2 rounded-xl border ${b.bg}`}>
                <span className={b.color}>{b.icon}</span>
                <span className={`text-xs font-bold ${b.color}`}>{b.label}</span>
              </div>
            ))}
          </div>

          {leaderboard.length === 0 ? (
            <div className="text-center py-8 text-white/20">
              <Trophy className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Be the first to predict!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((entry, i) => {
                const badge = getBadge(entry)
                const acc = entry.total_predictions > 0
                  ? Math.round((entry.correct_predictions / entry.total_predictions) * 100) : 0
                return (
                  <motion.div key={entry.user_id}
                    initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-3 p-3 bg-white/3 rounded-xl border border-white/5">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                      i === 0 ? 'bg-yellow-400/20 text-yellow-400' :
                      i === 1 ? 'bg-gray-400/20 text-gray-400' :
                      i === 2 ? 'bg-orange-400/20 text-orange-400' :
                      'bg-white/5 text-white/40'}`}>
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold truncate">{entry.user_name}</span>
                        {badge && (
                          <span className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full border ${badge.bg} ${badge.color}`}>
                            {badge.icon}{badge.label}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-white/30">{acc}% accurate</span>
                        {entry.streak >= 2 && <span className="text-xs text-orange-400">🔥{entry.streak}</span>}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-neon-green font-black">{entry.total_points}</p>
                      <p className="text-white/30 text-xs">pts</p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
