import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Zap, Radio, Brain, TrendingUp, Shield, ChevronRight, Activity, Trophy, MessageCircle } from 'lucide-react'
import api from '../utils/api'

function MatchCard({ raw }: { raw: any }) {
  const teams = raw.teams || [raw.team1?.name || 'Team 1', raw.team2?.name || 'Team 2']
  const state = raw.state || raw
  const innings = state.innings || []
  const isLive = raw.status === 'live' || (state.result === null || state.result === undefined)
  const title = raw.title || raw.match?.title || `${teams[0]} vs ${teams[1]}`
  const id = raw.id || raw.match?.id || 'demo'
  const result = state.result || raw.result

  return (
    <Link to={`/match/${id}`}>
      <motion.div whileHover={{ scale: 1.02, y: -2 }}
        className="card cursor-pointer hover:border-neon-green/30 transition-all">
        <div className="flex items-center justify-between mb-3">
          {isLive && !result ? (
            <span className="live-badge">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />LIVE
            </span>
          ) : (
            <span className="text-xs bg-gray-500/20 text-gray-400 px-2.5 py-1 rounded-full font-semibold">
              {result ? 'Final' : 'Upcoming'}
            </span>
          )}
          <span className="text-xs text-white/30">{raw.oversPerInnings || raw.overs_per_innings || 20} overs</span>
        </div>

        <h3 className="font-bold text-white mb-3">{title}</h3>

        {innings.length > 0 ? (
          <div className="space-y-2">
            {innings.map((inn: any, i: number) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: i === 0 ? '#00ff88' : '#fbbf24' }} />
                  <span className="text-sm font-medium text-white/80">{inn.battingTeam}</span>
                </div>
                <span className="font-bold text-white">
                  {inn.runs}/{inn.wickets}
                  <span className="text-white/40 font-normal text-xs ml-1">({inn.overs})</span>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {teams.map((t: string, i: number) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: i === 0 ? '#00ff88' : '#fbbf24' }} />
                  <span className="text-sm font-medium text-white/80">{t}</span>
                </div>
                <span className="text-white/20 text-sm">Yet to bat</span>
              </div>
            ))}
          </div>
        )}

        {result && <p className="mt-3 text-sm text-neon-green font-medium border-t border-white/5 pt-2">{result}</p>}

        <div className="mt-3 flex items-center text-neon-green text-sm font-medium">
          <span>{isLive && !result ? 'Watch Live' : 'View Match'}</span>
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
        const list = Array.isArray(data) ? data
          : Array.isArray(data?.matches) ? data.matches
          : data ? [data] : []
        setMatches(list)
      })
      .catch(() => setMatches([]))
      .finally(() => setLoading(false))
  }, [])

  const features = [
    { icon: <Radio className="w-6 h-6" />, title: 'Ball-by-Ball Live', desc: 'Every delivery streamed instantly via WebSocket.' },
    { icon: <Brain className="w-6 h-6" />, title: 'AI Intelligence', desc: 'AI-powered commentary and turning point detection.' },
    { icon: <TrendingUp className="w-6 h-6" />, title: 'Win Probability', desc: 'Live win probability updating every ball.' },
    { icon: <Trophy className="w-6 h-6" />, title: 'Prediction Arena', desc: 'Predict runs per over, earn points and climb the leaderboard.' },
    { icon: <MessageCircle className="w-6 h-6" />, title: 'Fan Hub', desc: 'Live chat with AI moderation.' },
    { icon: <Shield className="w-6 h-6" />, title: 'Never Miss a Ball', desc: 'Smart reconnection replays every delivery in order.' },
  ]

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden py-20 md:py-28 px-4">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 20% 50%, #00ff88 0%, transparent 50%), radial-gradient(circle at 80% 50%, #0a4b8c 0%, transparent 50%)',
        }} />
        <div className="relative max-w-5xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center gap-2 bg-neon-green/10 border border-neon-green/30 px-4 py-2 rounded-full text-neon-green text-sm font-medium mb-6">
              <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
              Demo match running live
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-white mb-4 leading-tight">
              KRIKBUZZ<span className="block text-neon-green">LIVE</span>
            </h1>
            <p className="text-xl text-white/60 mb-8">Every Ball. Every Fan. Every Moment.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/match/demo" className="btn-primary text-lg py-4 px-8">
                <Radio className="w-5 h-5 inline mr-2" />Watch Live Demo
              </Link>
              <Link to="/signup" className="btn-secondary text-lg py-4 px-8">Join Free</Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Matches */}
      <section className="max-w-7xl mx-auto px-4 py-10">
        <div className="flex items-center gap-2 mb-5">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <h2 className="text-xl font-bold text-white">Live Matches</h2>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2].map((i) => <div key={i} className="card animate-pulse"><div className="h-40 bg-white/5 rounded-xl" /></div>)}
          </div>
        ) : matches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {matches.map((m, i) => <MatchCard key={m.id || i} raw={m} />)}
          </div>
        ) : (
          <div className="text-center py-16">
            <Activity className="w-16 h-16 mx-auto text-neon-green/30 mb-4" />
            <h3 className="text-xl font-bold text-white/60 mb-2">Starting up...</h3>
            <p className="text-white/30 mb-4">Backend warming up — takes ~30s on first load.</p>
            <button onClick={() => window.location.reload()} className="btn-secondary text-sm py-2 px-5">Refresh</button>
          </div>
        )}
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 py-10 border-t border-white/5">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black mb-2">Built for <span className="text-neon-green">True Fans</span></h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              className="card hover:border-neon-green/20 transition-all">
              <div className="text-neon-green mb-3">{f.icon}</div>
              <h3 className="font-bold text-white mb-1">{f.title}</h3>
              <p className="text-white/40 text-sm">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/5 mt-10 py-8 px-4 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Zap className="w-5 h-5 text-neon-green" />
          <span className="font-black text-white">KRIKBUZZ LIVE</span>
        </div>
        <p className="text-white/20 text-sm">Every Ball. Every Fan. Every Moment.</p>
      </footer>
    </div>
  )
}
