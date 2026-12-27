import { create } from 'zustand'
import { Ball, Match, WsBallMessage } from '../types'

// Normalize a raw ball from either API format into our Ball type
function normalizeBall(raw: any): Ball {
  const runs_off_bat = raw.runs_off_bat ?? raw.runsBat ?? 0
  const extras = raw.extras ?? 0
  const total_runs = raw.total_runs ?? raw.runs ?? (runs_off_bat + extras)
  const is_wicket = raw.is_wicket ?? raw.wicket ?? false
  const is_legal = raw.is_legal ?? raw.legal ?? true
  const ball_in_over = raw.ball_in_over ?? raw.ballInOver ?? raw.ball ?? 0
  const score_runs = raw.score_runs ?? raw.scoreRuns ?? 0
  const score_wickets = raw.score_wickets ?? raw.scoreWickets ?? 0
  const score_overs = raw.score_overs ?? raw.scoreOvers ?? 0
  const extra_type = raw.extra_type ?? raw.extraType ?? null
  const wicket_type = raw.wicket_type ?? raw.wicketKind ?? null
  const dismissed = raw.dismissed_batsman ?? raw.dismissed ?? null
  const batsman = raw.batsman ?? raw.batter ?? null
  const is_boundary = raw.is_boundary ?? (runs_off_bat === 4) ?? false
  const is_six = raw.is_six ?? (runs_off_bat === 6) ?? false

  return {
    id: raw.id ?? raw.seq,
    match_id: raw.match_id ?? raw.matchId ?? 'demo',
    seq: raw.seq,
    innings: raw.innings ?? 1,
    over: raw.over ?? 0,
    ball_in_over,
    is_legal,
    runs_off_bat,
    extras,
    extra_type,
    total_runs,
    is_wicket,
    wicket_type,
    dismissed_batsman: dismissed,
    batsman,
    bowler: raw.bowler ?? null,
    non_striker: raw.non_striker ?? raw.nonStriker ?? null,
    score_runs,
    score_wickets,
    score_overs,
    commentary: raw.commentary ?? null,
    is_boundary,
    is_six,
    created_at: raw.created_at ?? raw.createdAt ?? new Date().toISOString(),
  }
}

// Normalize match from either API format
export function normalizeMatch(raw: any): Match {
  if (!raw) return raw

  // Already in correct format
  if (raw.innings_list) return raw

  // Legacy format: { id, title, teams, status, oversPerInnings }
  const innings_list = []
  if (raw.score) {
    innings_list.push({
      id: 1,
      innings_number: 1,
      batting_team_id: 1,
      bowling_team_id: 2,
      total_runs: raw.score?.runs ?? 0,
      total_wickets: raw.score?.wickets ?? 0,
      total_overs: raw.score?.overs ?? 0,
      legal_balls: 0,
      extras: raw.score?.extras ?? 0,
      target: raw.target ?? null,
      is_complete: false,
    })
  }

  const teams = raw.teams || []
  return {
    id: raw.id ?? 'demo',
    title: raw.title ?? `${teams[0] ?? 'Team 1'} vs ${teams[1] ?? 'Team 2'}`,
    status: raw.status ?? 'live',
    match_type: raw.format ?? raw.matchType ?? 'T20',
    venue: raw.venue ?? 'Krikbuzz Stadium',
    overs_per_innings: raw.overs_per_innings ?? raw.oversPerInnings ?? 20,
    current_innings: raw.current_innings ?? raw.currentInnings ?? 1,
    result: raw.result ?? null,
    created_at: raw.created_at ?? raw.createdAt ?? new Date().toISOString(),
    team1: raw.team1 ?? (teams[0] ? { id: 1, name: teams[0], short_name: teams[0]?.slice(0, 3)?.toUpperCase() ?? 'T1', color: '#00ff88' } : undefined),
    team2: raw.team2 ?? (teams[1] ? { id: 2, name: teams[1], short_name: teams[1]?.slice(0, 3)?.toUpperCase() ?? 'T2', color: '#fbbf24' } : undefined),
    innings_list,
  }
}

interface MatchState {
  match: Match | null
  balls: Ball[]
  lastSeq: number
  activeFans: number
  isConnected: boolean
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error'
  setMatch: (match: any) => void
  addBall: (ball: any) => void
  setBalls: (balls: any[]) => void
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

  setMatch: (raw) => {
    if (!raw) return
    set({ match: normalizeMatch(raw) })
  },

  addBall: (raw) => {
    if (!raw || !raw.seq) return
    const { balls, lastSeq } = get()
    if (raw.seq <= lastSeq) return
    const ball = normalizeBall(raw)
    const safeBalls = Array.isArray(balls) ? balls : []
    set({ balls: [ball, ...safeBalls].slice(0, 300), lastSeq: raw.seq })
  },

  setBalls: (rawBalls) => {
    const safe = Array.isArray(rawBalls) ? rawBalls : []
    const normalized = safe.map(normalizeBall)
    const maxSeq = normalized.length > 0 ? Math.max(...normalized.map((b) => b.seq || 0)) : 0
    set({ balls: normalized, lastSeq: maxSeq })
  },

  setActiveFans: (count) => set({ activeFans: count || 0 }),

  setConnectionStatus: (status) =>
    set({ connectionStatus: status, isConnected: status === 'connected' }),

  reset: () => set({ match: null, balls: [], lastSeq: 0, activeFans: 0 }),
}))
