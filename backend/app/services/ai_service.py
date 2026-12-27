"""
AI service: commentary generation, chat moderation, ask-the-match.

Falls back gracefully when no API key is configured.
All AI calls are async and never block the simulator or WebSocket hub.
"""
import asyncio
import logging
import re
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# ─── Abusive word list for deterministic fallback moderation ─────────────────
_BAD_WORDS = {
    "spam", "hate", "kill", "abuse", "idiot", "stupid", "moron",
    "racist", "sexist", "offensive",
}


def _deterministic_moderate(text: str) -> bool:
    """Returns True if the message is acceptable."""
    lower = text.lower()
    for word in _BAD_WORDS:
        if word in lower:
            return False
    return True


# ─── Commentary fallback ──────────────────────────────────────────────────────
def _fallback_commentary_text(ball_data: dict) -> str:
    runs = ball_data.get("runs_off_bat", 0)
    is_wicket = ball_data.get("wicket", False)
    extra_type = ball_data.get("extra_type")

    if is_wicket:
        return f"OUT! {ball_data.get('dismissed_batsman', 'Batsman')} is {ball_data.get('wicket_type', 'out')}!"
    if extra_type == "wide":
        return "Wide ball! The umpire extends both arms."
    if extra_type == "noball":
        return "No ball! The bowler oversteps, free hit on the next delivery!"
    if extra_type in ("bye", "legbye"):
        return f"{'Leg bye' if extra_type == 'legbye' else 'Bye'} – the batsman missed, {ball_data.get('extras', 0)} run(s)."
    if runs == 0:
        return "Dot ball! Excellent delivery, no run."
    if runs == 1:
        return "One run taken off this delivery."
    if runs == 2:
        return "Two runs! Great running between the wickets."
    if runs == 4:
        return "FOUR! Beautifully timed, the ball races to the boundary!"
    if runs == 6:
        return "SIX! That's enormous! The ball flies over the ropes!"
    return f"{runs} run(s) scored off this delivery."


# ─── Gemini helper ────────────────────────────────────────────────────────────
async def _call_gemini(prompt: str) -> Optional[str]:
    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        loop = asyncio.get_event_loop()
        response = await loop.run_in_executor(None, lambda: model.generate_content(prompt))
        return response.text.strip()
    except Exception as exc:
        logger.debug("Gemini error: %s", exc)
        return None


# ─── Groq helper ─────────────────────────────────────────────────────────────
async def _call_groq(prompt: str) -> Optional[str]:
    try:
        from groq import Groq
        client = Groq(api_key=settings.GROQ_API_KEY)
        loop = asyncio.get_event_loop()

        def _sync():
            return client.chat.completions.create(
                model="llama3-8b-8192",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=200,
                temperature=0.7,
            )

        response = await loop.run_in_executor(None, _sync)
        return response.choices[0].message.content.strip()
    except Exception as exc:
        logger.debug("Groq error: %s", exc)
        return None


async def _call_ai(prompt: str) -> Optional[str]:
    if settings.GEMINI_API_KEY:
        return await _call_gemini(prompt)
    if settings.GROQ_API_KEY:
        return await _call_groq(prompt)
    return None


# ─── Public API ───────────────────────────────────────────────────────────────

async def ai_commentary(ball_data: dict) -> str:
    """Generate a one-line commentary for a delivery."""
    if not settings.ai_available:
        return _fallback_commentary_text(ball_data)

    over = ball_data.get("over", 0)
    ball = ball_data.get("ball", 0)
    runs = ball_data.get("runs_off_bat", 0)
    is_wicket = ball_data.get("wicket", False)
    extra_type = ball_data.get("extra_type", "")
    batsman = ball_data.get("batsman", "batsman")
    bowler = ball_data.get("bowler", "bowler")
    score = f"{ball_data.get('score_runs', 0)}/{ball_data.get('score_wickets', 0)}"

    prompt = (
        f"You are a cricket commentator. Write exactly ONE short, vivid commentary sentence "
        f"(max 20 words) for this delivery. Facts only – do NOT invent statistics.\n"
        f"Over {over}.{ball}, Batsman: {batsman}, Bowler: {bowler}, "
        f"Runs off bat: {runs}, Extra: {extra_type or 'none'}, Wicket: {is_wicket}, "
        f"Score: {score}."
    )

    result = await _call_ai(prompt)
    return result or _fallback_commentary_text(ball_data)


async def ai_moderate_message(text: str) -> bool:
    """Returns True if the message passes moderation."""
    if not settings.ai_available:
        return _deterministic_moderate(text)

    prompt = (
        f"You are a content moderator for a cricket fan chat app. "
        f"Reply with exactly one word: ALLOW or BLOCK.\n"
        f"Message: \"{text}\"\n"
        f"Block messages that contain: hate speech, abuse, threats, explicit content, spam.\n"
        f"Allow cricket discussion, excitement, mild frustration."
    )

    result = await _call_ai(prompt)
    if result is None:
        return _deterministic_moderate(text)
    return "ALLOW" in result.upper()


