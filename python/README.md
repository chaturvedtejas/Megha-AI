# Megha AI Assistant - Complete Python Implementation 🐍✨

This directory contains the complete Python implementation of the **Megha AI Assistant**, preserving the exact personality, real-time Gemini Live audio-to-audio streaming, tool calling (`openWebsite`, `changeThemeColor`, `showVisualReaction`), and voice config (`Aoede`).

---

## 📁 Architecture Overview

1. **`server.py`**:
   - **FastAPI + WebSockets Backend**: Drop-in Python backend replacing Express/Node.js.
   - Connects to Google GenAI Live API (`gemini-3.1-flash-live-preview`) using `google.genai` async client (`client.aio.live.connect`).
   - Handles PCM16 16kHz microphone streams from frontend clients and returns PCM16 24kHz audio in real time.
   - Relays tool calls and responses seamlessly.

2. **`megha_voice_client.py`**:
   - **Standalone Desktop Voice Client**: Pure Python voice-to-voice assistant.
   - Captures local microphone using `sounddevice` (16kHz PCM mono) and plays back Megha's voice through local speakers (24kHz PCM).
   - Executes browser automation locally (`webbrowser.open`).

3. **`requirements.txt`**:
   - Required dependencies (`google-genai`, `fastapi`, `uvicorn`, `websockets`, `sounddevice`, `numpy`, `python-dotenv`).

---

## 🚀 Quickstart

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Set Your Gemini API Key
```bash
export GEMINI_API_KEY="your_gemini_api_key_here"
```

### 3. Option A: Run the Full-Stack FastAPI Server
```bash
python server.py
# or with uvicorn:
uvicorn server:app --host 0.0.0.0 --port 3000
```
This runs the Python backend serving the web application and WebSocket endpoint at `ws://localhost:3000/api/live`.

### 4. Option B: Run Standalone Python Voice Client
```bash
python megha_voice_client.py
```
Talk directly into your microphone and hear Megha reply in real time!
