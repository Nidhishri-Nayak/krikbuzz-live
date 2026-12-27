"""
Krikbuzz Live – FastAPI Application Entry Point
"""
import asyncio
import logging

from fastapi import FastAPI, Query, WebSocket
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import Base, engine
from app.api import auth, matches, predictions, chat, analytics

logger = logging.getLogger(__name__)
settings = get_settings()

# ─── App instance ─────────────────────────────────────────────────────────────
app = FastAPI(
    title="Krikbuzz Live API",
    description="AI-Powered Real-Time Cricket Match Centre",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# ─── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ──────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(matches.router)
app.include_router(predictions.router)
app.include_router(chat.router)
app.include_router(analytics.router)


# ─── Health ───────────────────────────────────────────────────────────────────
@app.get("/api/health")
async def health():
    return {"status": "ok"}


# ─── WebSocket ────────────────────────────────────────────────────────────────
@app.websocket("/ws")
async def ws_route(
    websocket: WebSocket,
    matchId: str = Query(default="demo"),
    since: int = Query(default=0),
):
    from app.ws.endpoint import websocket_endpoint
    await websocket_endpoint(websocket, match_id=matchId, since=since)


# ─── Startup / Shutdown ───────────────────────────────────────────────────────
@app.on_event("startup")
async def startup():
    # Create tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables created/verified")

    # Create admin user if not exists
    await _ensure_admin()

    # Start Redis pub/sub listener
    from app.ws.hub import start_redis_listener
    await start_redis_listener()

    # Start cricket simulator
    from app.services.simulator import CricketSimulator
    sim = CricketSimulator()
    await sim.start()
    logger.info("Krikbuzz Live backend started")


@app.on_event("shutdown")
async def shutdown():
    from app.services.simulator import CricketSimulator
    sim = CricketSimulator.get_instance()
    if sim:
        await sim.stop()
    logger.info("Krikbuzz Live backend stopped")


async def _ensure_admin():
    from sqlalchemy import select
    from app.core.database import AsyncSessionLocal
    from app.core.security import hash_password
    from app.models.user import User

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.email == settings.ADMIN_EMAIL))
        if not result.scalar_one_or_none():
            admin = User(
                email=settings.ADMIN_EMAIL,
                name="Krikbuzz Admin",
                hashed_password=hash_password(settings.ADMIN_PASSWORD),
                role="admin",
            )
            db.add(admin)
            await db.commit()
            logger.info("Admin user created: %s", settings.ADMIN_EMAIL)
