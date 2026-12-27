import { useMatchStore } from '../store/matchStore'
import { motion } from 'framer-motion'
import { Star, Zap, AlertTriangle, Target } from 'lucide-react'
import { Ball } from '../types'

function getHighlightIcon(ball: Ball) {
  if (ball.is_wicket) return <AlertTriangle className="w-4 h-4 text-red-400" />
  if (ball.is_six) return <Zap className="w-4 h-4 text-yellow-400" />
  if (ball.is_boundary) return <Target className="w-4 h-4 text-blue-400" />
  return <Star className="w-4 h-4 text-neon-green" />
}

function getHighlightLabel(ball: Ball) {
  if (ball.is_wicket) return `WICKET! ${ball.dismissed_batsman} ${ball.wicket_type}`
  if (ball.is_six) return `SIX! ${ball.batsman} launches one out of the park`
  if (ball.is_boundary) return `FOUR! ${ball.batsman} finds the boundary`
  return `Notable delivery`
}

function getHighlightColor(ball: Ball) {
  if (ball.is_wicket) return 'border-red-500/30 bg-red-500/5'
  if (ball.is_six) return 'border-yellow-500/30 bg-yellow-500/5'
  if (ball.is_boundary) return 'border-blue-500/30 bg-blue-500/5'
  return 'border-neon-green/20 bg-neon-green/5'
}

export default function MatchHighlights() {
  const { balls } = useMatchStore()

  // Auto-select top highlights: wickets, sixes, fours
  const highlights = balls
    .filter(b => b.is_wicket || b.is_six || b.is_boundary)
    .slice(0, 10)

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Star className="w-5 h-5 text-yellow-400" />
        <h3 className="font-bold text-white">Match Highlights</h3>
        <span className="text-xs text-white/40 ml-auto">Top moments</span>
      </div>

      {highlights.length === 0 ? (
        <div className="text-center py-6 text-white/20">
          <Star className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Highlights will appear as the match progresses</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {highlights.map((ball, i) => (
            <motion.div
              key={ball.seq}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`flex gap-3 p-3 rounded-xl border ${getHighlightColor(ball)}`}
            >
              <div className="flex-shrink-0 mt-0.5">
                {getHighlightIcon(ball)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">
                  {getHighlightLabel(ball)}
                </p>
                <p className="text-xs text-white/40 mt-0.5">
                  Over {ball.over}.{ball.ball_in_over} · Score {ball.score_runs}/{ball.score_wickets}
                </p>
                {ball.commentary && (
                  <p className="text-xs text-white/50 mt-1 italic">"{ball.commentary}"</p>
                )}
              </div>
              <div className="flex-shrink-0 text-right">
                <span className={`text-lg font-black ${
                  ball.is_wicket ? 'text-red-400' :
                  ball.is_six ? 'text-yellow-400' : 'text-blue-400'
                }`}>
                  {ball.is_wicket ? 'W' : `+${ball.total_runs}`}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
