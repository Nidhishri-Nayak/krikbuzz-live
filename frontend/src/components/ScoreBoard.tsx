import { motion, AnimatePresence } from 'framer-motion'
import { Wifi, WifiOff, Users, Activity } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'
import { Ball } from '../types'
import clsx from 'clsx'

function BallBadge({ ball }: { ball: Ball }) {
  const cls = clsx('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border', {
    'bg-red-500/20 border-red-500/50 text-red-400': ball.is_wicket,
    'bg-neon-green/20 border-neon-green/50 text-neon-green': ball.is_six,
    'bg-blue-500/20 border-blue-500/50 text-blue-400': ball.is_boundary && !ball.is_six,
    'bg-yellow-500/20 border-yellow-500/50 text-yellow-400': ball.extra_type === 'wide' || ball.extra_type === 'wd' || ball.extra_type === 'noball' || ball.extra_type === 'nb',
    'bg-white/5 border-white/10 text-white/60': !ball.is_wicket && !ball.is_six && !ball.is_boundary && !ball.extra_type,
  })
  const label = ball.is_wicket ? 'W'
    : (ball.extra_type === 'wide' || ball.extra_type === 'wd') ? 'Wd'
    : (ball.extra_type === 'noball' || ball.extra_type === 'nb') ? 'NB'
    : String(ball.total_runs ?? 0)

  return (
    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className={cls}>
      {label}
    </motion.div>
  )
}

export default function ScoreBoard() {
  const { match, balls, activeFans, connectionStatus } = useMatchStore()

  if (!match) {
    return (
      <div className="card">
        <div className="animate-pulse space-y-3">
          <div className="h-6 bg-white/5 rounded w-24" />
          <div className="h-32 bg-white/5 rounded-xl" />
        </div>
        <p className="text-white/40 text-sm text-center mt-4">Loading match data...</p>
      </div>
    )
  }

  const safeBalls = Array.isArray(balls) ? balls : []
  const innings = Array.isArray(match.innings_list) ? match.innings_list : []

  // Get current score from latest ball (most reliable source)
  const latestBall = safeBalls[0]
  const currentInnNum = match.current_innings || 1
  const currentInn = innings.find((i) => i.innings_number === currentInnNum)

  // Use latest ball for live score, fall back to innings data
  const runs = latestBall?.score_runs ?? currentInn?.total_runs ?? 0
  const wickets = latestBall?.score_wickets ?? currentInn?.total_wickets ?? 0
  const overs = latestBall?.score_overs ?? currentInn?.total_overs ?? 0
  const target = currentInn?.target
  const rr = overs > 0 ? (runs / overs).toFixed(2) : '0.00'

  const legalBalls = safeBalls
    .filter((b) => b.is_legal !== false && b.innings === currentInnNum)
    .slice(0, 6)

  const team1 = match.team1
  const team2 = match.team2

  return (
    <div className="card space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3 flex-wrap">
          {match.status === 'live' ? (
            <span className="live-badge">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              LIVE
            </span>
          ) : match.status === 'completed' ? (
            <span className="text-xs bg-gray-500/20 text-gray-400 px-2.5 py-1 rounded-full font-semibold uppercase">Completed</span>
          ) : (
            <span className="text-xs bg-blue-500/20 text-blue-400 px-2.5 py-1 rounded-full font-semibold uppercase">Upcoming</span>
          )}
          <span className="text-white/50 text-sm">{match.match_type} · {match.venue}</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-white/50">
          <span className="flex items-center gap-1.5"><Users className="w-4 h-4" />{activeFans}</span>
          <span className={clsx('flex items-center gap-1', {
            'text-neon-green': connectionStatus === 'connected',
            'text-red-400': connectionStatus === 'disconnected' || connectionStatus === 'error',
            'text-yellow-400': connectionStatus === 'connecting',
          })}>
            {connectionStatus === 'connected' ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          </span>
        </div>
      </div>

      {/* Title */}
      <div className="text-center">
        <h2 className="text-xl font-bold text-white">{match.title}</h2>
        {match.result && <p className="text-neon-green text-sm mt-1 font-medium">{match.result}</p>}
      </div>

      {/* Live Score */}
      <div className="bg-neon-green/5 border border-neon-green/30 rounded-2xl p-6 text-center">
        <div className="flex items-center justify-center gap-4 mb-2">
          <span className="text-sm font-semibold" style={{ color: (currentInnNum === 1 ? team1?.color : team2?.color) || '#00ff88' }}>
            {(currentInnNum === 1 ? team1?.name : team2?.name) || `Team ${currentInnNum}`}
          </span>
          <span className="text-white/20">batting</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={`${runs}-${wickets}`}
            initial={{ scale: 1.2, color: '#00ff88' }}
            animate={{ scale: 1, color: '#ffffff' }}
            transition={{ duration: 0.3 }}
            className="text-6xl font-black text-white"
          >
            {runs}/{wickets}
          </motion.div>
        </AnimatePresence>
        <p className="text-white/50 mt-2">{Number(overs).toFixed(1)} overs</p>
        {target && (
          <p className="text-yellow-400 font-semibold mt-1">
            Target: {target} · Need {Math.max(0, target - runs)} more
          </p>
        )}
      </div>

      {/* Both teams */}
      {innings.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {innings.map((inn, idx) => {
            const teamName = idx === 0 ? (team1?.name ?? 'Team 1') : (team2?.name ?? 'Team 2')
            const teamColor = idx === 0 ? (team1?.color ?? '#00ff88') : (team2?.color ?? '#fbbf24')
            const isCurrent = inn.innings_number === currentInnNum
            return (
              <div key={idx} className={clsx('rounded-xl p-3 text-center', {
                'bg-neon-green/5 border border-neon-green/20': isCurrent,
                'bg-white/3 border border-white/5': !isCurrent,
              })}>
                <p className="text-xs font-semibold mb-1 truncate" style={{ color: teamColor }}>{teamName}</p>
                <p className="text-xl font-black text-white">{inn.total_runs}/{inn.total_wickets}</p>
                <p className="text-white/40 text-xs">{Number(inn.total_overs).toFixed(1)} ov</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="stat-card text-center">
          <p className="text-white/40 text-xs mb-1">Run Rate</p>
          <p className="text-neon-green font-bold">{rr}</p>
        </div>
        <div className="stat-card text-center">
          <p className="text-white/40 text-xs mb-1">Innings</p>
          <p className="text-white font-bold">{currentInnNum} of 2</p>
        </div>
        <div className="stat-card text-center">
          <p className="text-white/40 text-xs mb-1">Extras</p>
          <p className="text-white font-bold">{currentInn?.extras ?? 0}</p>
        </div>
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
          <p className="text-xs text-white/40 mb-2 font-medium uppercase tracking-wider">This Over</p>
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
