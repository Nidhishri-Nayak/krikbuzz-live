import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useMatchStore } from '../store/matchStore'

export default function LiveTicker() {
  const { match, balls, connectionStatus } = useMatchStore()

  if (!match || match.status !== 'live') return null

  const innings = Array.isArray(match.innings_list) ? match.innings_list : []
  const currentInn = innings.find((i) => i.innings_number === match.current_innings)
  const safeBalls = Array.isArray(balls) ? balls : []
  const latestBall = safeBalls[0]

  const runs = currentInn?.total_runs ?? 0
  const wickets = currentInn?.total_wickets ?? 0
  const overs = currentInn?.total_overs ?? 0
  const rr = overs > 0 ? (runs / overs).toFixed(1) : '0.0'
  const batting = match.current_innings === 1 ? match.team1 : match.team2

  return (
    <div className="bg-navy-900 border-b border-neon-green/20 py-2 px-4 overflow-hidden">
      <div className="max-w-7xl mx-auto flex items-center gap-4">
        <Link to="/match/demo" className="flex items-center gap-2 flex-shrink-0">
          <span className="flex items-center gap-1.5 bg-red-500 text-white text-xs font-black px-2 py-0.5 rounded-full uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
        </Link>

        <Link to="/match/demo" className="flex items-center gap-3 flex-shrink-0 hover:opacity-80">
          <span className="text-sm font-medium text-white/60">
            {batting?.short_name || 'IND'}
          </span>
          <AnimatePresence mode="wait">
            <motion.span
              key={`${runs}-${wickets}`}
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="text-base font-black text-white"
            >
              {runs}/{wickets}
            </motion.span>
          </AnimatePresence>
          <span className="text-white/40 text-sm">({Number(overs).toFixed(1)} ov)</span>
        </Link>

        <span className="text-white/20">|</span>

        <span className="text-sm text-white/50 flex-shrink-0">
          RR: <span className="text-neon-green font-semibold">{rr}</span>
        </span>

        {latestBall?.commentary && (
          <>
            <span className="text-white/20 hidden sm:block">|</span>
            <div className="flex-1 overflow-hidden hidden sm:block">
              <motion.p
                key={latestBall.seq}
                initial={{ x: 60, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.4 }}
                className="text-sm text-white/70 truncate"
              >
                <span className="text-white/30 mr-2">
                  {latestBall.over}.{latestBall.ball_in_over}
                </span>
                {latestBall.commentary}
              </motion.p>
            </div>
          </>
        )}

        <div className="flex-shrink-0">
          <span
            className={`w-2 h-2 rounded-full inline-block ${
              connectionStatus === 'connected' ? 'bg-neon-green' : 'bg-red-500'
            }`}
          />
        </div>
      </div>
    </div>
  )
}
