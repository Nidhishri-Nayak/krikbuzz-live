# Krikbuzz Live — Architecture

## System Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Browser (React + Vite)                    │
│  Pages: Home, LiveMatch, Intelligence, Predict, Community    │
│  State: Zustand stores (auth, match)                         │
│  Realtime: WebSocket hook with auto-reconnect + replay       │
└──────────────┬──────────────────────────────────────────────┘
               │  REST (axios)  +  WebSocket
               ▼
┌─────────────────────────────────────────────────────────────┐
│                   FastAPI Backend (Python)                    │
│                                                              │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │  REST API   │  │  WebSocket   │  │  Cricket          │  │
│  │  /api/*     │  │  Hub /ws     │  │  Simulator        │  │
│  │             │  │              │  │  (async loop)     │  │
│  └──────┬──────┘  └──────┬───────┘  └────────┬──────────┘  │
│         │                │                    │             │
│  ┌──────▼────────────────▼────────────────────▼──────────┐  │
│  │               AI Service (async)                       │  │
│  │   Commentary │ Moderation │ Ask the Match │ Summary    │  │
│  │   Gemini / Groq / Deterministic fallback               │  │
│  └───────────────────────────────────────────────────────┘  │
└──────────────┬──────────────────────────────────────────────┘
               │
     ┌─────────┴──────────┐
     ▼                    ▼
┌─────────┐         ┌──────────┐
│ Postgres │         │  Redis   │
│ (truth)  │         │ Pub/Sub  │
└─────────┘         └──────────┘
```

## Data Model

```
users
  id, email, name, hashed_password, role (fan|admin), is_active

matches
  id (string e.g. "demo"), title, team1_id, team2_id,
  status (upcoming|live|completed), match_type, venue,
  current_innings, result

teams
  id, name, short_name, color

innings
  id, match_id, innings_number, batting_team_id, bowling_team_id,
  total_runs, total_wickets, total_overs, legal_balls, extras,
  target, is_complete

balls  ← core table, every delivery persisted
  id, match_id, innings_id, seq (globally increasing),
  innings, over, ball_in_over, is_legal,
  runs_off_bat, extras, extra_type (wide|noball|bye|legbye),
  total_runs, is_wicket, wicket_type, dismissed_batsman,
  batsman, bowler, score_runs, score_wickets, score_overs,
  commentary, is_boundary, is_six

predictions
  id, user_id, match_id, innings, over, bucket (0-5|6-10|11+),
  actual_runs, points, is_locked, is_scored
  UNIQUE(user_id, match_id, innings, over)

leaderboard
  id, user_id, match_id, total_points, correct_predictions,
  total_predictions, streak, max_streak
  UNIQUE(user_id, match_id)

chat_messages
  id, match_id, user_id, text, is_moderated, is_flagged, created_at

match_events  ← turning points
  id, match_id, seq, event_type, description, innings, over

ai_commentary
  id, ball_id, match_id, text, source (ai|fallback)
```

## WebSocket Protocol

```
Client connects: ws://host/ws?matchId=demo&since=0

Server sends:
  1. All missed balls (seq > since) in order  ← replay
  2. {"type":"active_fans","count":N}
  3. Live events as they happen:
     - {"type":"ball", seq, innings, over, ball, runs, ...}
     - {"type":"turning_point", event_type, description, ...}
     - {"type":"chat", user_name, text, ...}
     - {"type":"innings_end", ...}
     - {"type":"match_end", result}
     - {"type":"commentary_update", seq, commentary}

Client sends:
  - {"type":"ping"}  →  server replies {"type":"pong"}
```

## Ball Sequence & Replay

Every ball has a globally increasing `seq` integer.  
On reconnect, client passes `?since=lastSeq`.  
Server queries `SELECT * FROM balls WHERE match_id=? AND seq > ? ORDER BY seq`.  
This guarantees no missed or duplicated deliveries.

## Key Design Decisions & Trade-offs

| Decision | Why | Trade-off |
|----------|-----|-----------|
| asyncpg over psycopg2 | Fully async, no thread pool needed | Slightly harder to debug |
| Redis Pub/Sub optional | App works on single machine without Redis | Multi-instance needs Redis |
| Deterministic AI fallback | Demo works without API keys | Less creative commentary |
| SQLite for tests | No Postgres needed in CI | Minor SQL dialect differences |
| Zustand over Redux | Less boilerplate, simpler for this scale | Less powerful devtools |
| bcrypt direct (not passlib) | passlib incompatible with Python 3.13 | Manual truncation at 72 bytes |
| In-memory rate limiting | No Redis required for chat limits | Resets on server restart |

## Scaling to 100,000 Concurrent Fans

1. **10+ backend instances** behind nginx load balancer
2. **Redis Cluster** for Pub/Sub across all instances
3. **PgBouncer** connection pooler between FastAPI and Postgres
4. **Read replicas** for ball history queries
5. **CDN** (Cloudflare) for React SPA static assets
6. **Single simulator instance** — all others listen via Redis
7. **Celery/ARQ** queue for AI calls to avoid rate limiting
8. **WebSocket sticky sessions** on load balancer (or Redis session store)
