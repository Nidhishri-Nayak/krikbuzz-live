import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquare } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'
import { Ball } from '../types'
import clsx from 'clsx'

function CommentaryItem({ ball, isLatest }: { ball: Ball; isLatest: boolean }) {
  const overStr = `${ball.over}.${ball.ball_in_over}`

  const badgeColor = clsx({
    'bg-red-500/20 text-red-400': ball.is_wicket,
    'bg-neon-green/20 text-neon-green': ball.is_six,
    'bg-blue-500/20 text-blue-400': ball.is_boundary && !ball.is_six,
    'bg-yellow-500/20 text-yellow-400': ball.extra_type === 'wide' || ball.extra_type === 'noball',
    'bg-white/5 text-white/50': !ball.is_wicket && !ball.is_six && !ball.is_boundary && !ball.extra_type,
  })

  const runLabel = ball.is_wicket
    ? 'W'
    : ball.extra_type === 'wide'
    ? 'Wd'
    : ball.extra_type === 'noball'
    ? 'NB'
    : String(ball.total_runs)

  return (
    <motion.div
      initial={isLatest ? { opacity: 0, x: -20 } : false}
      animate={{ opacity: 1, x: 0 }}
      className={clsx(
        'flex gap-3 p-3 rounded-xl transition-all',
        isLatest ? 'bg-neon-green/5 border border-neon-green/20' : 'hover:bg-white/3'
      )}
    >
      <div className="flex-shrink-0 flex flex-col items-center gap-1">
        <span className="text-white/30 text-xs font-mono">{overStr}</span>
        <div
          className={clsx(
            'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border',
            badgeColor
          )}
        >
          {runLabel}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white/80 leading-relaxed">
          {ball.commentary || '—'}
        </p>
        {ball.is_wicket && (
          <p className="text-xs text-red-400 mt-0.5 font-medium">
            ⚡ {ball.dismissed_batsman} · {ball.wicket_type}
          </p>
        )}
      </div>
    </motion.div>
  )
}

export default function Commentary() {
  const { balls } = useMatchStore()
  const recent = balls.slice(0, 20)

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="w-5 h-5 text-neon-green" />
        <h3 className="font-bold text-white">Ball-by-Ball Commentary</h3>
      </div>

      {recent.length === 0 ? (
        <div className="text-center py-8 text-white/30">
          <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>Waiting for the first delivery...</p>
        </div>
      ) : (
        <div className="space-y-1 max-h-[500px] overflow-y-auto pr-1">
          <AnimatePresence>
            {recent.map((ball, i) => (
              <CommentaryItem key={ball.seq} ball={ball} isLatest={i === 0} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
