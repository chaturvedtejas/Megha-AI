"""
Pydantic Data Models & Message Schemas for Megha AI
"""

from enum import Enum
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field


class ConnectionStatus(str, Enum):
    DISCONNECTED = "disconnected"
    CONNECTING = "connecting"
    CONNECTED = "connected"
    LISTENING = "listening"
    THINKING = "thinking"
    SPEAKING = "speaking"
    ERROR = "error"


class ThemeColor(str, Enum):
    NEON_PINK = "neon-pink"
    CYAN = "cyan"
    PURPLE = "purple"
    EMERALD = "emerald"
    AMBER = "amber"
    ROSE = "rose"


class VisualReactionMood(str, Enum):
    WINK = "wink"
    SASS = "sass"
    BLUSH = "blush"
    LAUGH = "laugh"
    FIRE = "fire"
    HEART = "heart"
    SHOCK = "shock"
    IDLE = "idle"


# WebSocket Incoming Client Messages
class ClientMessageType(str, Enum):
    AUDIO = "audio"
    TEXT = "text"
    TOOL_RESPONSE = "toolResponse"


class ClientAudioMessage(BaseModel):
    type: ClientMessageType = ClientMessageType.AUDIO
    audio: str = Field(description="Base64-encoded PCM16 16kHz audio chunk")
    mimeType: str = Field(default="audio/pcm;rate=16000")


class ClientTextMessage(BaseModel):
    type: ClientMessageType = ClientMessageType.TEXT
    text: str = Field(description="Text prompt or interruption message")


class FunctionResponseItem(BaseModel):
    name: Optional[str] = None
    id: Optional[str] = None
    response: Dict[str, Any] = Field(default_factory=dict)


class ClientToolResponseMessage(BaseModel):
    type: ClientMessageType = ClientMessageType.TOOL_RESPONSE
    functionResponses: List[FunctionResponseItem]


# WebSocket Outgoing Server Messages
class ServerAudioMessage(BaseModel):
    type: str = "audio"
    audio: str = Field(description="Base64-encoded PCM16 24kHz audio chunk")
    mimeType: str = "audio/pcm;rate=24000"


class ServerTranscriptionMessage(BaseModel):
    type: str = "transcription"
    text: str


class ServerToolCallMessage(BaseModel):
    type: str = "toolCall"
    toolCall: Dict[str, Any]


class ServerStatusMessage(BaseModel):
    type: str
    message: Optional[str] = None


# Tool Event Logging & UI Notification
class ToolExecutionEvent(BaseModel):
    id: str
    toolName: str
    args: Dict[str, Any]
    timestamp: float
    message: str
    status: str = "completed"
