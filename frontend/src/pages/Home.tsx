import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Zap, Radio, Brain, Users, TrendingUp, Shield, ChevronRight, Activity, Trophy, MessageCircle } from 'lucide-react'
import api from '../utils/api'
import { normalizeMatch } from '../store/matchStore'

function MatchCard({ raw }: { raw: any }) {
  const match = normalizeMatch(raw)
  if (!match) return null

  const innings = Array.isArray(match.innings_list) ? match.innings_list : []
  const isLive = match.status === 'live'
  const teams = raw.teams || []
  const t1name = match.team1?.name ?? teams[0] ?? 'Team 1'
  const t2name = match.team2?.name ?? teams[1] ?? 'Team 2'
  const t1color = match.team1?.color ?? '#00ff88'
  const t2color = match.team2?.color ?? '#fbbf24'

  // For legacy API: use raw score data
  const rawScore = raw.score
  const inn1runs = innings[0]?.total_runs ?? rawScore?.runs ?? null
  const inn1wkts = innings[0]?.total_wickets ?? rawScore?.wickets ?? null
  const inn1overs = innings[0]?.total_overs ?? rawScore?.overs ?? null

  return (
    <Link to={`/match/${match.id}`}>
      <motion.div whileHover={{ scale: 1.02, y: -2 }}
        className="card cursor-pointer hover:border-neon-green/30 transition-all">
        <div className="flex items-center justify-between mb-3">
          {isLive && (
            <span className="live-badge">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              LIVE
            </span>
          )}
          {match.status === 'completed' && (
            <span className="text-xs bg-gray-500/20 text-gray-400 px-2.5 py-1 rounded-full font-semibold">Final</span>
          )}
          {match.status === 'upcoming' && (
            <span className="text-xs bg-blue-500/20 text-blue-400 px-2.5 py-1 rounded-full font-semibold">Upcoming</span>
          )}
          <span className="text-xs text-white/30">{match.match_type}</span>
        </div>

        <h3 className="font-bold text-white mb-3">{match.title}</h3>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: t1color }} />
              <span className="text-sm font-medium">{t1name}</span>
            </div>
            {inn1runs !== null ? (
              <span className="font-bold text-white">
                {inn1runs}/{inn1wkts ?? 0}
                {inn1overs !== null && (
                  <span className="text-white/40 font-normal text-xs ml-1">({Number(inn1overs).toFixed(1)})</span>
                )}
              </span>
            ) : <span className="text-white/20 text-sm">Yet to bat</span>}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: t2color }} />
              <span className="text-sm font-medium">{t2name}</span>
            </div>
            {innings[1] ? (
              <span className="font-bold text-white">
                {innings[1].total_runs}/{innings[1].total_wickets}
                <span className="text-white/40 font-normal text-xs ml-1">({Number(innings[1].total_overs).toFixed(1)})</span>
              </span>
            ) : <span className="text-white/20 text-sm">Yet to bat</span>}
          </div>
        </div>

        {match.result && (
          <p className="mt-3 text-sm text-neon-green font-medium border-t border-white/5 pt-2">{match.result}</p>
        )}

        <div className="mt-3 flex items-center text-neon-green text-sm font-medium">
          <span>{isLive ? 'Watch Live' : 'View Match'}</span>
          <ChevronRight className="w-4 h-4" />
        </div>
      </motion.div>
    </Link>
  )
}

