import { create } from 'zustand'

export interface NormalizedBall {
  seq: number
  innings: number
  over: number
  ball_in_over: number
  is_legal: boolean
  runs_off_bat: number
  extras: number
  extra_type: string | null
  total_runs: number
  is_wicket: boolean
  wicket_type: string | null
  dismissed_batsman: string | null
  batsman: string | null
  bowler: string | null
  score_runs: number
  score_wickets: number
  score_overs: number
  commentary: string | null
  is_boundary: boolean
  is_six: boolean
  match_id: string
}

export interface NormalizedInnings {
  innings_number: number
  batting_team: string
  runs: number
  wickets: number
  overs: string
  legal_balls: number
  run_rate: number
  extras: number
  fours: number
  sixes: number
  striker: string
  non_striker: string
  current_bowler: string
  batters: any[]
  bowlers: any[]
  over_runs: any[]
  fall_of_wickets: any[]
  target?: number
  required_run_rate?: number
  is_complete: boolean
}

export interface NormalizedMatch {
  id: string
  title: string
  team1: string
  team2: string
  status: string
  overs_per_innings: number
  current_innings: number
  result: string | null
  innings: NormalizedInnings[]
  target: number | null
  required_run_rate: number | null
  viewers: number
  summaries: any[]
  last_match: any
}

function normalizeBall(raw: any, matchId = 'demo'): NormalizedBall {
  const runs_off_bat = raw.runsBat ?? raw.runs_off_bat ?? 0
  const extras = raw.extras ?? 0
  const total_runs = raw.total_runs ?? (runs_off_bat + extras)
  const is_wicket = raw.wicket ?? raw.is_wicket ?? false
  const is_legal = raw.legal ?? raw.is_legal ?? true
  const ball_in_over = raw.ballInOver ?? raw.ball_in_over ?? raw.ball ?? 0
  const extra_type = raw.extraType ?? raw.extra_type ?? null
  return {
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
    wicket_type: raw.wicketKind ?? raw.wicket_type ?? null,
    dismissed_batsman: raw.dismissed ?? raw.dismissed_batsman ?? null,
    batsman: raw.batter ?? raw.batsman ?? null,
    bowler: raw.bowler ?? null,
    score_runs: raw.scoreRuns ?? raw.score_runs ?? 0,
    score_wickets: raw.scoreWickets ?? raw.score_wickets ?? 0,
    score_overs: raw.scoreOvers ?? raw.score_overs ?? 0,
    commentary: raw.commentary ?? null,
    is_boundary: raw.is_boundary ?? (runs_off_bat === 4),
    is_six: raw.is_six ?? (runs_off_bat === 6),
    match_id: raw.matchId ?? raw.match_id ?? matchId,
  }
}

function normalizeInnings(raw: any): NormalizedInnings {
  return {
    innings_number: raw.innings ?? 1,
    batting_team: raw.battingTeam ?? raw.batting_team ?? '',
    runs: raw.runs ?? 0,
    wickets: raw.wickets ?? 0,
    overs: raw.overs ?? '0.0',
    legal_balls: raw.legalBalls ?? raw.legal_balls ?? 0,
    run_rate: raw.runRate ?? raw.run_rate ?? 0,
    extras: raw.extras?.total ?? (typeof raw.extras === 'number' ? raw.extras : 0),
    fours: raw.fours ?? 0,
    sixes: raw.sixes ?? 0,
    striker: raw.striker ?? '',
    non_striker: raw.nonStriker ?? raw.non_striker ?? '',
    current_bowler: raw.currentBowler ?? raw.current_bowler ?? '',
    batters: raw.batters ?? [],
    bowlers: raw.bowlers ?? [],
    over_runs: raw.overRuns ?? raw.over_runs ?? [],
    fall_of_wickets: raw.fallOfWickets ?? raw.fall_of_wickets ?? [],
    is_complete: raw.complete ?? raw.is_complete ?? false,
  }
}

export function normalizeMatchData(raw: any): NormalizedMatch | null {
  if (!raw) return null

  // The API returns: { match: { id, title, teams, oversPerInnings }, state: { innings, currentInnings, ... }, viewers }
  const matchMeta = raw.match ?? raw
  const state = raw.state ?? raw

  // Teams array
  const teams: string[] = Array.isArray(matchMeta.teams) ? matchMeta.teams
    : Array.isArray(state.teams) ? state.teams
    : ['Mumbai Mavericks', 'Chennai Chargers']

  const team1 = teams[0] || 'Mumbai Mavericks'
  const team2 = teams[1] || 'Chennai Chargers'
  const title = matchMeta.title || `${team1} vs ${team2}`

  // Innings
  const rawInnings = Array.isArray(state.innings) ? state.innings
    : Array.isArray(raw.innings) ? raw.innings
    : []
  const innings = rawInnings.map(normalizeInnings)

  const currentInnings = state.currentInnings ?? state.current_innings ?? raw.currentInnings ?? 1
  const target = state.target ?? raw.target ?? null
  const rrr = state.requiredRunRate ?? state.required_run_rate ?? null
  const result = state.result ?? raw.result ?? null

  return {
    id: matchMeta.id ?? 'demo',
    title,
    team1,
    team2,
    status: result !== null ? 'completed' : 'live',
    overs_per_innings: matchMeta.oversPerInnings ?? matchMeta.overs_per_innings ?? state.oversPerInnings ?? 10,
    current_innings: currentInnings,
    result,
    innings,
    target,
    required_run_rate: rrr,
    viewers: raw.viewers ?? 0,
    summaries: raw.summaries ?? [],
    last_match: raw.lastMatch ?? null,
  }
}

interface MatchState {
  match: NormalizedMatch | null
  balls: NormalizedBall[]
  lastSeq: number
  activeFans: number
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error'
  setMatch: (raw: any) => void
  addBall: (raw: any) => void
  setBalls: (rawBalls: any[]) => void
  setActiveFans: (n: number) => void
  setConnectionStatus: (s: MatchState['connectionStatus']) => void
}

export const useMatchStore = create<MatchState>((set, get) => ({
  match: null,
  balls: [],
  lastSeq: 0,
  activeFans: 0,
  connectionStatus: 'disconnected',

  setMatch: (raw) => {
    if (!raw) return
    try {
      const m = normalizeMatchData(raw)
      if (m) set({ match: m })
    } catch (e) {
      console.error('setMatch error', e)
    }
  },

  addBall: (raw) => {
    if (!raw?.seq) return
    const { balls, lastSeq } = get()
    if (raw.seq <= lastSeq) return
    const ball = normalizeBall(raw)
    set({ balls: [ball, ...balls].slice(0, 500), lastSeq: raw.seq })
  },

  setBalls: (rawBalls) => {
    const safe = Array.isArray(rawBalls) ? rawBalls : []
    const normalized = safe.map((b) => normalizeBall(b))
    const maxSeq = normalized.length > 0 ? Math.max(...normalized.map((b) => b.seq)) : 0
    set({ balls: normalized, lastSeq: maxSeq })
  },

  setActiveFans: (n) => set({ activeFans: n ?? 0 }),
  setConnectionStatus: (s) => set({ connectionStatus: s }),
}))
