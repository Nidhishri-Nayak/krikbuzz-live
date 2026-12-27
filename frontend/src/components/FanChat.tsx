import { Link } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Send, Users, Loader2 } from 'lucide-react'
import { ChatMessage } from '../types'
import { useAuthStore } from '../store/authStore'
import { useMatchStore } from '../store/matchStore'
import api from '../utils/api'
import { formatDistanceToNow } from 'date-fns'

interface Props {
  matchId: string
  wsMessages: ChatMessage[]
}

export default function FanChat({ matchId, wsMessages }: Props) {
  const { user } = useAuthStore()
  const { activeFans } = useMatchStore()
  const [text, setText] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  // Load chat history
  useEffect(() => {
    api.get(`/matches/${matchId}/chat`).then((res) => {
      setMessages(Array.isArray(res.data) ? res.data : [])
    }).catch(() => setError('Could not load chat.'))
  }, [matchId])

  // Add incoming WS chat messages
  useEffect(() => {
    if (wsMessages.length > 0) {
      const latest = wsMessages[wsMessages.length - 1]
      setMessages((prev) => {
        if (prev.some((m) => m.id === latest.id)) return prev
        return [...prev, latest]
      })
    }
  }, [wsMessages])

  // Scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!text.trim() || loading || !user) return
    setLoading(true)
    setError('')
    try {
      await api.post(`/matches/${matchId}/chat`, { text })
      setText('')
    } catch (err: any) {
      const status = err.response?.status
      if (status === 429) setError('Slow down! Max 5 messages per 10 seconds.')
      else if (status === 422) setError('Message rejected by moderation.')
      else setError(err.response?.data?.detail || 'Failed to send')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card flex flex-col h-[500px]">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <MessageCircle className="w-5 h-5 text-neon-green" />
        <h3 className="font-bold">Fan Hub</h3>
        <div className="ml-auto flex items-center gap-1.5 text-sm text-white/50">
          <Users className="w-4 h-4" />
          <span>{activeFans} fans watching</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        <AnimatePresence>
          {messages.map((msg) => {
            const isMe = msg.user_id === user?.id
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={{
                    background: `hsl(${(msg.user_name.charCodeAt(0) * 37) % 360}, 60%, 40%)`,
                  }}
                >
                  {msg.user_name[0]?.toUpperCase()}
                </div>
                <div
                  className={`max-w-[75%] ${
                    isMe
                      ? 'bg-neon-green/10 border border-neon-green/20'
                      : 'bg-white/5 border border-white/10'
                  } rounded-2xl ${isMe ? 'rounded-br-sm' : 'rounded-bl-sm'} px-3 py-2`}
                >
                  <p
                    className={`text-xs font-semibold mb-0.5 ${
                      isMe ? 'text-neon-green' : 'text-white/50'
                    }`}
                  >
                    {isMe ? 'You' : msg.user_name}
                  </p>
                  <p className="text-sm text-white/90">{msg.text}</p>
                  <p className="text-xs text-white/20 mt-0.5">
                    {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
        {messages.length === 0 && (
          <div className="text-center py-8 text-white/20">
            <MessageCircle className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Be the first to chat!</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Error */}
      {error && (
        <p className="text-red-400 text-xs bg-red-500/10 px-3 py-1.5 rounded-lg mt-2">
          {error}
        </p>
      )}

      {/* Input */}
      {user ? (
        <div className="flex gap-2 mt-3">
          <input
            className="input flex-1 text-sm py-2.5"
            placeholder="React to the match..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            maxLength={500}
            disabled={loading}
          />
          <button
            onClick={send}
            disabled={!text.trim() || loading}
            className="btn-primary py-2.5 px-4 flex-shrink-0 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      ) : (
        <div className="mt-3 text-center text-sm text-white/40 bg-white/3 rounded-xl py-3">
          <Link to="/login" className="text-neon-green hover:underline">
            Log in
          </Link>{' '}
          to join the conversation
        </div>
      )}
    </div>
  )
}
