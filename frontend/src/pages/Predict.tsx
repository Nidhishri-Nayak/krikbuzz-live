import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Target } from 'lucide-react'
import { LeaderboardEntry } from '../types'
import { useMatchStore } from '../store/matchStore'
import { useWebSocket } from '../hooks/useWebSocket'
import ScoreBoard from '../components/ScoreBoard'
import PredictionPanel from '../components/PredictionPanel'
import BadgeSystem from '../components/BadgeSystem'
import api from '../utils/api'

export default function Predict() {
  const { matchId = 'demo' } = useParams()
  const { setMatch, setBalls } = useMatchStore()
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])

  useEffect(() => {
    Promise.all([
      api.get(`/matches/${matchId}`),
      api.get(`/matches/${matchId}/balls?since=0`),
      api.get(`/matches/${matchId}/leaderboard`),
    ]).then(([m, b, l]) => {
      setMatch(m.data)
      setBalls(b.data.balls)
      setLeaderboard(l.data.entries || [])
    }).catch((e) => console.error('match load error', e))
  }, [matchId])

  useWebSocket({ matchId })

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
        <div className="space-y-4">
          <ScoreBoard />
        </div>
        <div className="space-y-4">
          <PredictionPanel matchId={matchId} />
        </div>
        <div className="space-y-4">
          <BadgeSystem entries={leaderboard} />
        </div>
      </div>
    </div>
  )
}
