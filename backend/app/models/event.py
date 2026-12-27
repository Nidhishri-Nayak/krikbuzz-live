from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class MatchEvent(Base):
    __tablename__ = "match_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id"), nullable=False, index=True)
    seq: Mapped[int] = mapped_column(Integer, nullable=False)   # ball seq that triggered this
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)
    # e.g. consecutive_wickets | high_scoring_over | big_partnership | sudden_rate_drop | boundary_burst
    description: Mapped[str] = mapped_column(Text, nullable=False)
    innings: Mapped[int] = mapped_column(Integer, nullable=False)
    over: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    match = relationship("Match", back_populates="events")
