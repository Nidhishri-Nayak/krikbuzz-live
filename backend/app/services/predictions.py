"""
Prediction scoring service.
Called after every over completes.
"""
import logging

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.leaderboard import LeaderboardEntry
from app.models.prediction import Prediction

logger = logging.getLogger(__name__)

BUCKETS = ["0-5", "6-10", "11+"]


def _runs_to_bucket(runs: int) -> str:
    if runs <= 5:
        return "0-5"
    if runs <= 10:
        return "6-10"
    return "11+"


def _adjacent(b1: str, b2: str) -> bool:
    if b1 == b2:
        return False
    idx1 = BUCKETS.index(b1)
    idx2 = BUCKETS.index(b2)
    return abs(idx1 - idx2) == 1


async def score_over_predictions(match_id: str, innings: int, over: int, actual_runs: int) -> None:
    actual_bucket = _runs_to_bucket(actual_runs)
    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(Prediction).where(
                    Prediction.match_id == match_id,
                    Prediction.innings == innings,
                    Prediction.over == over,
                    Prediction.is_scored == False,
                )
            )
            predictions = result.scalars().all()

            for pred in predictions:
                if pred.bucket == actual_bucket:
                    pts = 10
                elif _adjacent(pred.bucket, actual_bucket):
                    pts = 3
                else:
                    pts = 0

                pred.actual_runs = actual_runs
                pred.points = pts
                pred.is_scored = True
                pred.is_locked = True

                # Update leaderboard
                lb_result = await db.execute(
                    select(LeaderboardEntry).where(
                        LeaderboardEntry.user_id == pred.user_id,
                        LeaderboardEntry.match_id == match_id,
                    )
                )
                lb = lb_result.scalar_one_or_none()
                if lb is None:
                    lb = LeaderboardEntry(user_id=pred.user_id, match_id=match_id)
                    db.add(lb)
                    await db.flush()

                lb.total_points += pts
                lb.total_predictions += 1
                if pts == 10:
                    lb.correct_predictions += 1
                    lb.streak += 1
                    lb.max_streak = max(lb.max_streak, lb.streak)
                else:
                    lb.streak = 0

            await db.commit()
        logger.info("Scored %d predictions for %s inn%d over%d (actual=%d, bucket=%s)",
                    len(predictions), match_id, innings, over, actual_runs, actual_bucket)
    except Exception as exc:
        logger.error("score_over_predictions error: %s", exc)
