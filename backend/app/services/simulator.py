"""
Cricket ball simulator.

Runs continuously, delivering one ball every BALL_INTERVAL seconds.
Manages innings, overs, players, scorecards, wickets, extras.
Persists every delivery to the database.
Broadcasts to WebSocket clients via the hub.
"""
import asyncio
import logging
import random
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.ball import Ball
from app.models.match import Innings, Match, Player, Team
from app.models.event import MatchEvent
from app.services.turning_point import detect_turning_point
from app.services.predictions import score_over_predictions

logger = logging.getLogger(__name__)

BALL_INTERVAL = 3.0  # seconds between deliveries
DEMO_MATCH_ID = "demo"
OVERS = 20
MAX_WICKETS = 10

# Player name pools
BATSMEN_POOL = [
    "Rohit Sharma", "Virat Kohli", "KL Rahul", "Shikhar Dhawan", "Suryakumar Yadav",
    "Hardik Pandya", "Rishabh Pant", "Dinesh Karthik", "Axar Patel", "Shardul Thakur",
]
BOWLERS_POOL = [
    "Jasprit Bumrah", "Mohammed Shami", "Bhuvneshwar Kumar", "Ravindra Jadeja",
    "Kuldeep Yadav", "Arshdeep Singh", "Harshal Patel", "Deepak Chahar",
]
BATTING_2 = [
    "David Warner", "Aaron Finch", "Steve Smith", "Glenn Maxwell", "David Miller",
    "Marcus Stoinis", "Tim David", "Matthew Wade", "Pat Cummins", "Josh Hazlewood",
]
BOWLING_2 = [
    "Mitchell Starc", "Josh Hazlewood", "Pat Cummins", "Adam Zampa", "Glenn Maxwell",
    "Ashton Agar", "Cameron Green", "Marcus Stoinis", "Daniel Sams", "Sean Abbott",
]

# Delivery outcome weights: (runs_off_bat, is_wicket, extra_type)
# Probabilities calibrated for realistic T20 cricket
def _random_delivery() -> dict:
    r = random.random()
    # ~3% wide, ~2% no-ball
    if r < 0.03:
        return {"runs_off_bat": 0, "extras": 1, "extra_type": "wide", "is_wicket": False, "is_legal": False}
    if r < 0.05:
        nb_runs = random.choice([0, 0, 0, 1, 2, 4])
        return {"runs_off_bat": nb_runs, "extras": 1, "extra_type": "noball", "is_wicket": False, "is_legal": False}
    # ~1% bye
    if r < 0.06:
        return {"runs_off_bat": 0, "extras": random.choice([1, 2]), "extra_type": "bye", "is_wicket": False, "is_legal": True}
    # ~1% leg-bye
    if r < 0.07:
        return {"runs_off_bat": 0, "extras": random.choice([1, 2, 4]), "extra_type": "legbye", "is_wicket": False, "is_legal": True}
    # ~8% wicket
    if r < 0.15:
        wtype = random.choice(["bowled", "caught", "lbw", "caught", "caught", "runout", "stumped"])
        return {"runs_off_bat": 0, "extras": 0, "extra_type": None, "is_wicket": True, "wicket_type": wtype, "is_legal": True}
    # Runs distribution: 0 (35%), 1 (25%), 2 (12%), 3 (3%), 4 (12%), 5 (1%), 6 (9%)
    runs = random.choices([0, 1, 2, 3, 4, 5, 6], weights=[35, 25, 12, 3, 12, 1, 9])[0]
    return {"runs_off_bat": runs, "extras": 0, "extra_type": None, "is_wicket": False, "is_legal": True}


def _deterministic_delivery(scenario: str) -> dict:
    """Used for testing specific cricket situations."""
    scenarios = {
        "dot": {"runs_off_bat": 0, "extras": 0, "extra_type": None, "is_wicket": False, "is_legal": True},
        "four": {"runs_off_bat": 4, "extras": 0, "extra_type": None, "is_wicket": False, "is_legal": True},
        "six": {"runs_off_bat": 6, "extras": 0, "extra_type": None, "is_wicket": False, "is_legal": True},
        "wicket": {"runs_off_bat": 0, "extras": 0, "extra_type": None, "is_wicket": True, "wicket_type": "bowled", "is_legal": True},
        "wide": {"runs_off_bat": 0, "extras": 1, "extra_type": "wide", "is_wicket": False, "is_legal": False},
        "noball": {"runs_off_bat": 1, "extras": 1, "extra_type": "noball", "is_wicket": False, "is_legal": False},
    }
    return scenarios.get(scenario, scenarios["dot"])