export default function Home() {
  const [matches, setMatches] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/matches')
      .then((res) => {
        const data = res.data
        const list = Array.isArray(data) ? data : (Array.isArray(data?.matches) ? data.matches : [])
        setMatches(list)
      })
      .catch(() => setMatches([]))
      .finally(() => setLoading(false))
  }, [])

  const liveMatches = matches.filter((m) => m.status === 'live')
  const upcomingMatches = matches.filter((m) => m.status === 'upcoming')
  const completedMatches = matches.filter((m) => m.status === 'completed')

  const features = [
    { icon: <Radio className="w-6 h-6" />, title: 'Ball-by-Ball Live', desc: 'Every delivery streamed instantly via WebSocket with under 1-second latency.' },
    { icon: <Brain className="w-6 h-6" />, title: 'Krikbuzz Intelligence', desc: 'AI-powered commentary, momentum analysis and turning point detection.' },
    { icon: <TrendingUp className="w-6 h-6" />, title: 'Stadium Pulse', desc: 'Real-time match momentum visualization built from live ball data.' },
    { icon: <Trophy className="w-6 h-6" />, title: 'Prediction Arena', desc: 'Predict runs per over, earn points and climb the leaderboard.' },
    { icon: <MessageCircle className="w-6 h-6" />, title: 'Fan Hub', desc: 'Live chat with AI moderation and thousands of cricket fans.' },
    { icon: <Shield className="w-6 h-6" />, title: 'Never Miss a Ball', desc: 'Smart reconnection replays every delivery in order, no gaps.' },
  ]

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden py-20 md:py-28 px-4">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 20% 50%, #00ff88 0%, transparent 50%), radial-gradient(circle at 80% 50%, #0a4b8c 0%, transparent 50%)',
        }} />
        <div className="relative max-w-5xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 bg-neon-green/10 border border-neon-green/30 px-4 py-2 rounded-full text-neon-green text-sm font-medium mb-6">
              <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
              Demo match running live
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-white mb-4 leading-tight">
              KRIKBUZZ<span className="block text-neon-green">LIVE</span>
            </h1>
            <p className="text-xl md:text-2xl text-white/60 mb-8 max-w-2xl mx-auto">
              Every Ball. Every Fan. Every Moment.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/match/demo" className="btn-primary text-lg py-4 px-8">
                <Radio className="w-5 h-5 inline mr-2" />
                Watch Live Demo
              </Link>
              <Link to="/signup" className="btn-secondary text-lg py-4 px-8">
                Join Free
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-12">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card animate-pulse"><div className="h-32 bg-white/5 rounded-xl" /></div>
            ))}
          </div>
        ) : (
          <>
            {liveMatches.length > 0 && (
              <div className="mb-10">
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  <h2 className="text-xl font-bold">Live Now</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {liveMatches.map((m) => <MatchCard key={m.id} raw={m} />)}
                </div>
              </div>
            )}
            {upcomingMatches.length > 0 && (
              <div className="mb-10">
                <h2 className="text-xl font-bold mb-4">Upcoming</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {upcomingMatches.map((m) => <MatchCard key={m.id} raw={m} />)}
                </div>
              </div>
            )}
            {completedMatches.length > 0 && (
              <div className="mb-10">
                <h2 className="text-xl font-bold mb-4">Recent Results</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {completedMatches.slice(0, 3).map((m) => <MatchCard key={m.id} raw={m} />)}
                </div>
              </div>
            )}
            {matches.length === 0 && (
              <div className="text-center py-16">
                <Activity className="w-16 h-16 mx-auto text-neon-green/30 mb-4" />
                <h3 className="text-xl font-bold text-white/60 mb-2">Starting up...</h3>
                <p className="text-white/30 mb-4">The backend is warming up. First load takes 30 seconds on free hosting.</p>
                <button onClick={() => window.location.reload()} className="btn-secondary text-sm py-2 px-4">Refresh</button>
              </div>
            )}
          </>
        )}
      </section>

      <section className="max-w-7xl mx-auto px-4 py-12 border-t border-white/5">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-black mb-3">Built for <span className="text-neon-green">True Cricket Fans</span></h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="card hover:border-neon-green/20 transition-all">
              <div className="text-neon-green mb-3">{f.icon}</div>
              <h3 className="font-bold text-white mb-1">{f.title}</h3>
              <p className="text-white/40 text-sm">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/5 mt-16 py-8 px-4 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Zap className="w-5 h-5 text-neon-green" />
          <span className="font-black text-white">KRIKBUZZ LIVE</span>
        </div>
        <p className="text-white/20 text-sm">Every Ball. Every Fan. Every Moment.</p>
      </footer>
    </div>
  )
}
