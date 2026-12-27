from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class TeamOut(BaseModel):
    id: int
    name: str
    short_name: str
    logo_url: Optional[str] = None
    color: str

    model_config = {"from_attributes": True}


class InningsOut(BaseModel):
    id: int
    innings_number: int
    batting_team_id: Optional[int]
    bowling_team_id: Optional[int]
    total_runs: int
    total_wickets: int
    total_overs: float
    legal_balls: int
    extras: int
    target: Optional[int]
    is_complete: bool

    model_config = {"from_attributes": True}


class MatchOut(BaseModel):
    id: str
    title: str
    team1_id: Optional[int]
    team2_id: Optional[int]
    status: str
    match_type: str
    venue: str
    overs_per_innings: int
    current_innings: int
    toss_winner: Optional[str]
    toss_decision: Optional[str]
    result: Optional[str]
    created_at: datetime
    team1: Optional[TeamOut] = None
    team2: Optional[TeamOut] = None
    innings_list: List[InningsOut] = []

    model_config = {"from_attributes": True}


class BallOut(BaseModel):
    id: int
    match_id: str
    seq: int
    innings: int
    over: int
    ball_in_over: int
    is_legal: bool
    runs_off_bat: int
    extras: int
    extra_type: Optional[str]
    total_runs: int
    is_wicket: bool
    wicket_type: Optional[str]
    dismissed_batsman: Optional[str]
    batsman: Optional[str]
    bowler: Optional[str]
    non_striker: Optional[str]
    score_runs: int
    score_wickets: int
    score_overs: float
    commentary: Optional[str]
    is_boundary: bool
    is_six: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class BallsResponse(BaseModel):
    balls: List[BallOut]