def _fallback_commentary(d: dict) -> str:
    """Deterministic commentary when AI is unavailable."""
    if d.get("is_wicket"):
        wt = d.get("wicket_type", "out")
        batsman = d.get("dismissed_batsman", "Batsman")
        return f"OUT! {batsman} is {wt}! What a moment!"
    runs = d.get("runs_off_bat", 0)
    et = d.get("extra_type")
    if et == "wide":
        return "Wide! Down the leg side, the umpire signals wide."
    if et == "noball":
        return "No-ball! The bowler oversteps – free hit coming up!"
    if et in ("bye", "legbye"):
        return f"{'Bye' if et == 'bye' else 'Leg bye'} – {d.get('extras', 0)} run(s) added."
    if runs == 0:
        return "Dot ball! Tight line from the bowler, no run."
    if runs == 1:
        return "Single taken – quick running between the wickets."
    if runs == 2:
        return "Two runs! Good running by the batsmen."
    if runs == 3:
        return "Three runs! Excellent running converts a boundary into three."
    if runs == 4:
        return "FOUR! Beautifully timed shot, races to the boundary!"
    if runs == 6:
        return "SIX! That's massive! Cleared the ropes with ease!"
    return f"{runs} run(s) off this delivery."


class InningsState:
    """Tracks the state of a single innings."""

    def __init__(self, innings_num: int, batting_pool: list, bowling_pool: list):
        self.innings_num = innings_num
        self.total_runs = 0
        self.total_wickets = 0
        self.legal_balls = 0
        self.extras = 0
        self.over = 0           # 0-indexed completed overs
        self.ball_in_over = 0   # 1-6 legal balls in current over
        self.is_complete = False

        # Player management
        self.batting_pool = list(batting_pool)
        self.bowling_pool = list(bowling_pool)
        self.on_strike = self.batting_pool[0]
        self.non_striker = self.batting_pool[1]
        self.next_bat_idx = 2
        self.bowler_idx = 0
        self.current_bowler = self.bowling_pool[0]
        self.last_bowler: Optional[str] = None

        # Over history for turning point detection
        self.over_runs: list[int] = []  # runs per completed over
        self.over_wickets: list[int] = []
        self._current_over_runs = 0
        self._current_over_wickets = 0

    @property
    def current_over_display(self) -> float:
        return self.over + self.ball_in_over / 10

    @property
    def run_rate(self) -> float:
        total_overs = self.over + self.ball_in_over / 6
        return round(self.total_runs / total_overs, 2) if total_overs > 0 else 0.0

    def next_bowler(self) -> str:
        # Rotate bowlers, don't allow same bowler consecutive overs
        candidates = [b for b in self.bowling_pool if b != self.last_bowler]
        if not candidates:
            candidates = self.bowling_pool
        self.bowler_idx = (self.bowling_pool.index(candidates[0]) + 1) % len(self.bowling_pool)
        return candidates[0]

    def apply_delivery(self, outcome: dict) -> dict:
        """Apply one delivery outcome, return enriched dict with all state."""
        is_legal = outcome.get("is_legal", True)
        runs_off_bat = outcome.get("runs_off_bat", 0)
        extras = outcome.get("extras", 0)
        extra_type = outcome.get("extra_type")
        is_wicket = outcome.get("is_wicket", False)
        wicket_type = outcome.get("wicket_type", None)

        total_del_runs = runs_off_bat + extras
        self.total_runs += total_del_runs
        self.extras += extras
        self._current_over_runs += total_del_runs

        dismissed = None
        if is_wicket:
            dismissed = self.on_strike
            self.total_wickets += 1
            self._current_over_wickets += 1
            if self.next_bat_idx < len(self.batting_pool):
                self.on_strike = self.batting_pool[self.next_bat_idx]
                self.next_bat_idx += 1
            else:
                self.is_complete = True

        if is_legal:
            self.legal_balls += 1
            self.ball_in_over += 1

            # Rotate strike on odd legal runs
            if (runs_off_bat % 2 == 1) and not is_wicket:
                self.on_strike, self.non_striker = self.non_striker, self.on_strike

            # Over complete
            if self.ball_in_over == 6:
                self.over_runs.append(self._current_over_runs)
                self.over_wickets.append(self._current_over_wickets)
                self._current_over_runs = 0
                self._current_over_wickets = 0
                self.over += 1
                self.ball_in_over = 0
                self.last_bowler = self.current_bowler
                self.current_bowler = self.next_bowler()
                # Rotate strike at end of over
                self.on_strike, self.non_striker = self.non_striker, self.on_strike

            if self.total_wickets >= MAX_WICKETS or self.over >= OVERS:
                self.is_complete = True

        result = {
            **outcome,
            "innings": self.innings_num,
            "over": self.over if is_legal and self.ball_in_over == 0 else (self.over if not is_legal else self.over),
            "ball_in_over": self.ball_in_over if is_legal else self.ball_in_over,
            "batsman": self.on_strike if not is_wicket else dismissed,
            "non_striker": self.non_striker,
            "bowler": self.current_bowler,
            "dismissed_batsman": dismissed,
            "total_runs": total_del_runs,
            "score_runs": self.total_runs,
            "score_wickets": self.total_wickets,
            "score_overs": self.current_over_display,
            "is_boundary": runs_off_bat == 4,
            "is_six": runs_off_bat == 6,
            "is_complete": self.is_complete,
        }

        # Fix over/ball_in_over for the delivery record
        if is_legal:
            if self.ball_in_over == 0:
                result["over"] = self.over - 1
                result["ball_in_over"] = 6
            else:
                result["over"] = self.over
                result["ball_in_over"] = self.ball_in_over
        else:
            result["over"] = self.over
            result["ball_in_over"] = self.ball_in_over

        return result


