"""
Tool Declarations for Gemini Live API Function Calling
Configured for Google GenAI SDK formats.
"""

from typing import List, Dict, Any

MEGHA_TOOL_DECLARATIONS: List[Dict[str, Any]] = [
    {
        "function_declarations": [
            {
                "name": "openWebsite",
                "description": "Opens a requested website, web application, or search query in a new browser tab or window.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "url": {
                            "type": "STRING",
                            "description": "The destination URL to open (e.g., https://youtube.com, https://google.com, https://open.spotify.com, https://wikipedia.org, https://github.com, https://x.com, https://news.google.com)",
                        },
                        "name": {
                            "type": "STRING",
                            "description": "Human readable name of the website or platform (e.g. YouTube, Spotify, Google, Wikipedia)",
                        },
                    },
                    "required": ["url"],
                },
            },
            {
                "name": "changeThemeColor",
                "description": "Changes the visual aura glow color and aesthetic theme of Megha UI.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "color": {
                            "type": "STRING",
                            "description": "The color theme: neon-pink, cyan, purple, emerald, amber, or rose",
                        },
                    },
                    "required": ["color"],
                },
            },
            {
                "name": "showVisualReaction",
                "description": "Triggers a special visual animation reaction badge on Megha's screen to express emotions.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "mood": {
                            "type": "STRING",
                            "description": "Mood reaction: wink, sass, blush, laugh, fire, heart, or shock",
                        },
                    },
                    "required": ["mood"],
                },
            },
            {
                "name": "getAssistantStatus",
                "description": "Returns Megha assistant system metrics, runtime status, and active persona status.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {},
                },
            },
        ]
    }
]


def get_tool_declarations() -> List[Dict[str, Any]]:
    """Returns the tool declarations list."""
    return MEGHA_TOOL_DECLARATIONS
