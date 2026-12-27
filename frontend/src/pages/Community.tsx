import { useEffect, useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, Send, Loader2, MessageCircle } from 'lucide-react'
import { useMatchStore } from '../store/matchStore'
import { useWebSocket } from '../hooks/useWebSocket'
import ScoreBoard from '../components/ScoreBoard'
import { useAuthStore } from '../store/authStore'
import api from '../utils/api'
import { formatDistanceToNow } from 'date-fns'

interface ChatMsg {
  id: number
  user_name: string
  user_id: number
  text: string
  created_at: string
  local?: boolean
}

export default function Community() {
  const { matchId = 'demo' } = useParams()
  const { setMatch, setBalls, activeFans } = useMatchStore()
  const { user } = useAuthStore()
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Load match data
    api.get(`/matches/${matchId}`)
      .then(r => { if (r?.data) setMatch(r.data) })
      .catch(() => {})

    api.get(`/matches/${matchId}/balls?since=0`)
      .then(r => {
        const raw = r?.data
        const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.balls) ? raw.balls : [])
        if (list.length > 0) setBalls(list)
      })
      .catch(() => {})

    // Load chat history
    api.get(`/matches/${matchId}/chat`)
      .then(r => {
        const raw = r?.data
        const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.messages) ? raw.messages : [])
        setMessages(list)
      })
      .catch(() => {
        // Chat not available — start empty
        setMessages([])
      })
  }, [matchId])

  useWebSocket({
    matchId,
    onChat: (data: any) => {
      setMessages(prev => {
        const newMsg: ChatMsg = {
          id: data.id ?? Date.now(),
          user_name: data.user_name ?? data.userName ?? 'Fan',
          user_id: data.user_id ?? data.userId ?? 0,
          text: data.text ?? '',
          created_at: data.created_at ?? data.createdAt ?? new Date().toISOString(),
        }
        if (prev.some(m => m.id === newMsg.id)) return prev
        return [...prev, newMsg]
      })
    },
  })

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!text.trim() || loading || !user) return
    setLoading(true)
    setError('')
    const msgText = text.trim()
    setText('')

    try {
      const res = await api.post(`/matches/${matchId}/chat`, { text: msgText })
      const newMsg: ChatMsg = {
        id: res?.data?.id ?? Date.now(),
        user_name: user.name,
        user_id: user.id,
        text: msgText,
        created_at: new Date().toISOString(),
      }
      setMessages(prev => [...prev, newMsg])
    } catch (err: any) {
      const status = err?.response?.status
      if (status === 429) {
        setError('Slow down! Max 5 messages per 10 seconds.')
      } else if (status === 422) {
        setError('Message rejected by moderation.')
        // Don't add locally
      } else {
        // Add locally even if API fails
        const newMsg: ChatMsg = {
          id: Date.now(),
          user_name: user.name,
          user_id: user.id,
          text: msgText,
          created_at: new Date().toISOString(),
          local: true,
        }
        setMessages(prev => [...prev, newMsg])
      }
    } finally {
      setLoading(false)
    }
  }

  const getColor = (name: string) => {
    const hash = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
    return `hsl(${(hash * 47) % 360}, 60%, 45%)`
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3">
        <Users className="w-7 h-7 text-blue-400" />
        <div>
          <h1 className="text-2xl font-black text-white">Fan Community</h1>
          <p className="text-white/40 text-sm">Watch together. Cheer together.</p>
        </div>
        <div className="ml-auto flex items-center gap-2 text-white/40 text-sm">
          <Users className="w-4 h-4" />
          <span>{activeFans} watching</span>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Score sidebar */}
        <div>
          <ScoreBoard />
        </div>

        {/* Chat */}
        <div className="lg:col-span-2">
          <div className="card flex flex-col h-[560px]">
            <div className="flex items-center gap-2 mb-4 flex-shrink-0">
              <MessageCircle className="w-5 h-5 text-neon-green" />
              <h3 className="font-bold text-white">Live Chat</h3>
              <span className="text-xs text-white/30 ml-auto">{messages.length} messages</span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-0">
              {messages.length === 0 ? (
                <div className="text-center py-12 text-white/20">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">No messages yet.</p>
                  <p className="text-xs mt-1">{user ? 'Be the first to chat!' : 'Log in to chat.'}</p>
                </div>
              ) : (
                <AnimatePresence>
                  {messages.map((msg) => {
                    const isMe = msg.user_id === user?.id
                    return (
                      <motion.div key={msg.id}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                        {/* Avatar */}
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white"
                          style={{ background: getColor(msg.user_name ?? 'F') }}>
                          {(msg.user_name ?? 'F')[0]?.toUpperCase()}
                        </div>
                        {/* Bubble */}
                        <div className={`max-w-[75%] rounded-2xl px-3 py-2 ${
                          isMe
                            ? 'bg-neon-green/10 border border-neon-green/20 rounded-br-sm'
                            : 'bg-white/5 border border-white/10 rounded-bl-sm'
                        }`}>
                          <p className={`text-xs font-semibold mb-0.5 ${isMe ? 'text-neon-green' : 'text-white/50'}`}>
                            {isMe ? 'You' : msg.user_name}
                            {msg.local && <span className="text-white/20 ml-1">(local)</span>}
                          </p>
                          <p className="text-sm text-white/90 break-words">{msg.text}</p>
                          <p className="text-xs text-white/20 mt-0.5">
                            {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Error */}
            {error && (
              <p className="text-red-400 text-xs bg-red-500/10 px-3 py-2 rounded-lg mt-2 flex-shrink-0">
                {error}
              </p>
            )}

            {/* Input */}
            <div className="mt-3 flex-shrink-0">
              {user ? (
                <div className="flex gap-2">
                  <input
                    className="input flex-1 text-sm py-2.5"
                    placeholder="React to the match..."
                    value={text}
                    onChange={e => { setText(e.target.value); setError('') }}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                    maxLength={500}
                    disabled={loading}
                  />
                  <button
                    onClick={send}
                    disabled={!text.trim() || loading}
                    className="btn-primary py-2.5 px-4 flex-shrink-0 disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </div>
              ) : (
                <div className="text-center py-3 bg-white/3 rounded-xl">
                  <p className="text-sm text-white/40">
                    <a href="/login" className="text-neon-green hover:underline">Log in</a> to join the conversation
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
