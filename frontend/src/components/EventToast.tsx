import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMatchStore } from '../store/matchStore'

interface Toast {
  id: number
  title: string
  subtitle: string
  color: string
  emoji: string
}

export default function EventToast() {
  const { balls } = useMatchStore()
  const [toasts, setToasts] = useState<Toast[]>([])
  // Track the initial load — don't show toasts for historical balls
  const initializedRef = useRef(false)
  const lastShownSeqRef = useRef(0)

  useEffect(() => {
    if (balls.length === 0) return

    // On first load, record the latest seq but don't show any toasts
    if (!initializedRef.current) {
      initializedRef.current = true
      lastShownSeqRef.current = balls[0]?.seq ?? 0
      return
    }

    const ball = balls[0]
    if (!ball || ball.seq <= lastShownSeqRef.current) return
    lastShownSeqRef.current = ball.seq

    // Only show toast for genuinely new balls
    let toast: Omit<Toast, 'id'> | null = null

    if (ball.is_wicket) {
      toast = {
        title: 'WICKET!',
        subtitle: `${ball.dismissed_batsman || 'Batsman'} is ${ball.wicket_type || 'out'}! Bowled by ${ball.bowler || 'bowler'}.`,
        color: 'from-red-700 to-red-900',
        emoji: '💥',
      }
    } else if (ball.is_six) {
      toast = {
        title: 'SIX!',
        subtitle: `${ball.batsman || 'Batsman'} launches one over the ropes!`,
        color: 'from-yellow-600 to-orange-800',
        emoji: '🚀',
      }
    } else if (ball.is_boundary) {
      toast = {
        title: 'FOUR!',
        subtitle: `${ball.batsman || 'Batsman'} finds the gap!`,
        color: 'from-blue-600 to-blue-900',
        emoji: '⚡',
      }
    }

    if (toast) {
      const id = Date.now()
      setToasts(prev => [{ ...toast!, id }, ...prev].slice(0, 2))
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500)
    }
  }, [balls[0]?.seq])

  return (
    <div className="fixed top-20 right-4 z-50 space-y-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div key={t.id}
            initial={{ x: 120, opacity: 0, scale: 0.8 }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            exit={{ x: 120, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className={`bg-gradient-to-r ${t.color} rounded-2xl px-5 py-4 shadow-2xl border border-white/20 min-w-56 max-w-72`}>
            <div className="flex items-center gap-3">
              <span className="text-3xl">{t.emoji}</span>
              <div>
                <p className="text-white font-black text-xl">{t.title}</p>
                <p className="text-white/80 text-xs mt-0.5 leading-snug">{t.subtitle}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
