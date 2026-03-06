# F1 Telemetry Comparator

Compare speed, throttle, and brake traces between any two F1 laps — across drivers, years, and sessions. Claude-powered chat for lap selection and telemetry analysis.

## Setup

### Backend

```bash
cd backend
pip install -r requirements.txt
export ANTHROPIC_API_KEY=your_key_here
uvicorn main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Usage

- Use the dropdowns to select Year → GP → Session → Driver → Lap for each slot
- Or type naturally in the chat: *"Leclerc's best lap, 2023 Monaco qualifying"*
- Once two laps are loaded, ask analysis questions: *"Where did lap B lose the most time?"*

## Notes

- FastF1 caches session data to `backend/f1_cache/` — first load of any session can take 10–30s
- Data available from 2018 onwards
- ★ in the lap picker = personal best lap
- Delta chart: positive = Lap B is slower at that point, negative = Lap B is faster
