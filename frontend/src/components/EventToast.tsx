import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMatchStore } from '../store/matchStore'

interface ToastEvent {
  id: number
  type: 'wicket' | 'six' | 'four' | 'milestone'
  title: string
  subtitle: string
  color: string
  emoji: string
}

export default function EventToast() {
  const { balls } = useMatchStore()
  const [toasts, setToasts] = useState<ToastEvent[]>([])
  const [counter, setCounter] = useState(0)

  useEffect(() => {
    if (balls.length === 0) return
    const ball = balls[0]

    let toast: Omit<ToastEvent, 'id'> | null = null

    if (ball.is_wicket) {
      toast = {
        type: 'wicket',
        title: 'WICKET!',
        subtitle: `${ball.dismissed_batsman} is ${ball.wicket_type}! ${ball.bowler} strikes!`,
        color: 'from-red-600 to-red-900',
        emoji: '💥',
      }
    } else if (ball.is_six) {
      toast = {
        type: 'six',
        title: 'SIX!',
        subtitle: `${ball.batsman} launches one out of the park!`,
        color: 'from-yellow-500 to-orange-700',
        emoji: '🚀',
      }
    } else if (ball.is_boundary) {
      toast = {
        type: 'four',
        title: 'FOUR!',
        subtitle: `${ball.batsman} finds the gap!`,
        color: 'from-blue-500 to-blue-800',
        emoji: '⚡',
      }
    } else if (ball.score_runs > 0 && ball.score_runs % 50 === 0) {
      toast = {
        type: 'milestone',
        title: `${ball.score_runs} RUNS!`,
        subtitle: 'Team milestone reached!',
        color: 'from-neon-green/80 to-green-800',
        emoji: '🏏',
      }
    }

    if (toast) {
      const id = Date.now() + counter
      setCounter(c => c + 1)
      setToasts(prev => [{ ...toast!, id }, ...prev].slice(0, 3))
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id))
      }, 4000)
    }
  }, [balls[0]?.seq])

  return (
    <div className="fixed top-20 right-4 z-50 space-y-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map(toast => (
          <motion.div
            key={toast.id}
            initial={{ x: 120, opacity: 0, scale: 0.8 }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            exit={{ x: 120, opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className={`bg-gradient-to-r ${toast.color} rounded-2xl px-5 py-4 
                        shadow-2xl border border-white/20 min-w-64 max-w-72`}
          >
            <div className="flex items-center gap-3">
              <span className="text-3xl">{toast.emoji}</span>
              <div>
                <p className="text-white font-black text-xl leading-tight">{toast.title}</p>
                <p className="text-white/80 text-xs mt-0.5 leading-snug">{toast.subtitle}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
