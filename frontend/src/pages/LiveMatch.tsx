import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Brain, Target, MessageCircle, ArrowRight } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'
import { useWebSocket } from '../hooks/useWebSocket'
import ScoreBoard from '../components/ScoreBoard'
import Commentary from '../components/Commentary'
import PlayerStats from '../components/PlayerStats'
import AskMatch from '../components/AskMatch'
import VoiceCommentary from '../components/VoiceCommentary'
import FanReactions from '../components/FanReactions'
import WinProbability from '../components/WinProbability'
import MatchHighlights from '../components/MatchHighlights'
import RunProgressChart from '../components/RunProgressChart'
import api from '../utils/api'

export default function LiveMatch() {
  const { matchId = 'demo' } = useParams()
  const { setMatch, setBalls } = useMatchStore()

  const loadData = async () => {
    // Load match state - try multiple endpoint patterns
    const matchEndpoints = [
      `/matches/${matchId}`,
      `/matches/${matchId}/state`,
    ]
    for (const endpoint of matchEndpoints) {
      try {
        const r = await api.get(endpoint)
        if (r.data) {
          setMatch(r.data)
          break
        }
      } catch { continue }
    }

    // Load balls
    try {
      const r = await api.get(`/matches/${matchId}/balls?since=0`)
      const raw = r.data
      const list = Array.isArray(raw) ? raw
        : Array.isArray(raw?.balls) ? raw.balls
        : []
      if (list.length > 0) setBalls(list)
    } catch (e) { console.warn('balls:', e) }
  }

  useEffect(() => {
    loadData()
    const t = setInterval(loadData, 10000)
    return () => clearInterval(t)
  }, [matchId])

  useWebSocket({ matchId })

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link to={`/match/${matchId}/intelligence`}
          className="flex items-center gap-1.5 text-sm bg-purple-500/10 border border-purple-500/30 text-purple-400 px-3 py-1.5 rounded-full hover:bg-purple-500/20 transition-all">
          <Brain className="w-3.5 h-3.5" /> AI Intel <ArrowRight className="w-3 h-3" />
        </Link>
        <Link to={`/match/${matchId}/predict`}
          className="flex items-center gap-1.5 text-sm bg-neon-green/10 border border-neon-green/30 text-neon-green px-3 py-1.5 rounded-full hover:bg-neon-green/20 transition-all">
          <Target className="w-3.5 h-3.5" /> Predict <ArrowRight className="w-3 h-3" />
        </Link>
        <Link to={`/match/${matchId}/community`}
          className="flex items-center gap-1.5 text-sm bg-blue-500/10 border border-blue-500/30 text-blue-400 px-3 py-1.5 rounded-full hover:bg-blue-500/20 transition-all">
          <MessageCircle className="w-3.5 h-3.5" /> Fan Hub <ArrowRight className="w-3 h-3" />
        </Link>
        <div className="ml-auto"><VoiceCommentary /></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <ScoreBoard />
          <WinProbability />
          <RunProgressChart />
          <PlayerStats />
          <Commentary />
          <MatchHighlights />
        </div>
        <div className="space-y-4">
          <FanReactions />
          <AskMatch matchId={matchId} />
        </div>
      </div>
    </div>
  )
}
