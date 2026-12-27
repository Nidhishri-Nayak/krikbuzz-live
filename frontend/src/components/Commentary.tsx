import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquare } from 'lucide-react'
import { useMatchStore, NormalizedBall } from '../store/matchStore'
import clsx from 'clsx'

function CommentaryItem({ ball, isLatest }: { ball: NormalizedBall; isLatest: boolean }) {
  const isWide = ball.extra_type === 'wd' || ball.extra_type === 'wide'
  const isNB = ball.extra_type === 'nb' || ball.extra_type === 'noball'
  const badgeColor = clsx({
    'bg-red-500/20 text-red-400 border-red-500/30': ball.is_wicket,
    'bg-yellow-500/20 text-yellow-400 border-yellow-500/30': ball.is_six,
    'bg-blue-500/20 text-blue-400 border-blue-500/30': ball.is_boundary && !ball.is_six,
    'bg-orange-500/20 text-orange-400 border-orange-500/30': isWide || isNB,
    'bg-white/5 text-white/50 border-white/10': !ball.is_wicket && !ball.is_six && !ball.is_boundary && !isWide && !isNB,
  })
  const label = ball.is_wicket ? 'W' : isWide ? 'Wd' : isNB ? 'NB' : String(ball.total_runs)

  return (
    <motion.div
      initial={isLatest ? { opacity: 0, y: -10 } : false}
      animate={{ opacity: 1, y: 0 }}
      className={clsx('flex gap-3 p-3 rounded-xl', {
        'bg-neon-green/5 border border-neon-green/20': isLatest,
        'hover:bg-white/3': !isLatest,
      })}
    >
      <div className="flex-shrink-0 flex flex-col items-center gap-1 pt-0.5">
        <span className="text-white/25 text-xs font-mono">{ball.over}.{ball.ball_in_over}</span>
        <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border', badgeColor)}>
          {label}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        {ball.commentary ? (
          <p className="text-sm text-white/85 leading-relaxed">{ball.commentary}</p>
        ) : (
          <p className="text-sm text-white/40 italic">
            {ball.is_wicket ? `OUT! ${ball.dismissed_batsman} is ${ball.wicket_type}` :
             ball.is_six ? `SIX! ${ball.batsman} launches one out of the park!` :
             ball.is_boundary ? `FOUR! Great shot from ${ball.batsman}!` :
             ball.total_runs === 0 ? `Dot ball from ${ball.bowler}` :
             `${ball.total_runs} run${ball.total_runs !== 1 ? 's' : ''} scored`}
          </p>
        )}
        {ball.is_wicket && (
          <p className="text-xs text-red-400 mt-1 font-semibold">
            💥 {ball.dismissed_batsman} · {ball.wicket_type}
          </p>
        )}
        {ball.is_six && <p className="text-xs text-yellow-400 mt-0.5 font-semibold">🚀 Maximum!</p>}
        {ball.is_boundary && !ball.is_six && <p className="text-xs text-blue-400 mt-0.5 font-semibold">⚡ Boundary!</p>}
      </div>
    </motion.div>
  )
}

export default function Commentary() {
  const { balls } = useMatchStore()
  const recent = balls.slice(0, 25)

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="w-5 h-5 text-neon-green" />
        <h3 className="font-bold text-white">Ball-by-Ball Commentary</h3>
        <span className="text-xs text-white/30 ml-auto">{recent.length} deliveries</span>
      </div>
      {recent.length === 0 ? (
        <div className="text-center py-8 text-white/30">
          <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>Waiting for deliveries...</p>
        </div>
      ) : (
        <div className="space-y-1 max-h-[480px] overflow-y-auto pr-1">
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
