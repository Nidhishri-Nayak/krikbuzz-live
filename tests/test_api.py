"""
Tests for all mandatory API endpoints.
"""
import pytest
import pytest_asyncio


# ─── Health ───────────────────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_health(app_client):
    r = await app_client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


# ─── Auth ─────────────────────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_signup(app_client):
    r = await app_client.post(
        "/api/auth/signup",
        json={"email": "fan1@test.com", "password": "password123", "name": "Fan One"},
    )
    assert r.status_code == 201
    data = r.json()
    assert "token" in data
    assert data["user"]["email"] == "fan1@test.com"
    assert data["user"]["role"] == "fan"


@pytest.mark.asyncio
async def test_signup_duplicate(app_client):
    await app_client.post(
        "/api/auth/signup",
        json={"email": "dup@test.com", "password": "password123", "name": "Dup"},
    )
    r = await app_client.post(
        "/api/auth/signup",
        json={"email": "dup@test.com", "password": "password123", "name": "Dup"},
    )
    assert r.status_code == 409


@pytest.mark.asyncio
async def test_signup_weak_password(app_client):
    r = await app_client.post(
        "/api/auth/signup",
        json={"email": "weak@test.com", "password": "123", "name": "Weak"},
    )
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_login(app_client):
    await app_client.post(
        "/api/auth/signup",
        json={"email": "logintest@test.com", "password": "password123", "name": "Login"},
    )
    r = await app_client.post(
        "/api/auth/login",
        json={"email": "logintest@test.com", "password": "password123"},
    )
    assert r.status_code == 200
    assert "token" in r.json()


@pytest.mark.asyncio
async def test_login_wrong_password(app_client):
    await app_client.post(
        "/api/auth/signup",
        json={"email": "wrongpwd@test.com", "password": "password123", "name": "Wrong"},
    )
    r = await app_client.post(
        "/api/auth/login",
        json={"email": "wrongpwd@test.com", "password": "badpassword"},
    )
    assert r.status_code == 401


# ─── Admin role guard ─────────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_admin_simulate_forbidden_for_fan(app_client):
    # Sign up fan
    r = await app_client.post(
        "/api/auth/signup",
        json={"email": "fanonly@test.com", "password": "password123", "name": "Fan Only"},
    )
    token = r.json()["token"]
    r2 = await app_client.post(
        "/api/matches/demo/simulate",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert r2.status_code == 403


@pytest.mark.asyncio
async def test_admin_login(app_client):
    r = await app_client.post(
        "/api/auth/login",
        json={"email": "admin@krikbuzz.com", "password": "Admin@123"},
    )
    assert r.status_code == 200
    assert r.json()["user"]["role"] == "admin"


# ─── Matches ──────────────────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_list_matches(app_client):
    r = await app_client.get("/api/matches")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


@pytest.mark.asyncio
async def test_get_balls_since(app_client):
    r = await app_client.get("/api/matches/demo/balls?since=0")
    assert r.status_code == 200
    assert "balls" in r.json()


# ─── Predictions ──────────────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_prediction_requires_auth(app_client):
    r = await app_client.post(
        "/api/matches/demo/predictions",
        json={"innings": 1, "over": 5, "bucket": "6-10"},
    )
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_prediction_duplicate_rejected(app_client):
    # Sign up fresh user
    r = await app_client.post(
        "/api/auth/signup",
        json={"email": "pred_dup@test.com", "password": "password123", "name": "Pred Dup"},
    )
    token = r.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create demo match first
    from app.core.database import AsyncSessionLocal
    from app.models.match import Match, Team, Innings
    async with AsyncSessionLocal() as db:
        t1 = Team(name="T1", short_name="T1", color="#fff")
        t2 = Team(name="T2", short_name="T2", color="#000")
        db.add_all([t1, t2])
        await db.flush()
        m = Match(id="demo", title="Demo", team1_id=t1.id, team2_id=t2.id, status="live")
        db.add(m)
        await db.flush()
        i1 = Innings(match_id="demo", innings_number=1, batting_team_id=t1.id, bowling_team_id=t2.id)
        i2 = Innings(match_id="demo", innings_number=2, batting_team_id=t2.id, bowling_team_id=t1.id)
        db.add_all([i1, i2])
        await db.commit()

    r1 = await app_client.post(
        "/api/matches/demo/predictions",
        json={"innings": 1, "over": 10, "bucket": "6-10"},
        headers=headers,
    )
    assert r1.status_code in (201, 400)  # 400 if over already started

    r2 = await app_client.post(
        "/api/matches/demo/predictions",
        json={"innings": 1, "over": 10, "bucket": "0-5"},
        headers=headers,
    )
    assert r2.status_code in (409, 400)  # duplicate


# ─── Leaderboard ─────────────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_leaderboard(app_client):
    r = await app_client.get("/api/matches/demo/leaderboard")
    assert r.status_code == 200
    data = r.json()
    assert "entries" in data


# ─── Chat rate limiting ───────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_chat_rate_limit(app_client):
    r = await app_client.post(
        "/api/auth/signup",
        json={"email": "ratelimit@test.com", "password": "password123", "name": "Rate"},
    )
    token = r.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    for _ in range(5):
        await app_client.post(
            "/api/matches/demo/chat",
            json={"text": "Great match!"},
            headers=headers,
        )

    r_over = await app_client.post(
        "/api/matches/demo/chat",
        json={"text": "One more!"},
        headers=headers,
    )
    assert r_over.status_code == 429