async def ai_ask_match(match_id: str, question: str, db: AsyncSession) -> str:
    """Answer a fan's question about the match using ONLY stored data."""
    # Gather real data first
    from app.models.ball import Ball
    from app.models.match import Match, Innings

    match_result = await db.execute(
        select(Match).where(Match.id == match_id)
    )
    match = match_result.scalar_one_or_none()
    if not match:
        return "Match not found."

    innings_result = await db.execute(
        select(Innings).where(Innings.match_id == match_id).order_by(Innings.innings_number)
    )
    innings_list = innings_result.scalars().all()

    # Latest ball
    latest_ball_result = await db.execute(
        select(Ball).where(Ball.match_id == match_id).order_by(Ball.seq.desc()).limit(1)
    )
    latest_ball = latest_ball_result.scalar_one_or_none()

    # Batsman stats: sum runs grouped by batsman for current innings
    current_innings_num = match.current_innings

    batsman_stats_result = await db.execute(
        select(Ball.batsman, func.sum(Ball.runs_off_bat).label("runs"))
        .where(Ball.match_id == match_id, Ball.innings == current_innings_num)
        .group_by(Ball.batsman)
        .order_by(func.sum(Ball.runs_off_bat).desc())
        .limit(5)
    )
    batsman_stats = batsman_stats_result.all()

    # Bowler stats: wickets
    bowler_stats_result = await db.execute(
        select(Ball.bowler, func.count(Ball.id).label("wickets"))
        .where(Ball.match_id == match_id, Ball.innings == current_innings_num, Ball.is_wicket == True)
        .group_by(Ball.bowler)
        .order_by(func.count(Ball.id).desc())
        .limit(5)
    )
    bowler_stats = bowler_stats_result.all()

    # Build context string
    context_parts = [f"Match: {match.title}", f"Status: {match.status}"]

    for inn in innings_list:
        overs_str = f"{inn.total_overs:.1f}"
        context_parts.append(
            f"Innings {inn.innings_number}: {inn.total_runs}/{inn.total_wickets} in {overs_str} overs"
            + (f" (target: {inn.target})" if inn.target else "")
        )

    if latest_ball:
        context_parts.append(
            f"Last ball: Over {latest_ball.over}.{latest_ball.ball_in_over}, "
            f"{latest_ball.batsman} vs {latest_ball.bowler}, "
            f"{'WICKET ' + latest_ball.wicket_type if latest_ball.is_wicket else str(latest_ball.total_runs) + ' run(s)'}"
        )

    if batsman_stats:
        context_parts.append("Top batsmen (current innings): " +
            ", ".join(f"{row.batsman}: {row.runs}" for row in batsman_stats if row.batsman))

    if bowler_stats:
        context_parts.append("Wicket-takers (current innings): " +
            ", ".join(f"{row.bowler}: {row.wickets}wkt" for row in bowler_stats if row.bowler))

    context = "\n".join(context_parts)

    if not settings.ai_available:
        # Deterministic keyword-based answers
        q = question.lower()
        if "top scorer" in q or "highest score" in q or "most runs" in q:
            if batsman_stats and batsman_stats[0].batsman:
                return f"The top scorer in the current innings is {batsman_stats[0].batsman} with {batsman_stats[0].runs} runs."
            return "No batting data available yet."
        if "wicket" in q and "how many" in q:
            if innings_list:
                inn = next((i for i in innings_list if i.innings_number == current_innings_num), None)
                return f"{inn.total_wickets} wicket(s) have fallen in innings {current_innings_num}." if inn else "No data."
        if "score" in q or "run rate" in q:
            if innings_list:
                inn = next((i for i in innings_list if i.innings_number == current_innings_num), None)
                if inn:
                    rr = round(inn.total_runs / max(inn.total_overs, 0.1), 2)
                    return f"Current score: {inn.total_runs}/{inn.total_wickets} in {inn.total_overs:.1f} overs. Run rate: {rr}."
        if "batting" in q or "who is on" in q:
            if latest_ball:
                return f"{latest_ball.batsman} is currently at the crease."
        if "bowler" in q:
            if latest_ball:
                return f"{latest_ball.bowler} is the current bowler."
        return f"Based on available data: {context}"

    prompt = (
        f"You are an AI cricket analyst for Krikbuzz Live. "
        f"Answer the fan's question ONLY using the data provided below. "
        f"Do NOT invent statistics. If the data doesn't have an answer, say so honestly.\n\n"
        f"MATCH DATA:\n{context}\n\n"
        f"FAN QUESTION: {question}\n\n"
        f"Give a concise, accurate answer in 1-3 sentences."
    )

    result = await _call_ai(prompt)
    return result or f"Based on available match data: {context}"
