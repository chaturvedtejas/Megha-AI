"""
Session Memory & State Machine for Megha AI
Tracks session conversations, turn counts, active visual reactions, and connection states.
"""

import time
from typing import List, Dict, Any, Optional
from python.models.schemas import ConnectionStatus, ThemeColor, VisualReactionMood


class ConversationTurn:
    def __init__(self, speaker: str, content: str, timestamp: Optional[float] = None):
        self.speaker = speaker  # "user" or "megha"
        self.content = content
        self.timestamp = timestamp or time.time()

    def to_dict(self) -> Dict[str, Any]:
        return {
            "speaker": self.speaker,
            "content": self.content,
            "timestamp": self.timestamp,
        }


class SessionMemory:
    """Manages conversational context, user preferences, and dynamic states."""

    def __init__(self, session_id: str = "default"):
        self.session_id = session_id
        self.created_at = time.time()
        self.turns: List[ConversationTurn] = []
        self.theme_color: ThemeColor = ThemeColor.NEON_PINK
        self.current_reaction: VisualReactionMood = VisualReactionMood.IDLE
        self.current_status: ConnectionStatus = ConnectionStatus.DISCONNECTED
        self.user_name: Optional[str] = None
        self.tool_history: List[Dict[str, Any]] = []

    def record_turn(self, speaker: str, content: str):
        turn = ConversationTurn(speaker=speaker, content=content)
        self.turns.append(turn)
        # Keep last 50 turns in rolling buffer
        if len(self.turns) > 50:
            self.turns.pop(0)

    def record_tool(self, name: str, args: Dict[str, Any], result: Dict[str, Any]):
        self.tool_history.append(
            {
                "tool": name,
                "args": args,
                "result": result,
                "timestamp": time.time(),
            }
        )

    def set_theme(self, color: ThemeColor):
        self.theme_color = color

    def set_reaction(self, mood: VisualReactionMood):
        self.current_reaction = mood

    def set_status(self, status: ConnectionStatus):
        self.current_status = status

    def get_summary(self) -> Dict[str, Any]:
        return {
            "sessionId": self.session_id,
            "duration": round(time.time() - self.created_at, 2),
            "turnCount": len(self.turns),
            "themeColor": self.theme_color,
            "currentReaction": self.current_reaction,
            "status": self.current_status,
            "recentTurns": [t.to_dict() for t in self.turns[-5:]],
        }
