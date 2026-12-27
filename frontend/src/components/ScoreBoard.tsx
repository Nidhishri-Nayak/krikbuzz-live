import { motion, AnimatePresence } from 'framer-motion'
import { Wifi, WifiOff, Users, Activity } from 'lucide-react'
import { useMatchStore, NormalizedBall } from '../store/matchStore'
import clsx from 'clsx'

function BallBadge({ ball }: { ball: NormalizedBall }) {
  const isWide = ball.extra_type === 'wd' || ball.extra_type === 'wide'
  const isNB = ball.extra_type === 'nb' || ball.extra_type === 'noball'
  const cls = clsx('w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border-2', {
    'bg-red-500/30 border-red-500 text-red-300': ball.is_wicket,
    'bg-yellow-500/30 border-yellow-400 text-yellow-300': ball.is_six,
    'bg-blue-500/30 border-blue-400 text-blue-300': ball.is_boundary && !ball.is_six,
    'bg-orange-500/30 border-orange-400 text-orange-300': isWide || isNB,
    'bg-white/5 border-white/20 text-white/60': !ball.is_wicket && !ball.is_six && !ball.is_boundary && !isWide && !isNB,
  })
  const label = ball.is_wicket ? 'W' : isWide ? 'Wd' : isNB ? 'NB' : String(ball.total_runs)
  return <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className={cls}>{label}</motion.div>
}

export default function ScoreBoard() {
  const { match, balls, activeFans, connectionStatus } = useMatchStore()

  if (!match) {
    return (
      <div className="card text-center py-10">
        <div className="animate-spin w-8 h-8 border-2 border-neon-green border-t-transparent rounded-full mx-auto mb-3" />
        <p className="text-white/40">Loading match...</p>
      </div>
    )
  }

  const currentInn = match.innings.find((i) => i.innings_number === match.current_innings)
  const prevInn = match.innings.find((i) => i.innings_number === match.current_innings - 1)
  const latestBall = balls[0]
  const legalBalls = balls.filter((b) => b.is_legal && b.innings === match.current_innings).slice(0, 6)

  const runs = currentInn?.runs ?? 0
  const wickets = currentInn?.wickets ?? 0
  const overs = currentInn?.overs ?? '0.0'
  const rr = currentInn?.run_rate ?? 0
  const striker = currentInn?.striker || latestBall?.batsman || '—'
  const bowler = currentInn?.current_bowler || latestBall?.bowler || '—'

  return (
    <div className="card space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="live-badge">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            {match.status === 'live' ? 'LIVE' : match.status.toUpperCase()}
          </span>
          <span className="text-white/40 text-sm">{match.overs_per_innings} overs</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-white/50">
          <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{activeFans + match.viewers}</span>
          <span className={connectionStatus === 'connected' ? 'text-neon-green' : 'text-red-400'}>
            {connectionStatus === 'connected' ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          </span>
        </div>
      </div>

      {/* Title */}
      <h2 className="text-lg font-bold text-white text-center">{match.title}</h2>
      {match.result && <p className="text-neon-green text-sm font-semibold text-center">{match.result}</p>}

      {/* Both innings scores */}
      <div className="grid grid-cols-2 gap-3">
        {[match.team1, match.team2].map((team, idx) => {
          const inn = match.innings[idx]
          const isCurrent = (idx + 1) === match.current_innings
          return (
            <div key={idx} className={clsx('rounded-2xl p-4 text-center', {
              'bg-neon-green/5 border-2 border-neon-green/40': isCurrent,
              'bg-white/3 border border-white/10': !isCurrent,
            })}>
              <p className={clsx('text-sm font-bold mb-1 truncate', isCurrent ? 'text-neon-green' : 'text-white/60')}>
                {team}
              </p>
              {inn ? (
                <>
                  <AnimatePresence mode="wait">
                    <motion.p key={`${inn.runs}-${inn.wickets}`}
                      initial={{ scale: 1.2 }} animate={{ scale: 1 }}
                      className="text-3xl font-black text-white">
                      {inn.runs}/{inn.wickets}
                    </motion.p>
                  </AnimatePresence>
                  <p className="text-white/40 text-xs mt-0.5">{inn.overs} ov</p>
                  {isCurrent && match.target && (
                    <p className="text-yellow-400 text-xs font-semibold mt-1">
                      Need {Math.max(0, match.target - inn.runs)} off {(match.overs_per_innings * 6 - inn.legal_balls)} balls
                    </p>
                  )}
                </>
              ) : (
                <p className="text-2xl font-black text-white/20">— /—</p>
              )}
            </div>
          )
        })}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2">
        <div className="stat-card text-center">
          <p className="text-white/40 text-xs mb-0.5">Run Rate</p>
          <p className="text-neon-green font-bold text-sm">{rr}</p>
        </div>
        <div className="stat-card text-center">
          <p className="text-white/40 text-xs mb-0.5">Innings</p>
          <p className="text-white font-bold text-sm">{match.current_innings}/2</p>
        </div>
        {match.required_run_rate ? (
          <div className="stat-card text-center">
            <p className="text-white/40 text-xs mb-0.5">Req RR</p>
            <p className="text-yellow-400 font-bold text-sm">{match.required_run_rate}</p>
          </div>
        ) : (
          <div className="stat-card text-center">
            <p className="text-white/40 text-xs mb-0.5">Extras</p>
            <p className="text-white font-bold text-sm">{currentInn?.extras ?? 0}</p>
          </div>
        )}
      </div>

      {/* Current players */}
      <div className="bg-navy-800 rounded-xl p-3 border border-white/5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1">
            <p className="text-xs text-white/30 mb-0.5">🏏 Batting</p>
            <p className="font-semibold text-white text-sm">{striker}</p>
            {currentInn && (() => {
              const b = currentInn.batters.find((b: any) => b.name === striker && !b.out)
              return b ? <p className="text-xs text-white/40">{b.runs} ({b.balls})</p> : null
            })()}
          </div>
          <Activity className="w-4 h-4 text-neon-green flex-shrink-0" />
          <div className="flex-1 text-right">
            <p className="text-xs text-white/30 mb-0.5">🎯 Bowling</p>
            <p className="font-semibold text-white text-sm">{bowler}</p>
            {currentInn && (() => {
              const b = currentInn.bowlers.find((b: any) => b.name === bowler)
              return b ? <p className="text-xs text-white/40">{b.wickets}w/{b.runs}r</p> : null
            })()}
          </div>
        </div>
      </div>

      {/* This over */}
      {legalBalls.length > 0 && (
        <div>
          <p className="text-xs text-white/30 mb-2 uppercase tracking-wider font-medium">This Over</p>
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
