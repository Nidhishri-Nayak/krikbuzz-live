import { useEffect, useRef, useCallback } from 'react'
import { useMatchStore } from '../store/matchStore'
import { WsBallMessage, WsMessage } from '../types'

const API_URL = import.meta.env.VITE_API_URL || ''
const WS_BASE = (API_URL.startsWith('https') || window.location.protocol === 'https:') ? 'wss:' : 'ws:'
const WS_HOST = API_URL
  ? `${API_URL.replace(/^https?/, WS_BASE.replace(':', ''))}/ws`
  : `${WS_BASE}//${window.location.host}/ws`

interface UseWebSocketOptions {
  matchId: string
  onTurningPoint?: (data: WsMessage) => void
  onInningsEnd?: (data: WsMessage) => void
  onMatchEnd?: (data: WsMessage) => void
  onChat?: (data: WsMessage) => void
  onCommentaryUpdate?: (data: WsMessage) => void
}

export function useWebSocket({
  matchId,
  onTurningPoint,
  onInningsEnd,
  onMatchEnd,
  onChat,
  onCommentaryUpdate,
}: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<number | null>(null)
  const isMounted = useRef(true)
  const { addBall, setActiveFans, setConnectionStatus, lastSeq } = useMatchStore()

  const connect = useCallback(() => {
    if (!isMounted.current) return
    setConnectionStatus('connecting')

    const url = `${WS_HOST}?matchId=${matchId}&since=${lastSeq}`
    const ws = new WebSocket(url)
    wsRef.current = ws

    ws.onopen = () => {
      if (!isMounted.current) return
      setConnectionStatus('connected')
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current)
        reconnectTimer.current = null
      }
    }

    ws.onmessage = (event) => {
      if (!isMounted.current) return
      try {
        const msg: WsMessage = JSON.parse(event.data)

        switch (msg.type) {
          case 'ball':
            addBall(msg as unknown as WsBallMessage)
            break
          case 'active_fans':
            setActiveFans(msg.count as number)
            break
          case 'turning_point':
            onTurningPoint?.(msg)
            break
          case 'innings_end':
            onInningsEnd?.(msg)
            break
          case 'match_end':
            onMatchEnd?.(msg)
            break
          case 'chat':
            onChat?.(msg)
            break
          case 'commentary_update':
            onCommentaryUpdate?.(msg)
            break
          case 'pong':
            break
        }
      } catch (e) {
        console.warn('WS parse error', e)
      }
    }

    ws.onclose = () => {
      if (!isMounted.current) return
      setConnectionStatus('disconnected')
      // Reconnect with backoff
      reconnectTimer.current = window.setTimeout(() => {
        connect()
      }, 3000)
    }

    ws.onerror = () => {
      setConnectionStatus('error')
      ws.close()
    }
  }, [matchId, lastSeq])

  useEffect(() => {
    isMounted.current = true
    connect()

    // Ping every 20s
    const pingInterval = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }))
      }
    }, 20000)

    return () => {
      isMounted.current = false
      clearInterval(pingInterval)
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      wsRef.current?.close()
    }
  }, [matchId])

  return { ws: wsRef.current }
}
