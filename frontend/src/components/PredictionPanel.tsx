import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Target, Lock, CheckCircle, XCircle, Trophy } from 'lucide-react'
import { Prediction, LeaderboardEntry } from '../types'
import { useAuthStore } from '../store/authStore'
import { useMatchStore } from '../store/matchStore'
import api from '../utils/api'

const BUCKETS = ['0-5', '6-10', '11+'] as const
type Bucket = (typeof BUCKETS)[number]

interface Props {
  matchId: string
}

export default function PredictionPanel({ matchId }: Props) {
  const { user } = useAuthStore()
  const { match, balls } = useMatchStore()
  const [selected, setSelected] = useState<Bucket | null>(null)
  const [myPredictions, setMyPredictions] = useState<Prediction[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Current state
  const currentInn = match?.current_innings ?? 1
  const latestBall = balls[0]
  const currentOver = latestBall ? latestBall.over + 1 : 1 // next over to predict
  const nextOver = currentOver + 1

  useEffect(() => {
    fetchLeaderboard()
  }, [matchId])

  const fetchLeaderboard = async () => {
    try {
      const { data } = await api.get(`/matches/${matchId}/leaderboard`)
      setLeaderboard(data.entries.slice(0, 10))
    } catch {}
  }

  const submitPrediction = async () => {
    if (!selected || !user) return
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      const { data } = await api.post(`/matches/${matchId}/predictions`, {
        innings: currentInn,
        over: nextOver,
        bucket: selected,
      })
      setMyPredictions((prev) => [data, ...prev])
      setSuccess(`Prediction locked: ${selected} runs in over ${nextOver}!`)
      setSelected(null)
      fetchLeaderboard()
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit prediction')
    } finally {
      setLoading(false)
    }
  }

  const bucketColors: Record<Bucket, string> = {
    '0-5': 'border-blue-500/40 hover:border-blue-500 hover:bg-blue-500/10',
    '6-10': 'border-neon-green/40 hover:border-neon-green hover:bg-neon-green/10',
    '11+': 'border-orange-500/40 hover:border-orange-500 hover:bg-orange-500/10',
  }

  return (
    <div className="space-y-4">
      {/* Prediction card */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-5 h-5 text-neon-green" />
          <div>
            <h3 className="font-bold">Fan Prediction Arena</h3>
            <p className="text-xs text-white/40">
              Predict runs in over {nextOver} · Inn {currentInn}
            </p>
          </div>
          <Lock className="w-4 h-4 text-white/30 ml-auto" />
        </div>

        {!user ? (
          <div className="text-center py-6">
            <p className="text-white/40 text-sm mb-3">
              Log in to make predictions and earn points
            </p>
            <Link to="/login" className="btn-primary text-sm py-2 px-5">
              Login to Predict
            </Link>
          </div>
        ) : (
          <>
            <p className="text-sm text-white/50 mb-3">
              How many runs will be scored in over {nextOver}?
            </p>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {BUCKETS.map((bucket) => (
                <button
                  key={bucket}
                  onClick={() => setSelected(bucket)}
                  className={`py-4 rounded-xl border-2 font-bold text-lg transition-all ${
                    selected === bucket
                      ? 'border-neon-green bg-neon-green/20 text-neon-green scale-105'
                      : `border-white/10 text-white/60 ${bucketColors[bucket]}`
                  }`}
                >
                  {bucket}
                  <p className="text-xs font-normal text-white/40 mt-0.5">runs</p>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-white/40 mb-3">
              <CheckCircle className="w-3.5 h-3.5 text-neon-green" />
              <span>Correct = 10pts · Adjacent = 3pts · Wrong = 0pts</span>
            </div>

            {error && (
              <p className="text-red-400 text-sm bg-red-500/10 px-3 py-2 rounded-lg mb-3">
                {error}
              </p>
            )}
            {success && (
              <p className="text-neon-green text-sm bg-neon-green/10 px-3 py-2 rounded-lg mb-3">
                ✓ {success}
              </p>
            )}

            <button
              onClick={submitPrediction}
              disabled={!selected || loading}
              className="btn-primary w-full disabled:opacity-50"
            >
              {loading ? 'Locking...' : 'Lock My Prediction'}
            </button>
          </>
        )}
      </div>

      {/* Leaderboard */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <h3 className="font-bold">Top Predictors</h3>
        </div>
        {leaderboard.length === 0 ? (
          <p className="text-white/30 text-sm text-center py-4">
            Be the first to predict!
          </p>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((entry, i) => (
              <motion.div
                key={entry.user_id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0"
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    i === 0
                      ? 'bg-yellow-400/20 text-yellow-400'
                      : i === 1
                      ? 'bg-gray-400/20 text-gray-400'
                      : i === 2
                      ? 'bg-orange-400/20 text-orange-400'
                      : 'bg-white/5 text-white/40'
                  }`}
                >
                  {i + 1}
                </span>
                <span className="flex-1 text-sm font-medium truncate">{entry.user_name}</span>
                <div className="text-right">
                  <span className="text-neon-green font-bold text-sm">{entry.total_points}</span>
                  <span className="text-white/30 text-xs"> pts</span>
                </div>
                {entry.streak >= 2 && (
                  <span className="text-orange-400 text-xs">🔥{entry.streak}</span>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
