"""
WebSocket endpoint: /ws?matchId=demo&since=0

Protocol:
  - Client connects and sends nothing (or sends {"type":"ping"}).
  - Server replays all balls with seq > since, then streams live events.
  - Every ball message has type="ball".
  - Server sends {"type":"pong"} in response to {"type":"ping"}.
  - Server sends {"type":"active_fans","count":N} periodically.
"""
import asyncio
import json
import logging

from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.ball import Ball
from app.ws.hub import active_client_count, broadcast, register, unregister

logger = logging.getLogger(__name__)

PING_INTERVAL = 15  # seconds


def _ball_to_dict(ball: Ball) -> dict:
    return {
        "type": "ball",
        "seq": ball.seq,
        "innings": ball.innings,
        "over": ball.over,
        "ball": ball.ball_in_over,
        "runs": ball.total_runs,
        "runs_off_bat": ball.runs_off_bat,
        "extras": ball.extras,
        "extra_type": ball.extra_type,
        "wicket": ball.is_wicket,
        "wicket_type": ball.wicket_type,
        "dismissed_batsman": ball.dismissed_batsman,
        "batsman": ball.batsman,
        "bowler": ball.bowler,
        "is_boundary": ball.is_boundary,
        "is_six": ball.is_six,
        "score_runs": ball.score_runs,
        "score_wickets": ball.score_wickets,
        "score_overs": ball.score_overs,
        "commentary": ball.commentary,
        "is_legal": ball.is_legal,
        "match_id": ball.match_id,
    }


async def websocket_endpoint(ws: WebSocket, match_id: str, since: int = 0) -> None:
    await ws.accept()
    await register(match_id, ws)

    # Replay missed balls
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Ball)
            .where(Ball.match_id == match_id, Ball.seq > since)
            .order_by(Ball.seq.asc())
            .limit(2000)
        )
        missed = result.scalars().all()

    for ball in missed:
        try:
            await ws.send_text(json.dumps(_ball_to_dict(ball)))
        except Exception:
            await unregister(match_id, ws)
            return

    # Notify how many fans are watching
    try:
        await ws.send_text(
            json.dumps({"type": "active_fans", "count": active_client_count(match_id)})
        )
    except Exception:
        await unregister(match_id, ws)
        return

    # Keep-alive loop
    async def _keepalive() -> None:
        while True:
            await asyncio.sleep(PING_INTERVAL)
            try:
                count = active_client_count(match_id)
                await ws.send_text(json.dumps({"type": "active_fans", "count": count}))
            except Exception:
                break

    keepalive_task = asyncio.create_task(_keepalive())

    try:
        while True:
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
                if msg.get("type") == "ping":
                    await ws.send_text(json.dumps({"type": "pong"}))
            except Exception:
                pass
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        logger.debug("WS error: %s", exc)
    finally:
        keepalive_task.cancel()
        await unregister(match_id, ws)
