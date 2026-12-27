from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Ball(Base):
    __tablename__ = "balls"

    id: Mapped[int] = mapped_column(primary_key=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id"), nullable=False, index=True)
    innings_id: Mapped[int] = mapped_column(ForeignKey("innings.id"), nullable=False)
    seq: Mapped[int] = mapped_column(Integer, nullable=False, index=True)  # globally increasing within match
    innings: Mapped[int] = mapped_column(Integer, nullable=False)
    over: Mapped[int] = mapped_column(Integer, nullable=False)   # 0-indexed over number
    ball_in_over: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-6 (legal balls only)
    is_legal: Mapped[bool] = mapped_column(Boolean, default=True)

    # Runs
    runs_off_bat: Mapped[int] = mapped_column(Integer, default=0)
    extras: Mapped[int] = mapped_column(Integer, default=0)
    extra_type: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # wide|noball|bye|legbye
    total_runs: Mapped[int] = mapped_column(Integer, default=0)  # runs_off_bat + extras

    # Wicket
    is_wicket: Mapped[bool] = mapped_column(Boolean, default=False)
    wicket_type: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)  # bowled|caught|lbw|runout|stumped
    dismissed_batsman: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Players
    batsman: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    bowler: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    non_striker: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Snapshot totals at this delivery
    score_runs: Mapped[int] = mapped_column(Integer, default=0)
    score_wickets: Mapped[int] = mapped_column(Integer, default=0)
    score_overs: Mapped[float] = mapped_column(default=0.0)

    # Commentary
    commentary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_boundary: Mapped[bool] = mapped_column(Boolean, default=False)
    is_six: Mapped[bool] = mapped_column(Boolean, default=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    match = relationship("Match", back_populates="balls")
    innings_obj = relationship("Innings", back_populates="balls")
