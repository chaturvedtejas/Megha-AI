# Megha AI – voice assistant

Talk to an AI with your voice and hear it answer right away. Built on the Google Gemini Live API.

![Megha](docs/screenshot.png)

## What it does

- Two-way voice talk. You can interrupt while Megha is speaking
- Opens websites when you ask ("open YouTube")
- Changes the colour of the page and shows reactions
- Shows a live caption of what Megha says
- Two servers that do the same job: one in TypeScript, one in Python
- A Python program to talk from the terminal, without a browser

## Run it

You need Node.js 20 or newer and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
npm install
cp .env.example .env   # put your key in GEMINI_API_KEY
npm run dev
```

Open http://127.0.0.1:3000 and press **Start Voice Chat**.

### With the Python server instead

Needs Python 3.10 or newer.

```bash
npm install && npm run build
pip install -r python/requirements.txt
python -m python.main
```

### From the terminal

```bash
python -m python.client_cli
```

Use headphones, or Megha hears itself. On Linux also run `sudo apt install libportaudio2`.

## How it works

```
microphone ─► browser (16 kHz) ─► /api/live WebSocket ─► server ─► Gemini Live
speakers   ◄─ browser (24 kHz) ◄──────────────────────── server ◄─ voice, caption, tool calls
```

- The API key stays on the server. Only the app's own page may open the voice connection, and at most 3 sessions can run at once.
- Tool calls run in the browser. Every value from the model is checked first; only normal web addresses can be opened.

| Folder | Content |
|---|---|
| `src/` | React page, sound in and out |
| `server.ts`, `server/` | TypeScript server |
| `python/` | Python server and terminal program |

## Tests

```bash
npm test && npm run lint
pip install -r python/requirements-dev.txt && pytest && ruff check .
```

The tests use a stand-in for Gemini, so they need no key.

## Limits

- The tests do not call the real Gemini Live API, and preview model names can change. Set `GEMINI_LIVE_MODEL` if yours is different.
- No login. It listens on your own computer only.
- Browsers may block new tabs. Then press the link shown on the page.
