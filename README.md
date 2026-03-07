# F1 Telemetry Comparator

Compare speed, throttle, brake, gear, and lap delta traces between any two Formula 1 laps — across drivers, years, and sessions. Includes an AI chat assistant powered by Claude for natural-language lap selection and telemetry analysis.

![F1 Telemetry Comparator — speed, throttle, brake, and delta traces with AI chat](docs/screenshot.png)

## Features

- Side-by-side telemetry comparison for any two laps from 2018 to the current season
- Traces: Speed, Throttle, Brake, Gear (step chart), and Δ Time delta
- Configurable trace visibility, per-slot colors, and chart themes
- AI chat: select laps by natural language — *"Leclerc's best lap, 2023 Monaco qualifying"*
- AI analysis: ask questions about what you're seeing — *"Where did lap B lose the most time?"*
- FastF1 local cache — sessions load fast after the first fetch

## Prerequisites

- Python 3.10+
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/) (for the chat assistant; telemetry charts work without it)

## Setup

### 1. Clone

```bash
git clone https://github.com/foobarinigo/f1-telemetry.git
cd f1-telemetry
```

### 2. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Configure API key

```bash
cp .env.example backend/.env
# Edit backend/.env and add your Anthropic API key
```

### 4. Frontend

```bash
cd frontend
npm install
```

### 5. Run

From the project root:

```bash
./start.sh
```

Or manually in two terminals:

```bash
# Terminal 1 — backend
cd backend && source .venv/bin/activate && uvicorn main:app --reload

# Terminal 2 — frontend
cd frontend && npm run dev
```

Open **http://localhost:5173**

## Usage

- Select **Year → Grand Prix → Session → Driver → Lap** in each slot using the dropdowns
- Or use the chat: *"Show me Verstappen's fastest lap from 2024 Monza qualifying"*
- Once two laps are loaded, ask analysis questions: *"Where is lap B losing the most time?"*
- Click the ⚙ button to adjust visible traces, slot colors, and chart theme

## Configuration

Copy `.env.example` to `backend/.env`:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

The app loads this automatically on startup. Without a key, the chat panel will error but the telemetry charts work fine.

## Data

Telemetry is sourced via [FastF1](https://github.com/theOehrly/Fast-F1).

- Data available from the **2018 season** onwards
- Session data is cached locally in `backend/f1_cache/` — first load of any session takes 10–30s, subsequent loads are near-instant
- ★ in the lap picker = personal best lap

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Backend  | FastAPI, FastF1, Anthropic Python SDK |
| Frontend | React, Plotly.js, Tailwind CSS, Vite |
| AI       | Claude (claude-sonnet-4-6)           |

## License

MIT — see [LICENSE](LICENSE)
