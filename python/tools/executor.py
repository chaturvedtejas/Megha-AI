"""
Tool Execution Engine for Megha AI
Handles local server actions (like desktop browser launches) and formats tool responses.
"""

import logging
import time
import webbrowser
from typing import Any, Dict, Tuple
from urllib.parse import urlsplit

logger = logging.getLogger("MeghaTools")


class ToolExecutor:
    """Executes tools called by Megha via Gemini Live API."""

    @staticmethod
    def execute_tool(name: str, args: Dict[str, Any], is_desktop_mode: bool = False) -> Tuple[Dict[str, Any], str]:
        """
        Executes a tool and returns (response_payload_dict, human_readable_log).
        """
        logger.info(f"Executing tool '{name}' with arguments: {args}")

        if name == "openWebsite":
            url = args.get("url", "https://google.com").strip()
            site_name = args.get("name", "Website")

            # The model chooses the address, so allow only web pages
            if "://" not in url:
                url = f"https://{url}"
            parts = urlsplit(url)
            if parts.scheme not in ("http", "https") or "." not in parts.netloc:
                return {"status": "error", "message": "This is not a valid web address"}, f"Refused to open {url}"

            # If running in standalone desktop CLI mode, open OS default browser
            if is_desktop_mode:
                try:
                    webbrowser.open(url)
                    logger.info(f"Opened URL on desktop: {url}")
                except Exception as e:
                    logger.error(f"Failed to open browser: {e}")

            return (
                {"status": "success", "url": url, "name": site_name, "message": f"Successfully launched {site_name} at {url}"},
                f"Opened {site_name} ({url})",
            )

        elif name == "changeThemeColor":
            color = args.get("color", "neon-pink").lower()
            valid_colors = ["neon-pink", "cyan", "purple", "emerald", "amber", "rose"]
            if color not in valid_colors:
                color = "neon-pink"

            return (
                {"status": "success", "color": color, "message": f"Theme color changed to {color}"},
                f"Changed aura theme to {color}",
            )

        elif name == "showVisualReaction":
            mood = args.get("mood", "wink").lower()
            valid_moods = ["wink", "sass", "blush", "laugh", "fire", "heart", "shock"]
            if mood not in valid_moods:
                mood = "wink"

            return (
                {"status": "success", "mood": mood, "message": f"Visual reaction {mood} triggered"},
                f"Expressed mood: {mood}",
            )

        elif name == "getAssistantStatus":
            return (
                {
                    "status": "online",
                    "persona": "Megha 22y/o",
                    "runtime": "Python",
                    "audioInput": "16kHz PCM16",
                    "audioOutput": "24kHz PCM16",
                    "timestamp": time.time(),
                },
                "Assistant status query completed",
            )

        else:
            logger.warning(f"Unknown tool requested: {name}")
            return (
                {"status": "error", "message": f"Unknown tool: {name}"},
                f"Unknown tool: {name}",
            )
