import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMatchStore } from '../store/matchStore'

const REACTIONS = [
  { emoji: '🔥', label: 'Fire', key: 'fire' },
  { emoji: '😱', label: 'Shocked', key: 'shocked' },
  { emoji: '👏', label: 'Clap', key: 'clap' },
  { emoji: '💪', label: 'Strong', key: 'strong' },
  { emoji: '😢', label: 'Sad', key: 'sad' },
  { emoji: '🏏', label: 'Cricket', key: 'cricket' },
]

interface ReactionCounts {
  [key: string]: number
}

interface FloatingEmoji {
  id: number
  emoji: string
  x: number
}

export default function FanReactions() {
  const { balls } = useMatchStore()
  const [counts, setCounts] = useState<ReactionCounts>({
    fire: 0, shocked: 0, clap: 0, strong: 0, sad: 0, cricket: 0,
  })
  const [floating, setFloating] = useState<FloatingEmoji[]>([])
  const [counter, setCounter] = useState(0)

  // Auto-react to wickets and sixes
  useEffect(() => {
    if (balls.length === 0) return
    const latest = balls[0]
    if (latest.is_wicket) {
      addReaction('shocked')
      addReaction('shocked')
    } else if (latest.is_six) {
      addReaction('fire')
      addReaction('clap')
    } else if (latest.is_boundary) {
      addReaction('clap')
    }
  }, [balls[0]?.seq])

  const addReaction = (key: string) => {
    setCounts(prev => ({ ...prev, [key]: prev[key] + 1 }))
    const emoji = REACTIONS.find(r => r.key === key)?.emoji || '🔥'
    const id = counter + Math.random()
    setCounter(c => c + 1)
    setFloating(prev => [...prev, { id, emoji, x: Math.random() * 80 + 10 }])
    setTimeout(() => setFloating(prev => prev.filter(f => f.id !== id)), 2000)
  }

  const handleClick = (key: string) => {
    addReaction(key)
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xl">⚡</span>
        <h3 className="font-bold text-white">Fan Reactions</h3>
        <span className="text-xs text-white/40 ml-auto">React to the match!</span>
      </div>

      {/* Floating emojis */}
      <div className="relative h-12 mb-3 overflow-hidden">
        <AnimatePresence>
          {floating.map(f => (
            <motion.div
              key={f.id}
              initial={{ opacity: 1, y: 0, scale: 1 }}
              animate={{ opacity: 0, y: -60, scale: 1.5 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.8, ease: 'easeOut' }}
              className="absolute text-2xl pointer-events-none"
              style={{ left: `${f.x}%` }}
            >
              {f.emoji}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Reaction buttons */}
      <div className="grid grid-cols-3 gap-2">
        {REACTIONS.map(r => (
          <motion.button
            key={r.key}
            whileTap={{ scale: 0.85 }}
            whileHover={{ scale: 1.05 }}
            onClick={() => handleClick(r.key)}
            className="flex flex-col items-center gap-1 bg-white/5 hover:bg-white/10 
                       border border-white/10 hover:border-white/20 rounded-xl py-3 
                       transition-all cursor-pointer"
          >
            <span className="text-2xl">{r.emoji}</span>
            <span className="text-xs text-white/50">{counts[r.key]}</span>
          </motion.button>
        ))}
      </div>
    </div>
  )
}
