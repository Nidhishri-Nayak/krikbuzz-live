from datetime import datetime

from pydantic import BaseModel, field_validator


class ChatRequest(BaseModel):
    text: str

    @field_validator("text")
    @classmethod
    def text_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Message cannot be empty")
        if len(v) > 500:
            raise ValueError("Message too long (max 500 chars)")
        return v


class ChatMessageOut(BaseModel):
    id: int
    match_id: str
    user_id: int
    user_name: str
    text: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AskRequest(BaseModel):
    question: str

    @field_validator("question")
    @classmethod
    def q_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Question cannot be empty")
        return v


class AskResponse(BaseModel):
    answer: str
