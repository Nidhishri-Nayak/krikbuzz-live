import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Flame, Zap, TrendingDown, Award, AlertTriangle } from 'lucide-react'
import { TurningPoint } from '../types'
import api from '../utils/api'

interface Props {
  matchId: string
  liveEvents?: TurningPoint[]
}

const eventIcons: Record<string, React.ReactNode> = {
  consecutive_wickets: <AlertTriangle className="w-4 h-4 text-red-400" />,
  high_scoring_over: <Flame className="w-4 h-4 text-orange-400" />,
  boundary_burst: <Zap className="w-4 h-4 text-neon-green" />,
  sudden_rate_drop: <TrendingDown className="w-4 h-4 text-yellow-400" />,
  milestone: <Award className="w-4 h-4 text-purple-400" />,
}

const eventColors: Record<string, string> = {
  consecutive_wickets: 'border-red-500/30 bg-red-500/5',
  high_scoring_over: 'border-orange-500/30 bg-orange-500/5',
  boundary_burst: 'border-neon-green/30 bg-neon-green/5',
  sudden_rate_drop: 'border-yellow-500/30 bg-yellow-500/5',
  milestone: 'border-purple-500/30 bg-purple-500/5',
}

export default function TurningPoints({ matchId, liveEvents = [] }: Props) {
  const [events, setEvents] = useState<TurningPoint[]>([])

  useEffect(() => {
    api.get(`/matches/${matchId}/events`).then((res) => {
      setEvents(Array.isArray(res.data) ? res.data : [])
    }).catch((e) => console.error('events load error', e))
  }, [matchId])

  // Add live events
  useEffect(() => {
    if (liveEvents.length > 0) {
      setEvents((prev) => {
        const ids = new Set(prev.map((e) => e.id))
        const newOnes = liveEvents.filter((e) => !ids.has(e.id))
        return [...newOnes, ...prev]
      })
    }
  }, [liveEvents])

  const all = events.slice(0, 20)

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Flame className="w-5 h-5 text-orange-400" />
        <h3 className="font-bold text-white">Turning Point Detector</h3>
        <span className="text-xs text-white/40 ml-auto">Auto-detected moments</span>
      </div>

      {all.length === 0 ? (
        <div className="text-center py-8 text-white/20">
          <Flame className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Key moments will appear here as the match unfolds</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto">
          <AnimatePresence>
            {all.map((event, i) => (
              <motion.div
                key={event.id || i}
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex gap-3 p-3 rounded-xl border ${
                  eventColors[event.event_type] || 'border-white/10 bg-white/3'
                }`}
              >
                <div className="flex-shrink-0 mt-0.5">
                  {eventIcons[event.event_type] || <Zap className="w-4 h-4 text-white/40" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white/90">{event.description}</p>
                  <p className="text-xs text-white/30 mt-0.5">
                    Inn {event.innings} · Over {event.over + 1} · Ball #{event.seq}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
