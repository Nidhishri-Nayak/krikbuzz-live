import { useMatchStore } from '../store/matchStore'
import { motion } from 'framer-motion'
import { Star, Zap, AlertTriangle, Target } from 'lucide-react'

export default function MatchHighlights() {
  const { balls } = useMatchStore()
  const highlights = balls.filter(b => b.is_wicket || b.is_six || b.is_boundary).slice(0, 12)

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Star className="w-5 h-5 text-yellow-400" />
        <h3 className="font-bold text-white">Match Highlights</h3>
        <span className="text-xs text-white/40 ml-auto">{highlights.length} key moments</span>
      </div>
      {highlights.length === 0 ? (
        <div className="text-center py-6 text-white/20">
          <Star className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Key moments appear here as the match progresses</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {highlights.map((ball, i) => (
            <motion.div key={ball.seq} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className={`flex gap-3 p-3 rounded-xl border ${
                ball.is_wicket ? 'border-red-500/30 bg-red-500/5' :
                ball.is_six ? 'border-yellow-500/30 bg-yellow-500/5' :
                'border-blue-500/30 bg-blue-500/5'
              }`}>
              <div className="flex-shrink-0 mt-0.5">
                {ball.is_wicket ? <AlertTriangle className="w-4 h-4 text-red-400" /> :
                 ball.is_six ? <Zap className="w-4 h-4 text-yellow-400" /> :
                 <Target className="w-4 h-4 text-blue-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">
                  {ball.is_wicket ? `WICKET! ${ball.dismissed_batsman} ${ball.wicket_type}` :
                   ball.is_six ? `SIX! ${ball.batsman}` :
                   `FOUR! ${ball.batsman}`}
                </p>
                <p className="text-xs text-white/40 mt-0.5">
                  Over {ball.over}.{ball.ball_in_over} · Score {ball.score_runs}/{ball.score_wickets}
                </p>
                {ball.commentary && <p className="text-xs text-white/50 mt-1 italic line-clamp-1">"{ball.commentary}"</p>}
              </div>
              <div className="flex-shrink-0">
                <span className={`text-lg font-black ${ball.is_wicket ? 'text-red-400' : ball.is_six ? 'text-yellow-400' : 'text-blue-400'}`}>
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
