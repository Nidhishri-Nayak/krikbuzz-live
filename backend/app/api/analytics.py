"""
Analytics endpoints: Stadium Pulse momentum, turning points, innings summary.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.ball import Ball
from app.models.event import MatchEvent
from app.models.match import Innings, Match

router = APIRouter(prefix="/api/matches", tags=["analytics"])


@router.get("/{match_id}/pulse")
async def stadium_pulse(match_id: str, db: AsyncSession = Depends(get_db)):
    """
    Stadium Pulse: a momentum score for each team based on recent balls.
    Returns per-over run data and momentum score (0-100 for each team).
    This is a custom analytical metric, NOT an official win probability.
    """
    match_result = await db.execute(select(Match).where(Match.id == match_id))
    if not match_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Match not found")

    innings_result = await db.execute(
        select(Innings).where(Innings.match_id == match_id).order_by(Innings.innings_number)
    )
    innings_list = innings_result.scalars().all()

    balls_result = await db.execute(
        select(Ball).where(Ball.match_id == match_id).order_by(Ball.seq.asc())
    )
    all_balls = balls_result.scalars().all()

    # Build over-by-over data
    over_data = {}
    for ball in all_balls:
        key = (ball.innings, ball.over)
        if key not in over_data:
            over_data[key] = {"runs": 0, "wickets": 0, "boundaries": 0, "sixes": 0}
        over_data[key]["runs"] += ball.total_runs
        if ball.is_wicket:
            over_data[key]["wickets"] += 1
        if ball.is_boundary:
            over_data[key]["boundaries"] += 1
        if ball.is_six:
            over_data[key]["sixes"] += 1

    # Calculate momentum for last 5 overs
    def calc_momentum(innings_num: int) -> dict:
        overs = [(k, v) for k, v in over_data.items() if k[0] == innings_num]
        overs.sort(key=lambda x: x[0][1])
        recent = overs[-5:] if len(overs) >= 5 else overs

        if not recent:
            return {"score": 50, "trend": "neutral", "recent_runs": 0, "recent_wickets": 0}

        total_runs = sum(v["runs"] for _, v in recent)
        total_wickets = sum(v["wickets"] for _, v in recent)
        boundaries = sum(v["boundaries"] + v["sixes"] * 2 for _, v in recent)

        # Momentum formula: runs boost, wickets penalise
        raw = (total_runs * 2) + (boundaries * 3) - (total_wickets * 8)
        # Normalise to 0-100
        score = max(0, min(100, int(50 + raw)))

        trend = "rising" if total_runs > 30 else "falling" if total_wickets > 2 else "neutral"

        return {
            "score": score,
            "trend": trend,
            "recent_runs": total_runs,
            "recent_wickets": total_wickets,
            "recent_boundaries": boundaries,
        }

    over_list = []
    for (inn, ovr), data in sorted(over_data.items()):
        over_list.append({
            "innings": inn,
            "over": ovr + 1,
            **data,
        })

    return {
        "disclaimer": "Stadium Pulse is a custom analytical metric, not official win probability.",
        "innings1_momentum": calc_momentum(1),
        "innings2_momentum": calc_momentum(2),
        "over_data": over_list,
        "innings": [
            {
                "innings_number": i.innings_number,
                "total_runs": i.total_runs,
                "total_wickets": i.total_wickets,
                "total_overs": i.total_overs,
            }
            for i in innings_list
        ],
    }


@router.get("/{match_id}/events")
async def turning_points(match_id: str, db: AsyncSession = Depends(get_db)):
    """Return detected turning point events."""
    result = await db.execute(
        select(MatchEvent)
        .where(MatchEvent.match_id == match_id)
        .order_by(MatchEvent.seq.asc())
    )
    events = result.scalars().all()
    return [
        {
            "id": e.id,
            "seq": e.seq,
            "event_type": e.event_type,
            "description": e.description,
            "innings": e.innings,
            "over": e.over,
            "created_at": e.created_at.isoformat(),
        }
        for e in events
    ]


@router.get("/{match_id}/summary")
async def match_summary(match_id: str, db: AsyncSession = Depends(get_db)):
    """AI-generated match summary."""
    from app.services.ai_service import ai_ask_match
    answer = await ai_ask_match(match_id, "Give me a complete match summary with key highlights.", db)
    return {"summary": answer}
