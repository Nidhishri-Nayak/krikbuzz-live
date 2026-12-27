from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.leaderboard import LeaderboardEntry
from app.models.match import Match
from app.models.prediction import Prediction
from app.models.user import User
from app.schemas.prediction import (
    LeaderboardResponse,
    LeaderboardEntry as LeaderboardEntrySchema,
    PredictionOut,
    PredictionRequest,
)

router = APIRouter(prefix="/api/matches", tags=["predictions"])


@router.post("/{match_id}/predictions", response_model=PredictionOut, status_code=status.HTTP_201_CREATED)
async def create_prediction(
    match_id: str,
    body: PredictionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify match exists
    match_result = await db.execute(select(Match).where(Match.id == match_id))
    match = match_result.scalar_one_or_none()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    if match.status == "completed":
        raise HTTPException(status_code=400, detail="Match already completed")

    # Check for duplicate prediction
    existing = await db.execute(
        select(Prediction).where(
            Prediction.user_id == current_user.id,
            Prediction.match_id == match_id,
            Prediction.innings == body.innings,
            Prediction.over == body.over,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Already predicted for this over")

    # Check if over already started (locked)
    # Over is locked if match's current over >= predicted over (in that innings)
    if match.current_innings == body.innings:
        from app.models.ball import Ball
        last_ball_result = await db.execute(
            select(Ball)
            .where(Ball.match_id == match_id, Ball.innings == body.innings)
            .order_by(Ball.seq.desc())
            .limit(1)
        )
        last_ball = last_ball_result.scalar_one_or_none()
        if last_ball and last_ball.over + 1 >= body.over:
            raise HTTPException(status_code=400, detail="Over already started, predictions locked")

    prediction = Prediction(
        user_id=current_user.id,
        match_id=match_id,
        innings=body.innings,
        over=body.over,
        bucket=body.bucket,
        is_locked=False,
    )
    db.add(prediction)
    await db.flush()
    await db.refresh(prediction)
    return prediction


@router.get("/{match_id}/leaderboard", response_model=LeaderboardResponse)
async def get_leaderboard(match_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(LeaderboardEntry, User.name)
        .join(User, User.id == LeaderboardEntry.user_id)
        .where(LeaderboardEntry.match_id == match_id)
        .order_by(LeaderboardEntry.total_points.desc())
    )
    rows = result.all()
    entries = []
    for rank, (entry, name) in enumerate(rows, start=1):
        entries.append(
            LeaderboardEntrySchema(
                rank=rank,
                user_id=entry.user_id,
                user_name=name,
                total_points=entry.total_points,
                correct_predictions=entry.correct_predictions,
                total_predictions=entry.total_predictions,
                streak=entry.streak,
                max_streak=entry.max_streak,
            )
        )
    return LeaderboardResponse(entries=entries)
