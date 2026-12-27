import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, Send, Loader2, Sparkles } from 'lucide-react'
import api from '../utils/api'

interface QA {
  question: string
  answer: string
  timestamp: Date
}

const SUGGESTED = [
  'Who is the top scorer?',
  'How many wickets have fallen?',
  'What is the current run rate?',
  'Who is batting right now?',
  'Which bowler has the most wickets?',
  'What happened in the last over?',
]

interface Props {
  matchId: string
}

export default function AskMatch({ matchId }: Props) {
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState<QA[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const ask = async (q: string) => {
    if (!q.trim() || loading) return
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post(`/matches/${matchId}/ask`, { question: q })
      setHistory((prev) => [{ question: q, answer: data.answer, timestamp: new Date() }, ...prev])
      setQuestion('')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to get answer')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-2">
        <Bot className="w-6 h-6 text-neon-green" />
        <div>
          <h3 className="font-bold text-white">Ask the Match</h3>
          <p className="text-xs text-white/40">AI answers grounded in real match data</p>
        </div>
        <Sparkles className="w-4 h-4 text-neon-green/50 ml-auto" />
      </div>

      {/* Suggested questions */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED.map((s) => (
          <button
            key={s}
            onClick={() => ask(s)}
            className="text-xs bg-white/5 hover:bg-neon-green/10 hover:text-neon-green 
                       border border-white/10 hover:border-neon-green/30 
                       px-3 py-1.5 rounded-full transition-all"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          className="input flex-1 text-sm"
          placeholder="Ask anything about the match..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && ask(question)}
          disabled={loading}
        />
        <button
          onClick={() => ask(question)}
          disabled={!question.trim() || loading}
          className="btn-primary flex-shrink-0 py-3 px-4 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>

      {error && (
        <p className="text-red-400 text-sm bg-red-500/10 px-3 py-2 rounded-lg">{error}</p>
      )}

      {/* Q&A history */}
      <div className="space-y-3 max-h-80 overflow-y-auto">
        <AnimatePresence>
          {history.map((qa, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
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

        {history.length === 0 && !loading && (
          <div className="text-center py-6 text-white/20">
            <Bot className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Ask a question about the match</p>
          </div>
        )}
      </div>
    </div>
  )
}
