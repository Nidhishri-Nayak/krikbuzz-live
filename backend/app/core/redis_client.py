"""
Shared async Redis client + pub/sub helpers.
Falls back gracefully if Redis is not available (pub/sub becomes no-op).
"""
import asyncio
import json
import logging
from typing import Callable, Optional

import redis.asyncio as aioredis

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

_redis: Optional[aioredis.Redis] = None


async def get_redis() -> Optional[aioredis.Redis]:
    global _redis
    if _redis is None:
        try:
            _redis = aioredis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=2,
            )
            await _redis.ping()
            logger.info("Redis connected at %s", settings.REDIS_URL)
        except Exception as exc:
            logger.warning("Redis unavailable (%s) – pub/sub disabled", exc)
            _redis = None
    return _redis


async def publish(channel: str, data: dict) -> None:
    r = await get_redis()
    if r:
        try:
            await r.publish(channel, json.dumps(data))
        except Exception as exc:
            logger.warning("Redis publish error: %s", exc)


async def subscribe(channel: str, callback: Callable[[dict], None]) -> None:
    """Listen to a Redis channel and call callback for each message."""
    r = await get_redis()
    if r is None:
        return
    pubsub = r.pubsub()
    await pubsub.subscribe(channel)
    try:
        async for message in pubsub.listen():
            if message["type"] == "message":
                try:
                    data = json.loads(message["data"])
                    await callback(data)
                except Exception as exc:
                    logger.warning("subscribe callback error: %s", exc)
    except asyncio.CancelledError:
        pass
    finally:
        await pubsub.unsubscribe(channel)
        await pubsub.close()
