import { useEffect, useRef, useCallback } from 'react'
import { useMatchStore } from '../store/matchStore'
import { WsBallMessage, WsMessage } from '../types'

function getWsUrl(matchId: string, lastSeq: number): string {
  const apiUrl = import.meta.env.VITE_API_URL || ''
  if (apiUrl) {
    const wsBase = apiUrl.startsWith('https') ? 'wss' : 'ws'
    const host = apiUrl.replace(/^https?:\/\//, '')
    return `${wsBase}://${host}/ws?matchId=${matchId}&since=${lastSeq}`
  }
  const wsBase = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${wsBase}//${window.location.host}/ws?matchId=${matchId}&since=${lastSeq}`
}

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
  const lastSeqRef = useRef(lastSeq)

  useEffect(() => {
    lastSeqRef.current = lastSeq
  }, [lastSeq])

  const connect = useCallback(() => {
    if (!isMounted.current) return
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return

    setConnectionStatus('connecting')
    const url = getWsUrl(matchId, lastSeqRef.current)

    let ws: WebSocket
    try {
      ws = new WebSocket(url)
    } catch {
      setConnectionStatus('error')
      return
    }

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
        if (!msg || !msg.type) return

        switch (msg.type) {
          case 'ball':
            addBall(msg as unknown as WsBallMessage)
            break
          case 'active_fans':
            setActiveFans((msg.count as number) || 0)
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
        }
      } catch {
        // ignore parse errors
      }
    }

    ws.onclose = () => {
      if (!isMounted.current) return
      setConnectionStatus('disconnected')
      reconnectTimer.current = window.setTimeout(() => {
        if (isMounted.current) connect()
      }, 3000)
    }

    ws.onerror = () => {
      setConnectionStatus('error')
    }
  }, [matchId])

  useEffect(() => {
    isMounted.current = true
    connect()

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

  return {}
}
