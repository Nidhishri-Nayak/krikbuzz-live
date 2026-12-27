import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Brain, Target, MessageCircle, ArrowRight } from 'lucide-react'
import { ChatMessage, TurningPoint, WsMessage } from '../types'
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
import PlayerFormCards from '../components/PlayerFormCards'
import RunProgressChart from '../components/RunProgressChart'
import api from '../utils/api'

export default function LiveMatch() {
  const { matchId = 'demo' } = useParams()
  const { setMatch, setBalls, match } = useMatchStore()
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])

  useEffect(() => {
    const load = async () => {
      try {
        const [matchRes, ballsRes] = await Promise.all([
          api.get(`/matches/${matchId}`),
          api.get(`/matches/${matchId}/balls?since=0`),
        ])
        setMatch(matchRes.data)
        setBalls(ballsRes.data.balls)
      } catch (err) {
        console.error('Failed to load match', err)
      }
    }
    load()
  }, [matchId])

  useWebSocket({
    matchId,
    onChat: (data: WsMessage) => {
      setChatMessages(prev => [...prev, {
        id: data.id as number,
        match_id: matchId,
        user_id: data.user_id as number,
        user_name: data.user_name as string,
        text: data.text as string,
        created_at: data.created_at as string,
      }])
    },
    onMatchEnd: () => {
      api.get(`/matches/${matchId}`).then(r => setMatch(r.data))
    },
  })

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      {/* Top bar */}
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
        {/* Voice Commentary toggle */}
        <div className="ml-auto">
          <VoiceCommentary />
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-4">
          <ScoreBoard />
          <WinProbability />
          <RunProgressChart />
          <PlayerStats />
          <PlayerFormCards />
          <Commentary />
          <MatchHighlights />
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <FanReactions />
          <AskMatch matchId={matchId} />
        </div>
      </div>
    </div>
  )
}
