"""
Turning Point Detector.

Runs asynchronously after each delivery.
Detects: consecutive wickets, high-scoring overs, big boundaries, rate changes.
"""
import logging

from app.core.database import AsyncSessionLocal
from app.models.event import MatchEvent

logger = logging.getLogger(__name__)


async def detect_turning_point(
    match_id: str,
    seq: int,
    innings: int,
    result: dict,
    state,
) -> None:
    try:
        events = []

        # Consecutive wickets (2+)
        if result.get("is_wicket") and state.total_wickets >= 2:
            recent_over_wkts = state.over_wickets[-1] if state.over_wickets else state._current_over_wickets
            if recent_over_wkts >= 2:
                events.append(("consecutive_wickets", f"Multiple wickets in quick succession! {state.total_wickets} down."))

        # High-scoring over (18+ in T20)
        if state.over_runs and state.over_runs[-1] >= 18:
            events.append(("high_scoring_over", f"Massive over! {state.over_runs[-1]} runs scored in over {state.over}."))

        # Six hit
        if result.get("is_six"):
            events.append(("boundary_burst", f"SIX! {result.get('batsman', 'Batsman')} clears the ropes!"))

        # Boundary (4)
        if result.get("is_boundary") and not result.get("is_six"):
            if state.total_runs % 50 == 0 and state.total_runs > 0:
                events.append(("milestone", f"Team milestone: {state.total_runs} runs on the board!"))

        # Sudden rate drop (rate below 5 after being above 8)
        if len(state.over_runs) >= 3:
            recent_avg = sum(state.over_runs[-3:]) / 3
            if recent_avg < 5 and state.run_rate > 7:
                events.append(("sudden_rate_drop", "Bowling side has strangled the run flow in recent overs."))

        for event_type, description in events:
            async with AsyncSessionLocal() as db:
                event = MatchEvent(
                    match_id=match_id,
                    seq=seq,
                    event_type=event_type,
                    description=description,
                    innings=innings,
                    over=state.over,
                )
                db.add(event)
                await db.commit()

            # Broadcast turning point event
            from app.ws.hub import broadcast
            await broadcast(
                match_id,
                {
                    "type": "turning_point",
                    "event_type": event_type,
                    "description": description,
                    "seq": seq,
                    "innings": innings,
                    "over": state.over,
                },
            )
    except Exception as exc:
        logger.debug("turning_point error: %s", exc)
