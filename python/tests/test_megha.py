import base64
from contextlib import asynccontextmanager

import numpy as np
import pytest
from fastapi.testclient import TestClient
from google.genai import types
from starlette.websockets import WebSocketDisconnect

from python.api import websocket as bridge
from python.audio.processing import AudioProcessor
from python.client_cli import Speaker
from python.config.settings import settings
from python.gemini import live_client
from python.main import app
from python.tools.executor import ToolExecutor

ORIGIN = {"origin": "http://testserver"}


def says(text: str) -> types.LiveServerMessage:
    return types.LiveServerMessage(
        server_content=types.LiveServerContent(
            model_turn=types.Content(parts=[types.Part(inline_data=types.Blob(data=b"\1\2", mime_type="audio/pcm"))]),
            output_transcription=types.Transcription(text=text),
            turn_complete=True,
        )
    )


class FakeSession:
    """Like the real session, receive() ends after every answer."""

    def __init__(self):
        call = types.FunctionCall(id="1", name="openWebsite", args={"url": "youtube.com"})
        tool_call = types.LiveServerToolCall(function_calls=[call])
        self.answers = [[says("one")], [says("two")], [types.LiveServerMessage(tool_call=tool_call)]]
        self.sent = []

    async def receive(self):
        for message in self.answers.pop(0) if self.answers else []:
            yield message

    async def send_realtime_input(self, **data):
        self.sent.append(data)


@pytest.fixture
def client(monkeypatch):
    @asynccontextmanager
    async def open_session():
        yield FakeSession()

    monkeypatch.setattr(settings, "gemini_api_key", "test")
    monkeypatch.setattr(live_client, "open_session", open_session)
    return TestClient(app)


def test_the_gemini_settings_are_valid():
    config = live_client.live_config()
    assert config.response_modalities == [types.Modality.AUDIO]
    assert config.speech_config.voice_config.prebuilt_voice_config.voice_name == "Aoede"


def test_the_talk_goes_on_after_the_first_answer(client):
    with client.websocket_connect("/api/live", headers=ORIGIN) as ws:
        messages = [ws.receive_json() for _ in range(8)]
    assert messages[0] == {"type": "connected"}
    assert [m["text"] for m in messages if m["type"] == "transcription"] == ["one", "two"]
    assert base64.b64decode(messages[1]["audio"]) == b"\1\2"
    assert messages[-1]["toolCall"]["functionCalls"][0]["args"] == {"url": "youtube.com"}
    assert not bridge.open_sessions


def test_other_websites_cannot_use_the_key(client):
    for headers in ({"origin": "https://evil.example"}, {}):
        with pytest.raises(WebSocketDisconnect), client.websocket_connect("/api/live", headers=headers):
            pass


def test_a_missing_key_gives_a_clear_message(client, monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "")
    with client.websocket_connect("/api/live", headers=ORIGIN) as ws:
        assert "GEMINI_API_KEY" in ws.receive_json()["message"]


def test_files_outside_the_web_folder_are_not_served(client):
    for path in ("/..%2fpackage.json", "/%2e%2e/package.json", "/..%2f..%2f..%2fetc%2fpasswd"):
        assert "megha-ai" not in client.get(path).text and "root:" not in client.get(path).text


@pytest.mark.parametrize("url", ["javascript:alert(1)", "file:///etc/passwd", "ftp://a.com", ""])
def test_only_web_pages_are_opened(url, monkeypatch):
    monkeypatch.setattr("webbrowser.open", lambda _: pytest.fail("must not open"))
    assert ToolExecutor.execute_tool("openWebsite", {"url": url}, is_desktop_mode=True)[0]["status"] == "error"


def test_a_normal_page_is_opened(monkeypatch):
    opened = []
    monkeypatch.setattr("webbrowser.open", opened.append)
    ToolExecutor.execute_tool("openWebsite", {"url": "youtube.com", "name": "YouTube"}, is_desktop_mode=True)
    assert opened == ["https://youtube.com"]


def test_sound_conversion():
    sound = np.array([0, 0.5, -0.5, 2.0], dtype=np.float32)
    back = AudioProcessor.pcm16_to_float32(AudioProcessor.float32_to_pcm16(sound))
    assert np.allclose(back, [0, 0.5, -0.5, 1.0], atol=1e-3)


def test_the_speaker_plays_in_order_and_stops_at_once():
    speaker, out = Speaker(), bytearray(4)
    speaker.waiting.put(b"abcdef")
    speaker.callback(out, 2, None, None)
    assert out == b"abcd"
    speaker.callback(out, 2, None, None)
    assert out == b"ef\0\0"
    speaker.waiting.put(b"more")
    speaker.stop()
    speaker.callback(out, 2, None, None)
    assert out == b"\0\0\0\0"
