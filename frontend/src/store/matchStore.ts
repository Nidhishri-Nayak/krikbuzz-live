import { create } from 'zustand'
import { Ball, Match, WsBallMessage } from '../types'

interface MatchState {
  match: Match | null
  balls: Ball[]
  lastSeq: number
  activeFans: number
  isConnected: boolean
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error'
  setMatch: (match: Match) => void
  addBall: (ball: WsBallMessage) => void
  setBalls: (balls: Ball[]) => void
  setActiveFans: (count: number) => void
  setConnectionStatus: (status: MatchState['connectionStatus']) => void
  reset: () => void
}

export const useMatchStore = create<MatchState>((set, get) => ({
  match: null,
  balls: [],
  lastSeq: 0,
  activeFans: 0,
  isConnected: false,
  connectionStatus: 'disconnected',

  setMatch: (match) => set({ match }),

  addBall: (ball) => {
    const { balls, lastSeq } = get()
    if (!ball || ball.seq <= lastSeq) return
    const newBall: Ball = {
      id: ball.seq,
      match_id: ball.match_id || 'demo',
      seq: ball.seq,
      innings: ball.innings || 1,
      over: ball.over || 0,
      ball_in_over: ball.ball || 0,
      is_legal: ball.is_legal !== false,
      runs_off_bat: ball.runs_off_bat || 0,
      extras: ball.extras || 0,
      extra_type: ball.extra_type,
      total_runs: ball.runs || 0,
      is_wicket: ball.wicket || false,
      wicket_type: ball.wicket_type,
      dismissed_batsman: ball.dismissed_batsman,
      batsman: ball.batsman,
      bowler: ball.bowler,
      non_striker: undefined,
      score_runs: ball.score_runs || 0,
      score_wickets: ball.score_wickets || 0,
      score_overs: ball.score_overs || 0,
      commentary: ball.commentary,
      is_boundary: ball.is_boundary || false,
      is_six: ball.is_six || false,
      created_at: new Date().toISOString(),
    }
    const safeBalls = Array.isArray(balls) ? balls : []
    set({ balls: [newBall, ...safeBalls].slice(0, 300), lastSeq: ball.seq })
  },

  setBalls: (balls) => {
    const safeBalls = Array.isArray(balls) ? balls : []
    const maxSeq = safeBalls.length > 0
      ? Math.max(...safeBalls.map((b) => b?.seq || 0))
      : 0
    set({ balls: safeBalls, lastSeq: maxSeq })
  },

  setActiveFans: (count) => set({ activeFans: count || 0 }),

  setConnectionStatus: (status) =>
    set({ connectionStatus: status, isConnected: status === 'connected' }),

  reset: () => set({ match: null, balls: [], lastSeq: 0, activeFans: 0 }),
}))