class CricketSimulator:
    _instance: Optional["CricketSimulator"] = None

    def __init__(self):
        self.running = False
        self._task: Optional[asyncio.Task] = None

    @classmethod
    def get_instance(cls) -> Optional["CricketSimulator"]:
        return cls._instance

    async def start(self) -> None:
        CricketSimulator._instance = self
        self.running = True
        self._task = asyncio.create_task(self._run_loop())
        logger.info("Cricket simulator started")

    async def stop(self) -> None:
        self.running = False
        if self._task:
            self._task.cancel()

    async def _run_loop(self) -> None:
        while self.running:
            try:
                await self._simulate_demo_match()
            except asyncio.CancelledError:
                break
            except Exception as exc:
                logger.error("Simulator error: %s", exc, exc_info=True)
                await asyncio.sleep(5)

    async def _simulate_demo_match(self) -> None:
        """Run one complete match (2 innings of 20 overs each)."""
        async with AsyncSessionLocal() as db:
            match = await self._get_or_create_demo_match(db)

        innings_configs = [
            (BATSMEN_POOL, BOWLING_2),   # innings 1
            (BATTING_2, BOWLERS_POOL),   # innings 2
        ]

        seq = await self._get_next_seq(DEMO_MATCH_ID)
        innings_db_ids = await self._get_innings_ids(DEMO_MATCH_ID)

        for inn_num in range(1, 3):
            if not self.running:
                return

            batting, bowling = innings_configs[inn_num - 1]
            state = InningsState(inn_num, batting, bowling)
            innings_db_id = innings_db_ids[inn_num - 1]

            # Update match to live
            async with AsyncSessionLocal() as db:
                match = await db.get(Match, DEMO_MATCH_ID)
                match.status = "live"
                match.current_innings = inn_num
                if not match.started_at:
                    match.started_at = datetime.now(timezone.utc)
                await db.commit()

            while not state.is_complete and self.running:
                outcome = _random_delivery()
                result = state.apply_delivery(outcome)
                seq += 1

                # Build commentary
                commentary = _fallback_commentary({**result, "dismissed_batsman": result.get("dismissed_batsman")})

                # Persist ball
                async with AsyncSessionLocal() as db:
                    ball = Ball(
                        match_id=DEMO_MATCH_ID,
                        innings_id=innings_db_id,
                        seq=seq,
                        innings=inn_num,
                        over=result["over"],
                        ball_in_over=result["ball_in_over"],
                        is_legal=result.get("is_legal", True),
                        runs_off_bat=result.get("runs_off_bat", 0),
                        extras=result.get("extras", 0),
                        extra_type=result.get("extra_type"),
                        total_runs=result["total_runs"],
                        is_wicket=result.get("is_wicket", False),
                        wicket_type=result.get("wicket_type"),
                        dismissed_batsman=result.get("dismissed_batsman"),
                        batsman=result.get("batsman"),
                        bowler=result.get("bowler"),
                        non_striker=result.get("non_striker"),
                        score_runs=result["score_runs"],
                        score_wickets=result["score_wickets"],
                        score_overs=result["score_overs"],
                        commentary=commentary,
                        is_boundary=result.get("is_boundary", False),
                        is_six=result.get("is_six", False),
                    )
                    db.add(ball)

                    # Update innings totals
                    innings_obj = await db.get(Innings, innings_db_id)
                    innings_obj.total_runs = state.total_runs
                    innings_obj.total_wickets = state.total_wickets
                    innings_obj.legal_balls = state.legal_balls
                    innings_obj.extras = state.extras
                    innings_obj.total_overs = state.current_over_display
                    innings_obj.is_complete = state.is_complete
                    if inn_num == 2:
                        innings_obj.target = None  # will be set after inn1

                    await db.flush()
                    ball_id = ball.id

                # Detect turning points asynchronously (don't block delivery)
                asyncio.create_task(
                    detect_turning_point(DEMO_MATCH_ID, seq, inn_num, result, state)
                )

                # Score predictions when over completes
                if result.get("is_legal") and result.get("ball_in_over") == 6:
                    over_num = result["over"] + 1  # 1-indexed
                    asyncio.create_task(
                        score_over_predictions(DEMO_MATCH_ID, inn_num, over_num, state.over_runs[-1])
                    )

                # Build WS message
                ws_msg = {
                    "type": "ball",
                    "seq": seq,
                    "match_id": DEMO_MATCH_ID,
                    "innings": inn_num,
                    "over": result["over"],
                    "ball": result["ball_in_over"],
                    "runs": result["total_runs"],
                    "runs_off_bat": result.get("runs_off_bat", 0),
                    "extras": result.get("extras", 0),
                    "extra_type": result.get("extra_type"),
                    "wicket": result.get("is_wicket", False),
                    "wicket_type": result.get("wicket_type"),
                    "dismissed_batsman": result.get("dismissed_batsman"),
                    "batsman": result.get("batsman"),
                    "bowler": result.get("bowler"),
                    "is_boundary": result.get("is_boundary", False),
                    "is_six": result.get("is_six", False),
                    "score_runs": result["score_runs"],
                    "score_wickets": result["score_wickets"],
                    "score_overs": result["score_overs"],
                    "commentary": commentary,
                    "is_legal": result.get("is_legal", True),
                }

                # Broadcast (try Redis, fall back to direct)
                from app.core.redis_client import publish, get_redis
                r = await get_redis()
                if r:
                    await publish(f"match:{DEMO_MATCH_ID}", ws_msg)
                else:
                    from app.ws.hub import broadcast
                    await broadcast(DEMO_MATCH_ID, ws_msg)

                # Generate AI commentary in background
                asyncio.create_task(self._generate_ai_commentary(ball_id, ws_msg))

                await asyncio.sleep(BALL_INTERVAL)

            # Innings complete: update DB
            async with AsyncSessionLocal() as db:
                innings_obj = await db.get(Innings, innings_db_id)
                innings_obj.is_complete = True
                innings_obj.total_runs = state.total_runs
                innings_obj.total_wickets = state.total_wickets
                innings_obj.total_overs = state.current_over_display
                innings_obj.legal_balls = state.legal_balls
                innings_obj.extras = state.extras

                # Set target for innings 2
                if inn_num == 1:
                    # Set target on innings 2
                    inn2 = await db.get(Innings, innings_db_ids[1])
                    inn2.target = state.total_runs + 1

                await db.commit()

            # Broadcast innings-end event
            from app.ws.hub import broadcast
            await broadcast(
                DEMO_MATCH_ID,
                {
                    "type": "innings_end",
                    "innings": inn_num,
                    "total_runs": state.total_runs,
                    "total_wickets": state.total_wickets,
                    "total_overs": state.current_over_display,
                },
            )

            if inn_num == 1:
                await asyncio.sleep(5)  # brief pause between innings

        # Match complete
        async with AsyncSessionLocal() as db:
            match = await db.get(Match, DEMO_MATCH_ID)
            # Determine result
            inn1_res = await db.get(Innings, innings_db_ids[0])
            inn2_res = await db.get(Innings, innings_db_ids[1])
            t1 = inn1_res.batting_team_id
            t2 = inn2_res.batting_team_id
            r1 = inn1_res.total_runs
            r2 = inn2_res.total_runs
            if r2 > r1:
                remaining = MAX_WICKETS - inn2_res.total_wickets
                result_text = f"Team 2 won by {remaining} wickets"
            elif r1 > r2:
                result_text = f"Team 1 won by {r1 - r2} runs"
            else:
                result_text = "Match tied"
            match.result = result_text
            match.status = "completed"
            match.ended_at = datetime.now(timezone.utc)
            await db.commit()

        from app.ws.hub import broadcast
        await broadcast(
            DEMO_MATCH_ID,
            {"type": "match_end", "result": result_text},
        )

        logger.info("Demo match complete: %s. Resetting in 10s...", result_text)
        await asyncio.sleep(10)

        # Reset for next match loop
        await self._reset_demo_match()

    async def _generate_ai_commentary(self, ball_id: int, ball_data: dict) -> None:
        """Try AI commentary; update DB record if successful."""
        try:
            from app.services.ai_service import ai_commentary
            text = await ai_commentary(ball_data)
            if text:
                async with AsyncSessionLocal() as db:
                    ball = await db.get(Ball, ball_id)
                    if ball:
                        ball.commentary = text
                        await db.commit()
                # Broadcast updated commentary
                from app.ws.hub import broadcast
                await broadcast(
                    DEMO_MATCH_ID,
                    {"type": "commentary_update", "seq": ball_data["seq"], "commentary": text},
                )
        except Exception as exc:
            logger.debug("AI commentary failed: %s", exc)

    async def _get_or_create_demo_match(self, db: AsyncSession) -> Match:
        result = await db.execute(select(Match).where(Match.id == DEMO_MATCH_ID))
        match = result.scalar_one_or_none()
        if match:
            return match

        # Create teams
        t1 = Team(name="India XI", short_name="IND", color="#ff9933")
        t2 = Team(name="Australia XI", short_name="AUS", color="#ffcd00")
        db.add_all([t1, t2])
        await db.flush()

        match = Match(
            id=DEMO_MATCH_ID,
            title="India XI vs Australia XI – T20 Demo",
            team1_id=t1.id,
            team2_id=t2.id,
            status="upcoming",
            match_type="T20",
            venue="Krikbuzz Virtual Stadium",
            overs_per_innings=OVERS,
            toss_winner="India XI",
            toss_decision="bat",
        )
        db.add(match)
        await db.flush()

        inn1 = Innings(
            match_id=DEMO_MATCH_ID,
            innings_number=1,
            batting_team_id=t1.id,
            bowling_team_id=t2.id,
        )
        inn2 = Innings(
            match_id=DEMO_MATCH_ID,
            innings_number=2,
            batting_team_id=t2.id,
            bowling_team_id=t1.id,
        )
        db.add_all([inn1, inn2])
        await db.commit()
        return match

    async def _get_innings_ids(self, match_id: str) -> list[int]:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(Innings)
                .where(Innings.match_id == match_id)
                .order_by(Innings.innings_number.asc())
            )
            innings = result.scalars().all()
            return [i.id for i in innings]

    async def _get_next_seq(self, match_id: str) -> int:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(func.max(Ball.seq)).where(Ball.match_id == match_id)
            )
            max_seq = result.scalar_one_or_none()
            return (max_seq or 0)

    async def _reset_demo_match(self) -> None:
        """Delete the demo match and all related data so it loops."""
        async with AsyncSessionLocal() as db:
            # Delete in dependency order
            from sqlalchemy import delete
            from app.models.ball import Ball
            from app.models.chat import ChatMessage
            from app.models.prediction import Prediction
            from app.models.leaderboard import LeaderboardEntry
            from app.models.event import MatchEvent
            from app.models.commentary import AICommentary

            # Delete AI commentary first (FK to balls)
            balls_subq = select(Ball.id).where(Ball.match_id == DEMO_MATCH_ID)
            await db.execute(delete(AICommentary).where(AICommentary.ball_id.in_(balls_subq)))
            await db.execute(delete(MatchEvent).where(MatchEvent.match_id == DEMO_MATCH_ID))
            await db.execute(delete(Ball).where(Ball.match_id == DEMO_MATCH_ID))
            await db.execute(delete(Prediction).where(Prediction.match_id == DEMO_MATCH_ID))
            await db.execute(delete(LeaderboardEntry).where(LeaderboardEntry.match_id == DEMO_MATCH_ID))
            await db.execute(delete(ChatMessage).where(ChatMessage.match_id == DEMO_MATCH_ID))
            await db.execute(delete(Innings).where(Innings.match_id == DEMO_MATCH_ID))
            await db.execute(delete(Match).where(Match.id == DEMO_MATCH_ID))
            await db.commit()
        logger.info("Demo match reset complete")

    async def deliver_one_ball(self, match_id: str) -> None:
        """Deliver one ball manually (admin-triggered). Only works for demo."""
        pass  # Intentionally left minimal; real delivery happens in loop
