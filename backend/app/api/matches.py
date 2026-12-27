from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.deps import get_current_admin
from app.models.ball import Ball
from app.models.match import Match
from app.schemas.match import BallsResponse, MatchOut

router = APIRouter(prefix="/api/matches", tags=["matches"])


@router.get("", response_model=List[MatchOut])
async def list_matches(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Match)
        .options(
            selectinload(Match.team1),
            selectinload(Match.team2),
            selectinload(Match.innings_list),
        )
        .order_by(Match.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{match_id}", response_model=MatchOut)
async def get_match(match_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Match)
        .where(Match.id == match_id)
        .options(
            selectinload(Match.team1),
            selectinload(Match.team2),
            selectinload(Match.innings_list),
        )
    )
    match = result.scalar_one_or_none()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    return match


@router.get("/{match_id}/balls", response_model=BallsResponse)
async def get_balls(
    match_id: str,
    since: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Ball)
        .where(Ball.match_id == match_id, Ball.seq > since)
        .order_by(Ball.seq.asc())
        .limit(500)
    )
    balls = result.scalars().all()
    return BallsResponse(balls=balls)


@router.post("/{match_id}/simulate")
async def trigger_simulate(
    match_id: str,
    _admin=Depends(get_current_admin),
):
    """Admin-only: manually trigger one delivery (for testing)."""
    from app.services.simulator import CricketSimulator
    sim = CricketSimulator.get_instance()
    if sim is None:
        raise HTTPException(status_code=503, detail="Simulator not running")
    await sim.deliver_one_ball(match_id)
    return {"status": "ball delivered"}
