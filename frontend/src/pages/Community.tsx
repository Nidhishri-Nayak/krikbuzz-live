import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Users } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'
import { useWebSocket } from '../hooks/useWebSocket'
import ScoreBoard from '../components/ScoreBoard'
import FanChat from '../components/FanChat'
import api from '../utils/api'

export default function Community() {
  const { matchId = 'demo' } = useParams()
  const { setMatch, setBalls } = useMatchStore()

  useEffect(() => {
    api.get(`/matches/${matchId}`).then(r => { if (r.data) setMatch(r.data) }).catch(() => {})
    api.get(`/matches/${matchId}/balls?since=0`).then(r => {
      const raw = r.data
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.balls) ? raw.balls : [])
      if (list.length > 0) setBalls(list)
    }).catch(() => {})
  }, [matchId])

  useWebSocket({ matchId })

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3">
        <Users className="w-7 h-7 text-blue-400" />
        <div>
          <h1 className="text-2xl font-black text-white">Fan Community</h1>
          <p className="text-white/40 text-sm">Watch together. Cheer together.</p>
        </div>
      </motion.div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div><ScoreBoard /></div>
        <div className="lg:col-span-2">
          <FanChat matchId={matchId} />
        </div>
      </div>
    </div>
  )
}
