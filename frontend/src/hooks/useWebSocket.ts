import { useEffect, useRef, useCallback } from 'react'
import { useMatchStore } from '../store/matchStore'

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

interface Options {
  matchId: string
  onTurningPoint?: (d: any) => void
  onInningsEnd?: (d: any) => void
  onMatchEnd?: (d: any) => void
  onChat?: (d: any) => void
}

export function useWebSocket({ matchId, onTurningPoint, onInningsEnd, onMatchEnd, onChat }: Options) {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectRef = useRef<number | null>(null)
  const isMounted = useRef(true)
  const { addBall, setActiveFans, setConnectionStatus, lastSeq } = useMatchStore()
  const lastSeqRef = useRef(lastSeq)

  useEffect(() => { lastSeqRef.current = lastSeq }, [lastSeq])

  const connect = useCallback(() => {
    if (!isMounted.current) return
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    setConnectionStatus('connecting')
    let ws: WebSocket
    try {
      ws = new WebSocket(getWsUrl(matchId, lastSeqRef.current))
    } catch {
      setConnectionStatus('error')
      return
    }
    wsRef.current = ws

    ws.onopen = () => {
      if (!isMounted.current) return
      setConnectionStatus('connected')
      if (reconnectRef.current) { clearTimeout(reconnectRef.current); reconnectRef.current = null }
    }

    ws.onmessage = (e) => {
      if (!isMounted.current) return
      try {
        const msg = JSON.parse(e.data)
        if (!msg?.type) return
        switch (msg.type) {
          case 'ball': addBall(msg); break
          case 'active_fans': setActiveFans(msg.count || msg.viewers || 0); break
          case 'turning_point': onTurningPoint?.(msg); break
          case 'innings_end': onInningsEnd?.(msg); break
          case 'match_end': onMatchEnd?.(msg); break
          case 'chat': onChat?.(msg); break
        }
      } catch { /* ignore */ }
    }

    ws.onclose = () => {
      if (!isMounted.current) return
      setConnectionStatus('disconnected')
      reconnectRef.current = window.setTimeout(() => { if (isMounted.current) connect() }, 3000)
    }

    ws.onerror = () => setConnectionStatus('error')
  }, [matchId])

  useEffect(() => {
    isMounted.current = true
    connect()
    const ping = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify({ type: 'ping' }))
    }, 20000)
    return () => {
      isMounted.current = false
      clearInterval(ping)
      if (reconnectRef.current) clearTimeout(reconnectRef.current)
      wsRef.current?.close()
    }
  }, [matchId])
}
