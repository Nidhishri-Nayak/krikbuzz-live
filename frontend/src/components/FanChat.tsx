import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Send, Users, Loader2, AlertCircle } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useMatchStore } from '../store/matchStore'
import api from '../utils/api'
import { formatDistanceToNow } from 'date-fns'

interface ChatMsg {
  id: number
  user_name: string
  user_id: number
  text: string
  created_at: string
}

interface Props {
  matchId: string
  wsMessages?: ChatMsg[]
}

export default function FanChat({ matchId, wsMessages = [] }: Props) {
  const { user } = useAuthStore()
  const { activeFans } = useMatchStore()
  const [text, setText] = useState('')
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [chatAvailable, setChatAvailable] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Try to load chat history
    api.get(`/matches/${matchId}/chat`)
      .then((res) => {
        const data = res.data
        const list = Array.isArray(data) ? data : (Array.isArray(data?.messages) ? data.messages : [])
        setMessages(list)
      })
      .catch(() => {
        // Chat endpoint may not exist on this backend
        setChatAvailable(false)
      })
  }, [matchId])

  useEffect(() => {
    if (wsMessages.length > 0) {
      const latest = wsMessages[wsMessages.length - 1]
      setMessages((prev) => {
        if (prev.some((m) => m.id === latest.id)) return prev
        return [...prev, latest]
      })
    }
  }, [wsMessages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!text.trim() || loading || !user) return
    setLoading(true)
    setError('')
    try {
      const res = await api.post(`/matches/${matchId}/chat`, { text })
      const newMsg: ChatMsg = {
        id: res.data.id ?? Date.now(),
        user_name: user.name,
        user_id: user.id,
        text: text.trim(),
        created_at: new Date().toISOString(),
      }
      setMessages(prev => [...prev, newMsg])
      setText('')
    } catch (err: any) {
      const status = err.response?.status
      const detail = err.response?.data?.detail || err.response?.data?.message || ''
      if (status === 429) setError('Slow down! Max 5 messages per 10 seconds.')
      else if (status === 422) setError('Message rejected by moderation.')
      else if (status === 404) {
        // Chat not supported — add locally
        const newMsg: ChatMsg = {
          id: Date.now(),
          user_name: user.name,
          user_id: user.id,
          text: text.trim(),
          created_at: new Date().toISOString(),
        }
        setMessages(prev => [...prev, newMsg])
        setText('')
      } else setError(detail || 'Failed to send. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const getColor = (name: string) =>
    `hsl(${(name.charCodeAt(0) * 47 + name.charCodeAt(name.length - 1) * 13) % 360}, 60%, 45%)`

  return (
    <div className="card flex flex-col h-[520px]">
      <div className="flex items-center gap-2 mb-4 flex-shrink-0">
        <MessageCircle className="w-5 h-5 text-neon-green" />
        <h3 className="font-bold text-white">Fan Hub</h3>
        <div className="ml-auto flex items-center gap-1.5 text-sm text-white/40">
          <Users className="w-4 h-4" />
          <span>{activeFans} watching</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-0">
        <AnimatePresence>
          {messages.map((msg) => {
            const isMe = msg.user_id === user?.id
            return (
              <motion.div key={msg.id}
                initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                className={`flex gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white"
                  style={{ background: getColor(msg.user_name) }}>
                  {msg.user_name?.[0]?.toUpperCase() ?? '?'}
                </div>
                <div className={`max-w-[75%] rounded-2xl px-3 py-2 ${
                  isMe ? 'bg-neon-green/10 border border-neon-green/20 rounded-br-sm' : 'bg-white/5 border border-white/10 rounded-bl-sm'}`}>
                  <p className={`text-xs font-semibold mb-0.5 ${isMe ? 'text-neon-green' : 'text-white/50'}`}>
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

      {error && (
        <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 px-3 py-2 rounded-lg mt-2 flex-shrink-0">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {error}
        </div>
      )}

      {user ? (
        <div className="flex gap-2 mt-3 flex-shrink-0">
          <input
            className="input flex-1 text-sm py-2.5"
            placeholder="React to the match..."
            value={text}
            onChange={(e) => { setText(e.target.value); setError('') }}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
            maxLength={500}
            disabled={loading}
          />
          <button onClick={send} disabled={!text.trim() || loading}
            className="btn-primary py-2.5 px-4 flex-shrink-0 disabled:opacity-50">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      ) : (
        <div className="mt-3 text-center text-sm text-white/40 bg-white/3 rounded-xl py-3 flex-shrink-0">
          <a href="/login" className="text-neon-green hover:underline">Log in</a> to join the conversation
        </div>
      )}
    </div>
  )
}
