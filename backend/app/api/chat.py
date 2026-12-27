import time
from collections import defaultdict, deque

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.chat import ChatMessage
from app.models.match import Match
from app.models.user import User
from app.schemas.chat import AskRequest, AskResponse, ChatMessageOut, ChatRequest
from app.services.ai_service import ai_moderate_message, ai_ask_match
from app.ws.hub import broadcast

router = APIRouter(prefix="/api/matches", tags=["chat"])

# In-memory rate-limit store: {user_id: deque of timestamps}
_rate_store: dict[int, deque] = defaultdict(lambda: deque())
RATE_LIMIT = 5
RATE_WINDOW = 10  # seconds


def _check_rate_limit(user_id: int) -> None:
    now = time.time()
    q = _rate_store[user_id]
    while q and now - q[0] > RATE_WINDOW:
        q.popleft()
    if len(q) >= RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Rate limit exceeded – max 5 messages per 10 seconds")
    q.append(now)


@router.post("/{match_id}/chat", response_model=ChatMessageOut, status_code=status.HTTP_201_CREATED)
async def send_chat(
    match_id: str,
    body: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify match
    result = await db.execute(select(Match).where(Match.id == match_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Match not found")

    # Rate limit
    _check_rate_limit(current_user.id)

    # AI moderation
    is_ok = await ai_moderate_message(body.text)
    if not is_ok:
        raise HTTPException(status_code=422, detail="Message rejected by content moderation")

    msg = ChatMessage(
        match_id=match_id,
        user_id=current_user.id,
        text=body.text,
        is_moderated=True,
        is_flagged=False,
    )
    db.add(msg)
    await db.flush()
    await db.refresh(msg)

    out = ChatMessageOut(
        id=msg.id,
        match_id=msg.match_id,
        user_id=msg.user_id,
        user_name=current_user.name,
        text=msg.text,
        created_at=msg.created_at,
    )

    # Broadcast to WebSocket clients
    await broadcast(
        match_id,
        {
            "type": "chat",
            "id": msg.id,
            "user_name": current_user.name,
            "user_id": current_user.id,
            "text": msg.text,
            "created_at": msg.created_at.isoformat(),
        },
    )

    return out


@router.get("/{match_id}/chat")
async def get_chat(match_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ChatMessage, User.name)
        .join(User, User.id == ChatMessage.user_id)
        .where(ChatMessage.match_id == match_id, ChatMessage.is_flagged == False)
        .order_by(ChatMessage.created_at.desc())
        .limit(100)
    )
    rows = result.all()
    return [
        ChatMessageOut(
            id=m.id,
            match_id=m.match_id,
            user_id=m.user_id,
            user_name=name,
            text=m.text,
            created_at=m.created_at,
        )
        for m, name in reversed(rows)
    ]


@router.post("/{match_id}/ask", response_model=AskResponse)
async def ask_match(
    match_id: str,
    body: AskRequest,
    db: AsyncSession = Depends(get_db),
):
    answer = await ai_ask_match(match_id, body.question, db)
    return AskResponse(answer=answer)
