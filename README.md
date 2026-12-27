# ⚡ KRIKBUZZ LIVE
> Every Ball. Every Fan. Every Moment.

An AI-powered real-time cricket match centre with live WebSocket streaming, ball-by-ball commentary, fan predictions, leaderboard with badges, fan chat with AI moderation, win probability, stadium pulse momentum, and turning point detection.

---

## 🚀 Setup Instructions (Local)

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 15+
- Redis (optional — app works without it)

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Backend setup
```bash
cd backend
python -m venv venv
source venv/Scripts/activate        # Windows Git Bash
# OR: venv\Scripts\activate.bat     # Windows CMD
pip install -r requirements.txt
pip install pydantic[email]
cp ../.env.example .env
# Edit .env if needed (defaults work for local dev)
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Database setup
```sql
CREATE USER krikbuzz WITH PASSWORD 'krikbuzz123';
CREATE DATABASE krikbuzz OWNER krikbuzz;
```

### 4. Frontend setup (new terminal)
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

### 5. Docker (alternative)
```bash
docker-compose up --build
```

---

## 🔑 Test Logins

| Role  | Email                  | Password  |
|-------|------------------------|-----------|
| Admin | admin@krikbuzz.com     | Admin@123 |
| Fan   | Sign up at /signup     | any (8+ chars) |

---

## 🌍 Environment Variables (.env.example)

```env
DATABASE_URL=postgresql+asyncpg://krikbuzz:krikbuzz123@localhost:5432/krikbuzz
REDIS_URL=redis://localhost:6379
SECRET_KEY=change_this_to_a_long_random_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
GEMINI_API_KEY=          # optional
GROQ_API_KEY=            # optional
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:5173
ADMIN_EMAIL=admin@krikbuzz.com
ADMIN_PASSWORD=Admin@123
```

No real secrets are committed to this repository.

---

## ✅ Feature Status

| Feature | Status | Notes |
|---------|--------|-------|
| Live ball-by-ball WebSocket | ✅ Working | Every 3 seconds, loops forever |
| Ball sequence + replay on reconnect | ✅ Working | `since` param replays missed balls |
| JWT Authentication (fan + admin) | ✅ Working | bcrypt password hashing |
| Cricket simulator (T20, 20 overs) | ✅ Working | Wides, no-balls, byes, wickets |
| AI ball-by-ball commentary | ✅ Working | Gemini/Groq with deterministic fallback |
| Ask the Match (AI Q&A) | ✅ Working | Grounded in DB data only |
| Fan predictions + scoring | ✅ Working | 10/3/0 pts, locked per over |
| Leaderboard + badge system | ✅ Working | Bronze/Silver/Gold/Legend |
| Fan chat + AI moderation | ✅ Working | Rate limited 5/10s |
| Stadium Pulse momentum | ✅ Working | Custom metric 0-100 |
| Turning Point Detector | ✅ Working | Wickets, big overs, rate changes |
| Win Probability graph | ✅ Working | Statistical model, clearly labelled |
| Voice Commentary | ✅ Working | Browser Text-to-Speech |
| Fan Reaction buttons | ✅ Working | Live emoji reactions |
| Player Form Cards | ✅ Working | Hot/cold trend per player |
| Match Highlights reel | ✅ Working | Auto-detected top moments |
| Redis Pub/Sub | ✅ Working | Falls back gracefully if unavailable |
| Docker support | ✅ Working | docker-compose up --build |

---

## 🤖 AI Usage Log

| Feature | Model | Prompt strategy |
|---------|-------|----------------|
| Ball commentary | Gemini 1.5 Flash / Llama3-8b | One-line vivid commentary, max 20 words, facts only |
| Chat moderation | Gemini / Llama3 | ALLOW or BLOCK decision |
| Ask the Match | Gemini / Llama3 | Pre-fetch real DB data, inject as context, never invent stats |
| Match summary | Gemini / Llama3 | Full context summary with key highlights |

All AI is **asynchronous** and never blocks the live scoreboard.  
All AI features have **deterministic fallbacks** when no API key is configured.  
The LLM is explicitly instructed never to invent statistics.

---

## 📡 API Endpoints

| Method | Endpoint | Auth |
|--------|----------|------|
| GET | `/api/health` | None |
| POST | `/api/auth/signup` | None |
| POST | `/api/auth/login` | None |
| GET | `/api/matches` | None |
| GET | `/api/matches/{id}` | None |
| GET | `/api/matches/{id}/balls?since={seq}` | None |
| POST | `/api/matches/{id}/predictions` | Fan |
| GET | `/api/matches/{id}/leaderboard` | None |
| POST | `/api/matches/{id}/chat` | Fan |
| GET | `/api/matches/{id}/chat` | None |
| POST | `/api/matches/{id}/ask` | None |
| GET | `/api/matches/{id}/pulse` | None |
| GET | `/api/matches/{id}/events` | None |
| GET | `/api/matches/{id}/summary` | None |
| POST | `/api/matches/{id}/simulate` | Admin |
| WS | `/ws?matchId=demo&since=0` | None |

---

## 🧪 Running Tests

```bash
cd backend
source venv/Scripts/activate
pip install aiosqlite
pytest ../tests/ -v
```

---

## 💡 What I'd Do Next

1. Real cricket API integration (Cricbuzz/ESPNcricinfo) for live international matches
2. Dream Team fantasy cricket with player selection before matches
3. Mobile app (React Native) using the same WebSocket API
4. Push notifications for wickets and boundaries
5. Redis Cluster + horizontal scaling for 100k concurrent fans
