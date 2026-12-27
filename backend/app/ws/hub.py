"""
WebSocket connection hub.

Each connected client is tracked by match_id.
When a ball is delivered:
  1. Stored in DB (done in simulator).
  2. Published to Redis channel "match:{match_id}".
  3. Redis subscriber in this hub broadcasts to all in-process WebSocket clients.

If Redis is unavailable, the simulator calls broadcast() directly (single-process mode).
"""
import asyncio
import json
import logging
from collections import defaultdict
from typing import Dict, Set

from fastapi import WebSocket

logger = logging.getLogger(__name__)

# match_id → set of websocket connections
_clients: Dict[str, Set[WebSocket]] = defaultdict(set)
_lock = asyncio.Lock()


async def register(match_id: str, ws: WebSocket) -> None:
    async with _lock:
        _clients[match_id].add(ws)
    logger.debug("Client registered for match %s (total: %d)", match_id, len(_clients[match_id]))


async def unregister(match_id: str, ws: WebSocket) -> None:
    async with _lock:
        _clients[match_id].discard(ws)
    logger.debug("Client unregistered from match %s", match_id)


async def broadcast(match_id: str, data: dict) -> None:
    """Send JSON message to every client watching this match."""
    message = json.dumps(data)
    dead: list[WebSocket] = []

    for ws in list(_clients.get(match_id, [])):
        try:
            await ws.send_text(message)
        except Exception:
            dead.append(ws)

    for ws in dead:
        await unregister(match_id, ws)


def active_client_count(match_id: str) -> int:
    return len(_clients.get(match_id, set()))


async def start_redis_listener() -> None:
    """Subscribe to Redis and forward ball events to broadcast()."""
    from app.core.redis_client import get_redis
    r = await get_redis()
    if r is None:
        logger.warning("Redis unavailable – using direct broadcast (single-process only)")
        return

    pubsub = r.pubsub()
    await pubsub.psubscribe("match:*")
    logger.info("Redis pubsub listener started")

    async def _listen() -> None:
        async for message in pubsub.listen():
            if message["type"] not in ("pmessage", "message"):
                continue
            channel: str = message.get("channel") or message.get("pattern", "")
            # channel looks like "match:demo"
            match_id = channel.split(":", 1)[-1] if ":" in channel else channel
            try:
                data = json.loads(message["data"])
                await broadcast(match_id, data)
            except Exception as exc:
                logger.warning("Redis listener decode error: %s", exc)

    asyncio.create_task(_listen())
