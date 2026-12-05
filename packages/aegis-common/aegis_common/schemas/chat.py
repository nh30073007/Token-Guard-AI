from typing import List, Optional, Union, Dict, Any
from pydantic import BaseModel, Field

class ChatMessage(BaseModel):
    role: str = Field(..., description="Role of the message author (system, user, assistant)")
    content: str = Field(..., description="The contents of the message")
    name: Optional[str] = Field(None, description="Optional name for the participant")

class ChatCompletionRequest(BaseModel):
    model: str = Field("auto", description="ID of the model to use. Default is 'auto' for smart routing.")
    messages: List[ChatMessage] = Field(..., description="A list of messages comprising the conversation so far.")
    temperature: Optional[float] = Field(1.0, ge=0.0, le=2.0)
    top_p: Optional[float] = Field(1.0, ge=0.0, le=1.0)
    stream: Optional[bool] = Field(False, description="If set, partial message deltas will be sent.")
    max_tokens: Optional[int] = Field(None, description="The maximum number of tokens to generate.")
    user: Optional[str] = Field(None, description="A unique identifier representing your end-user for tracking.")

class ChatCompletionChoice(BaseModel):
    index: int
    message: ChatMessage
    finish_reason: str

class Usage(BaseModel):
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int

class ChatCompletionResponse(BaseModel):
    id: str
    object: str = "chat.completion"
    created: int
    model: str
    choices: List[ChatCompletionChoice]
    usage: Usage