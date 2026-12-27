# Krikbuzz Live – Technical Documentation

## WebSocket Protocol

Connect: `ws://localhost:8000/ws?matchId=demo&since=0`

The `since` parameter is the last ball sequence number you received.  
On reconnect, set it to your last received `seq` to replay missed balls.

### Message Types (Server → Client)

| type | Fields | Description |
|------|--------|-------------|
| `ball` | seq, innings, over, ball, runs, wicket, commentary, score_runs, score_wickets, ... | Live ball delivery |
| `active_fans` | count | Fans currently watching |
| `turning_point` | event_type, description, seq, innings, over | Key match moment detected |
| `innings_end` | innings, total_runs, total_wickets, total_overs | Innings complete |
| `match_end` | result | Match finished |
| `chat` | id, user_name, text, created_at | Fan chat message |
| `commentary_update` | seq, commentary | AI commentary updated for a past ball |
| `pong` | — | Response to client ping |

### Message Types (Client → Server)

| type | Description |
|------|-------------|
| `ping` | Keep-alive, server responds with pong |

---

## Ball Sequence Numbers

- Each ball in a match has a globally increasing `seq` integer starting from 1.
- Sequence numbers never reset within a match session.
- When the demo match resets after completion, it starts a fresh match with `seq` from 1.
- Use `seq` to detect missed balls and request replay via `GET /api/matches/{id}/balls?since={seq}`.

---

## Cricket Rules Implemented

- **Legal delivery**: Counts as a ball in the over. Includes: normal balls, byes, leg-byes.
- **Illegal delivery**: Does NOT count as a ball. Includes: wides, no-balls. These add extras.
- **Over completion**: After 6 legal deliveries, over advances, bowler rotates, strike rotates.
- **Innings completion**: After 10 wickets OR 20 overs.
- **Run rate**: total_runs / total_overs (overs = legal_balls / 6).
- **Second innings target**: First innings total + 1.

---

## Prediction Scoring

| Result | Points |
|--------|--------|
| Exact bucket match | 10 |
| Adjacent bucket (0-5↔6-10 or 6-10↔11+) | 3 |
| Non-adjacent bucket | 0 |

Buckets: `0-5` · `6-10` · `11+` runs per over.

Predictions are locked when the predicted over starts. One prediction per user per over per innings.

---

## Stadium Pulse Formula

Momentum score (0-100) based on the last 5 overs:

```
raw = (total_runs * 2) + (boundaries * 3) + (sixes * 2) - (wickets * 8)
score = clamp(50 + raw, 0, 100)
```

This is a custom analytical metric for display purposes only.  
It is **not** an official win probability or Duckworth-Lewis calculation.

---

## AI Integration

### Commentary
Prompt: one-line vivid commentary (max 20 words) using only provided ball facts.

### Chat Moderation  
Prompt: `ALLOW` or `BLOCK` based on content. Deterministic keyword fallback if AI unavailable.

### Ask the Match
Pre-fetches real data from DB, constructs context string, then sends to LLM with strict "data only" instruction. Never makes up statistics.

---

## Database Indexes

- `balls.match_id` — fast per-match queries
- `balls.seq` — fast since-N queries  
- `balls.match_id + seq` — combo queries for reconnect replay
- `predictions.user_id + match_id + innings + over` — unique constraint
- `leaderboard.user_id + match_id` — unique constraint
- `chat_messages.match_id` — fast chat history
- `users.email` — fast login lookup
