import { motion } from 'framer-motion'
import { Trophy, Star, Zap, Crown } from 'lucide-react'
import { LeaderboardEntry } from '../types'

interface Badge {
  icon: React.ReactNode
  label: string
  color: string
  bg: string
  minAccuracy: number
  minPredictions: number
}

const BADGES: Badge[] = [
  {
    icon: <Crown className="w-4 h-4" />,
    label: 'Legend',
    color: 'text-purple-400',
    bg: 'bg-purple-500/20 border-purple-500/50',
    minAccuracy: 70,
    minPredictions: 10,
  },
  {
    icon: <Trophy className="w-4 h-4" />,
    label: 'Gold',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/20 border-yellow-500/50',
    minAccuracy: 50,
    minPredictions: 5,
  },
  {
    icon: <Star className="w-4 h-4" />,
    label: 'Silver',
    color: 'text-gray-400',
    bg: 'bg-gray-500/20 border-gray-500/50',
    minAccuracy: 30,
    minPredictions: 3,
  },
  {
    icon: <Zap className="w-4 h-4" />,
    label: 'Bronze',
    color: 'text-orange-400',
    bg: 'bg-orange-500/20 border-orange-500/50',
    minAccuracy: 0,
    minPredictions: 1,
  },
]

export function getBadge(entry: LeaderboardEntry): Badge | null {
  if (entry.total_predictions === 0) return null
  const accuracy = (entry.correct_predictions / entry.total_predictions) * 100
  return BADGES.find(b =>
    accuracy >= b.minAccuracy && entry.total_predictions >= b.minPredictions
  ) || null
}

interface Props {
  entries: LeaderboardEntry[]
}

export default function BadgeSystem({ entries }: Props) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="w-5 h-5 text-yellow-400" />
        <h3 className="font-bold text-white">Fan Battle Arena</h3>
        <span className="text-xs text-white/40 ml-auto">Badges & Rankings</span>
      </div>

      {/* Badge legend */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {BADGES.map(b => (
          <div key={b.label} className={`flex flex-col items-center gap-1 p-2 rounded-xl border ${b.bg}`}>
            <span className={b.color}>{b.icon}</span>
            <span className={`text-xs font-bold ${b.color}`}>{b.label}</span>
          </div>
        ))}
      </div>

      {/* Leaderboard with badges */}
      <div className="space-y-2">
        {entries.length === 0 ? (
          <p className="text-white/30 text-sm text-center py-4">No predictions yet</p>
        ) : (
          entries.map((entry, i) => {
            const badge = getBadge(entry)
            const accuracy = entry.total_predictions > 0
              ? Math.round((entry.correct_predictions / entry.total_predictions) * 100)
              : 0

            return (
              <motion.div
                key={entry.user_id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 p-3 bg-white/3 rounded-xl border border-white/5"
              >
                {/* Rank */}
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                  i === 0 ? 'bg-yellow-400/20 text-yellow-400' :
                  i === 1 ? 'bg-gray-400/20 text-gray-400' :
                  i === 2 ? 'bg-orange-400/20 text-orange-400' :
                  'bg-white/5 text-white/40'
                }`}>
                  {i + 1}
                </span>

                {/* Name + badge */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold truncate">{entry.user_name}</span>
                    {badge && (
                      <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${badge.bg} ${badge.color}`}>
                        {badge.icon}
                        {badge.label}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs text-white/30">{accuracy}% accurate</span>
                    {entry.streak >= 2 && (
                      <span className="text-xs text-orange-400">🔥 {entry.streak} streak</span>
                    )}
                  </div>
                </div>

                {/* Points */}
                <div className="text-right flex-shrink-0">
                  <p className="text-neon-green font-black">{entry.total_points}</p>
                  <p className="text-white/30 text-xs">pts</p>
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </div>
  )
}
