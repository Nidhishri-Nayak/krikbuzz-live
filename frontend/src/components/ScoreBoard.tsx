import { motion, AnimatePresence } from 'framer-motion'
import { Wifi, WifiOff, Users, Activity } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'
import { Ball } from '../types'
import clsx from 'clsx'

function BallBadge({ ball }: { ball: Ball }) {
  const cls = clsx(
    'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border',
    {
      'bg-red-500/20 border-red-500/50 text-red-400': ball.is_wicket,
      'bg-neon-green/20 border-neon-green/50 text-neon-green': ball.is_six,
      'bg-blue-500/20 border-blue-500/50 text-blue-400': ball.is_boundary && !ball.is_six,
      'bg-yellow-500/20 border-yellow-500/50 text-yellow-400':
        ball.extra_type === 'wide' || ball.extra_type === 'noball',
      'bg-white/5 border-white/10 text-white/60': !ball.is_wicket && !ball.is_six && !ball.is_boundary && !ball.extra_type,
    }
  )
  const label = ball.is_wicket
    ? 'W'
    : ball.extra_type === 'wide'
    ? 'Wd'
    : ball.extra_type === 'noball'
    ? 'NB'
    : String(ball.total_runs)

  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      className={cls}
    >
      {label}
    </motion.div>
  )
}

export default function ScoreBoard() {
  const { match, balls, activeFans, connectionStatus } = useMatchStore()

  if (!match) {
    return (
      <div className="card animate-pulse">
        <div className="h-32 bg-white/5 rounded-xl" />
      </div>
    )
  }

  const currentInn = match.innings_list.find(
    (i) => i.innings_number === match.current_innings
  )
  const prevInn = match.innings_list.find(
    (i) => i.innings_number === match.current_innings - 1
  )

  const latestBall = balls[0]
  const runs = currentInn?.total_runs ?? 0
  const wickets = currentInn?.total_wickets ?? 0
  const overs = currentInn?.total_overs ?? 0
  const target = currentInn?.target

  const rr = overs > 0 ? (runs / overs).toFixed(2) : '0.00'

  // Recent over (last 6 legal balls)
  const legalBalls = balls.filter((b) => b.is_legal && b.innings === match.current_innings).slice(0, 6)

  const batting = match.current_innings === 1 ? match.team1 : match.team2
  const bowling = match.current_innings === 1 ? match.team2 : match.team1

  return (
    <div className="card space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {match.status === 'live' ? (
            <span className="live-badge">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              LIVE
            </span>
          ) : match.status === 'completed' ? (
            <span className="text-xs bg-gray-500/20 text-gray-400 px-2.5 py-1 rounded-full font-semibold uppercase">
              Completed
            </span>
          ) : (
            <span className="text-xs bg-blue-500/20 text-blue-400 px-2.5 py-1 rounded-full font-semibold uppercase">
              Upcoming
            </span>
          )}
          <span className="text-white/50 text-sm">{match.match_type} · {match.venue}</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-white/50">
          <span className="flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            {activeFans}
          </span>
          <span
            className={clsx('flex items-center gap-1', {
              'text-neon-green': connectionStatus === 'connected',
              'text-red-400': connectionStatus === 'disconnected' || connectionStatus === 'error',
              'text-yellow-400': connectionStatus === 'connecting',
            })}
          >
            {connectionStatus === 'connected' ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            )}
          </span>
        </div>
      </div>

      {/* Match title */}
      <div className="text-center">
        <h2 className="text-xl font-bold text-white">{match.title}</h2>
        {match.result && (
          <p className="text-neon-green text-sm mt-1 font-medium">{match.result}</p>
        )}
      </div>

      {/* Score display */}
      <div className="grid grid-cols-2 gap-4">
        {[match.team1, match.team2].map((team, idx) => {
          const inn = match.innings_list[idx]
          const isCurrent = match.current_innings === idx + 1
          return (
            <motion.div
              key={team?.id}
              className={clsx('rounded-xl p-4 text-center', {
                'bg-neon-green/5 border border-neon-green/30': isCurrent && match.status === 'live',
                'bg-white/3 border border-white/5': !isCurrent,
              })}
            >
              <p
                className="text-sm font-semibold mb-1"
                style={{ color: team?.color || '#fff' }}
              >
                {team?.short_name || `Team ${idx + 1}`}
              </p>
              {inn ? (
                <div>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={`${inn.total_runs}-${inn.total_wickets}`}
                      initial={{ scale: 1.3, color: '#00ff88' }}
                      animate={{ scale: 1, color: '#ffffff' }}
                      className="text-3xl font-black"
                    >
                      {inn.total_runs}/{inn.total_wickets}
                    </motion.p>
                  </AnimatePresence>
                  <p className="text-white/40 text-xs mt-0.5">
                    {inn.total_overs.toFixed(1)} overs
                    {inn.target ? ` • Target: ${inn.target}` : ''}
                  </p>
                </div>
              ) : (
                <p className="text-3xl font-black text-white/20">— /—</p>
              )}
            </motion.div>
          )
        })}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="stat-card text-center">
          <p className="text-white/40 text-xs mb-1">Run Rate</p>
          <p className="text-neon-green font-bold">{rr}</p>
        </div>
        <div className="stat-card text-center">
          <p className="text-white/40 text-xs mb-1">Innings</p>
          <p className="text-white font-bold">{match.current_innings} of 2</p>
        </div>
        {target ? (
          <div className="stat-card text-center">
            <p className="text-white/40 text-xs mb-1">Need</p>
            <p className="text-yellow-400 font-bold">{target - runs}</p>
          </div>
        ) : (
          <div className="stat-card text-center">
            <p className="text-white/40 text-xs mb-1">Extras</p>
            <p className="text-white font-bold">{currentInn?.extras ?? 0}</p>
          </div>
        )}
      </div>

      {/* Current players */}
      {latestBall && (
        <div className="bg-white/3 rounded-xl p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-white/40 mb-0.5">Batting</p>
              <p className="font-semibold text-white text-sm">{latestBall.batsman || '—'}</p>
            </div>
            <Activity className="w-4 h-4 text-neon-green flex-shrink-0" />
            <div className="text-right">
              <p className="text-xs text-white/40 mb-0.5">Bowling</p>
              <p className="font-semibold text-white text-sm">{latestBall.bowler || '—'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Recent over */}
      {legalBalls.length > 0 && (
        <div>
          <p className="text-xs text-white/40 mb-2 font-medium uppercase tracking-wider">
            This Over
          </p>
          <div className="flex gap-2 flex-wrap">
            {[...legalBalls].reverse().map((ball, i) => (
              <BallBadge key={`${ball.seq}-${i}`} ball={ball} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
