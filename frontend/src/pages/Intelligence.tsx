import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Brain, Sparkles, FileText, Loader2 } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'
import { useWebSocket } from '../hooks/useWebSocket'
import { TurningPoint, WsMessage } from '../types'
import ScoreBoard from '../components/ScoreBoard'
import StadiumPulse from '../components/StadiumPulse'
import TurningPoints from '../components/TurningPoints'
import WinProbability from '../components/WinProbability'
import MatchHighlights from '../components/MatchHighlights'
import PlayerFormCards from '../components/PlayerFormCards'
import api from '../utils/api'

export default function Intelligence() {
  const { matchId = 'demo' } = useParams()
  const { setMatch, setBalls } = useMatchStore()
  const [summary, setSummary] = useState('')
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [liveTurningPoints, setLiveTurningPoints] = useState<TurningPoint[]>([])

  useEffect(() => {
    Promise.all([
      api.get(`/matches/${matchId}`),
      api.get(`/matches/${matchId}/balls?since=0`),
    ]).then(([m, b]) => {
      setMatch(m.data)
      setBalls(b.data.balls)
    }).catch((e) => console.error('match load error', e))
  }, [matchId])

  useWebSocket({
    matchId,
    onTurningPoint: (data: WsMessage) => {
      setLiveTurningPoints(prev => [data as unknown as TurningPoint, ...prev])
    },
  })

  const fetchSummary = async () => {
    setSummaryLoading(true)
    try {
      const { data } = await api.get(`/matches/${matchId}/summary`)
      setSummary(data.summary)
    } catch {
      setSummary('Could not generate summary at this time.')
    }
    setSummaryLoading(false)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3">
        <Brain className="w-7 h-7 text-purple-400" />
        <div>
          <h1 className="text-2xl font-black text-white">Krikbuzz Intelligence</h1>
          <p className="text-white/40 text-sm">AI-powered match analysis</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="space-y-4">
          <ScoreBoard />
          <WinProbability />
        </div>
        <div className="space-y-4">
          <StadiumPulse matchId={matchId} />
          <PlayerFormCards />
        </div>
        <div className="space-y-4">
          <TurningPoints matchId={matchId} liveEvents={liveTurningPoints} />
          <MatchHighlights />
        </div>
      </div>

      {/* AI Summary */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-yellow-400" />
          <h3 className="font-bold text-white">AI Match Summary</h3>
          <span className="text-xs text-white/30 ml-auto">Grounded in real match data</span>
        </div>
        {summary ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="bg-white/3 rounded-xl p-4">
            <p className="text-white/80 leading-relaxed text-sm">{summary}</p>
          </motion.div>
        ) : (
          <div className="text-center py-6">
            <FileText className="w-10 h-10 mx-auto text-white/20 mb-3" />
            <p className="text-white/40 text-sm mb-4">Generate an AI-powered match summary</p>
            <button onClick={fetchSummary} disabled={summaryLoading} className="btn-primary text-sm py-2.5 px-5">
              {summaryLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Analyzing...
                </span>
              ) : (
                <><Sparkles className="w-4 h-4 inline mr-1.5" />Generate Summary</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
