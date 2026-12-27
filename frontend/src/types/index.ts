export interface User {
  id: number
  email: string
  name: string
  role: 'fan' | 'admin'
  avatar_url?: string
}

export interface Team {
  id: number
  name: string
  short_name: string
  logo_url?: string
  color: string
}

export interface InningsData {
  id: number
  innings_number: number
  batting_team_id?: number
  bowling_team_id?: number
  total_runs: number
  total_wickets: number
  total_overs: number
  legal_balls: number
  extras: number
  target?: number
  is_complete: boolean
}

export interface Match {
  id: string
  title: string
  team1_id?: number
  team2_id?: number
  status: 'upcoming' | 'live' | 'completed'
  match_type: string
  venue: string
  overs_per_innings: number
  current_innings: number
  toss_winner?: string
  toss_decision?: string
  result?: string
  created_at: string
  team1?: Team
  team2?: Team
  innings_list: InningsData[]
  // legacy fields from alternate backend
  teams?: string[]
  oversPerInnings?: number
}

export interface Ball {
  id: number
  match_id: string
  seq: number
  innings: number
  over: number
  ball_in_over: number
  is_legal: boolean
  runs_off_bat: number
  extras: number
  extra_type?: string
  total_runs: number
  is_wicket: boolean
  wicket_type?: string
  dismissed_batsman?: string
  batsman?: string
  bowler?: string
  non_striker?: string
  score_runs: number
  score_wickets: number
  score_overs: number
  commentary?: string
  is_boundary: boolean
  is_six: boolean
  created_at: string
}

export interface WsBallMessage {
  type: 'ball'
  seq: number
  match_id?: string
  matchId?: string
  innings: number
  over: number
  ball?: number
  ballInOver?: number
  runs?: number
  runs_off_bat?: number
  runsBat?: number
  extras?: number
  extra_type?: string
  extraType?: string
  wicket?: boolean
  wicket_type?: string
  wicketKind?: string
  dismissed_batsman?: string
  dismissed?: string
  batsman?: string
  batter?: string
  bowler?: string
  is_boundary?: boolean
  is_six?: boolean
  score_runs?: number
  score_wickets?: number
  score_overs?: number
  commentary?: string
  is_legal?: boolean
  legal?: boolean
  battingTeam?: string
}

export interface WsMessage {
  type: string
  [key: string]: unknown
}

export interface ChatMessage {
  id: number
  match_id: string
  user_id: number
  user_name: string
  text: string
  created_at: string
}

export interface Prediction {
  id: number
  user_id: number
  match_id: string
  innings: number
  over: number
  bucket: '0-5' | '6-10' | '11+'
  actual_runs?: number
  points: number
  is_locked: boolean
  is_scored: boolean
}

export interface LeaderboardEntry {
  rank: number
  user_id: number
  user_name: string
  total_points: number
  correct_predictions: number
  total_predictions: number
  streak: number
  max_streak: number
}

export interface TurningPoint {
  id: number
  seq: number
  event_type: string
  description: string
  innings: number
  over: number
  created_at: string
}

export interface OverData {
  innings: number
  over: number
  runs: number
  wickets: number
  boundaries: number
  sixes: number
}

export interface MomentumData {
  score: number
  trend: string
  recent_runs: number
  recent_wickets: number
  recent_boundaries: number
}

export interface PulseData {
  disclaimer: string
  innings1_momentum: MomentumData
  innings2_momentum: MomentumData
  over_data: OverData[]
  innings: { innings_number: number; total_runs: number; total_wickets: number; total_overs: number }[]
}
