import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, Send, Loader2, Sparkles } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'
import api from '../utils/api'

interface QA { question: string; answer: string }

const SUGGESTED = [
  'Who is the top scorer?',
  'How many wickets have fallen?',
  'What is the current run rate?',
  'Who is batting right now?',
  'Which bowler has the most wickets?',
]

export default function AskMatch({ matchId }: { matchId: string }) {
  const { match } = useMatchStore()
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState<QA[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const buildLocalAnswer = (q: string): string | null => {
    if (!match) return null
    const ql = q.toLowerCase()
    const inn = match.innings.find(i => i.innings_number === match.current_innings)
    if (!inn) return null

    if (ql.includes('top scorer') || ql.includes('most runs') || ql.includes('highest score')) {
      const top = [...(inn.batters || [])].sort((a: any, b: any) => b.runs - a.runs)[0]
      if (top) return `Top scorer in innings ${match.current_innings} is ${top.name} with ${top.runs} runs off ${top.balls} balls (SR: ${top.strikeRate?.toFixed(0)}).`
    }
    if (ql.includes('wicket') && (ql.includes('how many') || ql.includes('fallen'))) {
      return `${inn.wickets} wicket${inn.wickets !== 1 ? 's' : ''} have fallen in innings ${match.current_innings}. ${inn.wickets > 0 ? `Last wicket: ${inn.fall_of_wickets[inn.fall_of_wickets.length - 1]?.batter || ''}` : ''}`
    }
    if (ql.includes('run rate') || ql.includes('score')) {
      return `Current score: ${inn.runs}/${inn.wickets} in ${inn.overs} overs. Run rate: ${inn.run_rate}.${match.required_run_rate ? ` Required run rate: ${match.required_run_rate}.` : ''}`
    }
    if (ql.includes('batting') || ql.includes('on strike') || ql.includes('who is bat')) {
      return `${inn.striker} is on strike. ${inn.non_striker} is at the non-striker's end. Current bowler: ${inn.current_bowler}.`
    }
    if (ql.includes('bowler') || ql.includes('wickets') || ql.includes('bowling')) {
      const top = [...(inn.bowlers || [])].sort((a: any, b: any) => b.wickets - a.wickets)[0]
      if (top) return `Best bowler: ${top.name} with ${top.wickets} wicket${top.wickets !== 1 ? 's' : ''} for ${top.runs} runs in ${top.overs} overs (economy: ${top.economy}).`
    }
    if (ql.includes('target') || ql.includes('need') || ql.includes('require')) {
      if (match.target) return `${match.team2} need ${match.target} to win. Currently ${inn.runs}/${inn.wickets} in ${inn.overs} overs. Required run rate: ${match.required_run_rate}.`
      return `${match.team1} scored ${match.innings[0]?.runs ?? 0}/${match.innings[0]?.wickets ?? 0}. ${match.team2} need ${(match.innings[0]?.runs ?? 0) + 1} to win.`
    }
    if (ql.includes('six') || ql.includes('boundary') || ql.includes('four')) {
      return `${match.team1 === inn.batting_team ? match.team1 : match.team2} have hit ${inn.sixes} sixes and ${inn.fours} fours in this innings.`
    }
    if (ql.includes('partnership')) {
      const active = inn.fall_of_wickets
      return `Current over: ${inn.overs}. ${inn.striker} and ${inn.non_striker} are at the crease.`
    }
    return null
  }

  const ask = async (q: string) => {
    if (!q.trim() || loading) return
    setLoading(true)
    setError('')

    // Try local answer first
    const local = buildLocalAnswer(q)
    if (local) {
      setHistory(prev => [{ question: q, answer: local }, ...prev])
      setQuestion('')
      setLoading(false)
      return
    }

    // Try API
    try {
      const { data } = await api.post(`/matches/${matchId}/ask`, { question: q })
      setHistory(prev => [{ question: q, answer: data.answer || data.text || JSON.stringify(data) }, ...prev])
      setQuestion('')
    } catch {
      // Fall back to match data summary
      if (match) {
        const inn = match.innings.find(i => i.innings_number === match.current_innings)
        const answer = inn
          ? `${match.title} · Inn ${match.current_innings}: ${inn.runs}/${inn.wickets} in ${inn.overs} overs (RR: ${inn.run_rate}). Batting: ${inn.striker} & ${inn.non_striker}. Bowling: ${inn.current_bowler}.`
          : 'Match data is loading...'
        setHistory(prev => [{ question: q, answer }, ...prev])
        setQuestion('')
      } else {
        setError('Could not get answer. Try again.')
      }
    }
    setLoading(false)
  }

  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-2">
        <Bot className="w-6 h-6 text-neon-green" />
        <div>
          <h3 className="font-bold text-white">Ask the Match</h3>
          <p className="text-xs text-white/40">Answers from live match data</p>
        </div>
        <Sparkles className="w-4 h-4 text-neon-green/50 ml-auto" />
      </div>

      <div className="flex flex-wrap gap-2">
        {SUGGESTED.map(s => (
          <button key={s} onClick={() => ask(s)}
            className="text-xs bg-white/5 hover:bg-neon-green/10 hover:text-neon-green border border-white/10 hover:border-neon-green/30 px-3 py-1.5 rounded-full transition-all">
            {s}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input className="input flex-1 text-sm" placeholder="Ask anything about the match..."
          value={question} onChange={e => setQuestion(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && ask(question)} disabled={loading} />
        <button onClick={() => ask(question)} disabled={!question.trim() || loading}
          className="btn-primary flex-shrink-0 py-3 px-4 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>

      {error && <p className="text-red-400 text-sm bg-red-500/10 px-3 py-2 rounded-lg">{error}</p>}

      <div className="space-y-3 max-h-72 overflow-y-auto">
        <AnimatePresence>
          {history.map((qa, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
              <div className="flex justify-end">
                <div className="bg-neon-green/10 border border-neon-green/20 rounded-2xl rounded-br-sm px-4 py-2 max-w-[85%]">
                  <p className="text-sm text-neon-green">{qa.question}</p>
                </div>
              </div>
              <div className="flex justify-start">
                <div className="bg-white/5 rounded-2xl rounded-bl-sm px-4 py-3 max-w-[85%]">
                  <p className="text-sm text-white/80 leading-relaxed">{qa.answer}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {history.length === 0 && (
          <div className="text-center py-6 text-white/20">
            <Bot className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Ask a question about the match</p>
          </div>
        )}
      </div>
    </div>
  )
}
