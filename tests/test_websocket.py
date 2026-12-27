"""
WebSocket tests: connection, replay, broadcasting.
"""
import asyncio
import json
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport


@pytest.mark.asyncio
async def test_websocket_connects(app_client):
    """WebSocket endpoint accepts connection."""
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        async with client.websocket_connect("/ws?matchId=demo&since=0") as ws:
            # Should receive replay (empty) then active_fans
            msg = await asyncio.wait_for(ws.receive_text(), timeout=3)
            data = json.loads(msg)
            # First message is either a ball replay or active_fans
            assert data.get("type") in ("ball", "active_fans", "innings_end", "match_end")


@pytest.mark.asyncio
async def test_websocket_ping_pong(app_client):
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        async with client.websocket_connect("/ws?matchId=demo&since=0") as ws:
            # Drain replay
            try:
                while True:
                    msg = await asyncio.wait_for(ws.receive_text(), timeout=1)
                    d = json.loads(msg)
                    if d.get("type") == "active_fans":
                        break
            except asyncio.TimeoutError:
                pass

            await ws.send_text(json.dumps({"type": "ping"}))
            pong = await asyncio.wait_for(ws.receive_text(), timeout=3)
            assert json.loads(pong)["type"] == "pong"


@pytest.mark.asyncio
async def test_websocket_active_fans_count():
    from app.main import app
    from app.ws import hub

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        async with client.websocket_connect("/ws?matchId=testcount&since=0") as ws:
            # Drain messages
            try:
                while True:
                    raw = await asyncio.wait_for(ws.receive_text(), timeout=2)
                    d = json.loads(raw)
                    if d.get("type") == "active_fans":
                        assert d["count"] >= 1
                        return
            except asyncio.TimeoutError:
                pass
