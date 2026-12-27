from typing import Literal, Optional

from pydantic import BaseModel, field_validator

BUCKETS = ("0-5", "6-10", "11+")


class PredictionRequest(BaseModel):
    innings: int
    over: int
    bucket: Literal["0-5", "6-10", "11+"]


class PredictionOut(BaseModel):
    id: int
    user_id: int
    match_id: str
    innings: int
    over: int
    bucket: str
    actual_runs: Optional[int]
    points: int
    is_locked: bool
    is_scored: bool

    model_config = {"from_attributes": True}


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    user_name: str
    total_points: int
    correct_predictions: int
    total_predictions: int
    streak: int
    max_streak: int


class LeaderboardResponse(BaseModel):
    entries: list[LeaderboardEntry]
