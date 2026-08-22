# Megha AI Assistant — Complete Python Architecture 🐍✨

Production-ready, modular Python implementation of **Megha AI** using **FastAPI**, **WebSockets**, **asyncio**, and the official **Google GenAI Python SDK (`google-genai`)** with the Gemini 3.1 Flash Live API (`gemini-3.1-flash-live-preview`).

---

## 🌟 Features Preserved 1:1

* **Real-time Voice-to-Voice Streaming**: Full-duplex bidirectional audio streaming (16kHz PCM mono input $\rightarrow$ 24kHz PCM mono output).
* **Megha Persona**: 22-year-old confident, witty, flirty, charming, and sassy AI voice assistant.
* **Natural Interruptions & VAD**: Users can interrupt Megha naturally while she is speaking.
* **Browser Tool Execution**: Executes voice commands to open YouTube, Spotify, Google, Wikipedia, GitHub, and custom queries.
* **Dynamic Theme & Reactions**: Changes UI aura colors (`neon-pink`, `cyan`, `purple`, `emerald`, `amber`, `rose`) and visual reaction badges (`wink`, `sass`, `blush`, `laugh`, `fire`, `heart`, `shock`).
* **Dual Execution Modes**:
  1. **Web Server Mode** (`main.py`): Serves both the web UI and `/api/live` WebSocket endpoint for browser clients.
  2. **Desktop Voice Client Mode** (`client_cli.py`): Standalone Python CLI app that talks to you directly through your machine's microphone and speakers using `sounddevice`.

---

## 📂 Project Structure

```
python/
├── api/
│   ├── __init__.py
│   ├── routes.py          # HTTP endpoints (/api/health, /api/info)
│   └── websocket.py       # Full-duplex WebSocket live audio streaming handler
├── audio/
│   ├── __init__.py
│   ├── device.py          # Hardware mic/speaker controller (sounddevice)
│   └── processing.py      # PCM16 conversions, RMS volume, VAD
├── config/
│   ├── __init__.py
│   └── settings.py        # Pydantic BaseSettings environment manager
├── gemini/
│   ├── __init__.py
│   └── live_client.py     # Google GenAI Live API session manager
├── models/
│   ├── __init__.py
│   └── schemas.py         # Pydantic models for messages, tools, and events
├── prompts/
│   ├── __init__.py
│   └── persona.py         # Megha's sassy, witty system prompt & instructions
├── session/
│   ├── __init__.py
│   └── memory.py          # Turn recorder, tool logger, and state machine
├── tools/
│   ├── __init__.py
│   ├── declarations.py    # Gemini tool declarations (openWebsite, etc.)
│   └── executor.py        # Tool execution & browser launching engine
├── client_cli.py          # Standalone desktop microphone/speaker voice client
├── main.py                # FastAPI ASGI server & static file host
├── requirements.txt       # Python dependencies
├── .env.example           # Example environment variables
└── README.md              # Documentation & guide
```

---

## 🚀 Installation & Setup

### 1. Prerequisites
- Python 3.10, 3.11, or 3.12
- Google Gemini API Key with access to `gemini-3.1-flash-live-preview`

### 2. Install Dependencies
```bash
cd python
pip install -r requirements.txt
```

*(Note for Linux users running `sounddevice`: ensure PortAudio is installed via `sudo apt-get install libportaudio2` if running locally).*

### 3. Configure Environment
Create a `.env` file from `.env.example`:
```bash
cp .env.example .env
```
Edit `.env` and set:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
PORT=3000
```

---

## 💻 Running the Application

### Option A: Run Full-Stack FastAPI Web & WebSocket Server
```bash
python -m python.main
# or using uvicorn:
uvicorn python.main:app --host 0.0.0.0 --port 3000
```
Open **http://localhost:3000** in your browser.

### Option B: Run Standalone Desktop Voice Client
```bash
python -m python.client_cli
```
Talk directly into your microphone and hear Megha respond through your speakers!

---

## 🛠️ Tool Declarations Implemented

- `openWebsite(url, name)`: Launches requested websites in browser tabs.
- `changeThemeColor(color)`: Adjusts visual aura glow.
- `showVisualReaction(mood)`: Triggers emotional reaction animations on screen.
- `getAssistantStatus()`: Queries runtime metrics.
