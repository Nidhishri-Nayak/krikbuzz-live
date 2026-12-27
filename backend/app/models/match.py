from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Team(Base):
    __tablename__ = "teams"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    short_name: Mapped[str] = mapped_column(String(10), nullable=False)
    logo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    color: Mapped[str] = mapped_column(String(20), default="#00ff88")

    players = relationship("Player", back_populates="team", lazy="select")


class Player(Base):
    __tablename__ = "players"

    id: Mapped[int] = mapped_column(primary_key=True)
    team_id: Mapped[int] = mapped_column(ForeignKey("teams.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    role: Mapped[str] = mapped_column(String(30), default="batsman")  # batsman|bowler|allrounder|keeper
    batting_order: Mapped[int] = mapped_column(Integer, default=0)

    team = relationship("Team", back_populates="players")


class Match(Base):
    __tablename__ = "matches"

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    team1_id: Mapped[Optional[int]] = mapped_column(ForeignKey("teams.id"), nullable=True)
    team2_id: Mapped[Optional[int]] = mapped_column(ForeignKey("teams.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="upcoming")  # upcoming|live|completed
    match_type: Mapped[str] = mapped_column(String(20), default="T20")
    venue: Mapped[str] = mapped_column(String(200), default="Krikbuzz Stadium")
    overs_per_innings: Mapped[int] = mapped_column(Integer, default=20)
    current_innings: Mapped[int] = mapped_column(Integer, default=1)
    toss_winner: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    toss_decision: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    result: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    team1 = relationship("Team", foreign_keys=[team1_id])
    team2 = relationship("Team", foreign_keys=[team2_id])
    innings_list = relationship("Innings", back_populates="match", lazy="select", order_by="Innings.innings_number")
    balls = relationship("Ball", back_populates="match", lazy="select")
    chat_messages = relationship("ChatMessage", back_populates="match", lazy="select")
    events = relationship("MatchEvent", back_populates="match", lazy="select")


class Innings(Base):
    __tablename__ = "innings"

    id: Mapped[int] = mapped_column(primary_key=True)
    match_id: Mapped[str] = mapped_column(ForeignKey("matches.id"), nullable=False, index=True)
    innings_number: Mapped[int] = mapped_column(Integer, nullable=False)
    batting_team_id: Mapped[Optional[int]] = mapped_column(ForeignKey("teams.id"), nullable=True)
    bowling_team_id: Mapped[Optional[int]] = mapped_column(ForeignKey("teams.id"), nullable=True)
    total_runs: Mapped[int] = mapped_column(Integer, default=0)
    total_wickets: Mapped[int] = mapped_column(Integer, default=0)
    total_overs: Mapped[float] = mapped_column(default=0.0)
    legal_balls: Mapped[int] = mapped_column(Integer, default=0)
    extras: Mapped[int] = mapped_column(Integer, default=0)
    target: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    is_complete: Mapped[bool] = mapped_column(default=False)

    match = relationship("Match", back_populates="innings_list")
    batting_team = relationship("Team", foreign_keys=[batting_team_id])
    bowling_team = relationship("Team", foreign_keys=[bowling_team_id])
    balls = relationship("Ball", back_populates="innings_obj", lazy="select")
