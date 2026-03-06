import anthropic
import json
import numpy as np

client = anthropic.Anthropic()

NAV_SYSTEM = """You are an assistant for an F1 telemetry comparison app. Parse the user's request and return JSON only — no other text.

For navigation requests (load a specific lap into slot A or B):
{
  "type": "navigation",
  "slot": "A" or "B",
  "year": integer or null,
  "event": "GP name or country" or null,
  "session": "Q" or "R" or "FP1" or "FP2" or "FP3" or "S" or "SQ" or null,
  "driver": "three-letter abbreviation" or null,
  "lap": "best" or integer or null,
  "message": "brief friendly confirmation"
}

For analysis questions about the loaded telemetry:
{ "type": "analysis" }

If you need clarification:
{ "type": "clarification", "message": "your question" }

Session keys: Q=Qualifying, R=Race, FP1/FP2/FP3=Practice, S=Sprint, SQ=Sprint Qualifying
Common drivers: VER, HAM, LEC, SAI, NOR, PIA, ALO, RUS, PER, OCO, GAS, STR, BOT, ZHO, HUL, MAG, TSU, ALB, BEA, ANT, HAD, DOO, BOR
Current year: 2026. "Best lap" means fastest lap."""

ANALYSIS_SYSTEM = """You are an expert F1 data analyst. You receive telemetry data segmented by track distance and answer user questions clearly and concisely.

Focus on speed, throttle, and brake. Be specific: cite distance zones, lap time differences, and percentages from the data. Explain *why* differences matter (braking point, trail braking, throttle application, minimum corner speed). Keep responses under 220 words."""


def chat(message: str, history: list, tel_a: dict | None, tel_b: dict | None) -> dict:
    # Use recent history for navigation context (last 3 exchanges)
    recent = history[-6:]
    nav_messages = [{"role": m["role"], "content": m["content"]} for m in recent]
    nav_messages.append({"role": "user", "content": message})

    resp = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=400,
        system=NAV_SYSTEM,
        messages=nav_messages,
    )

    text = resp.content[0].text.strip()
    # Strip markdown code fences if present
    if "```" in text:
        parts = text.split("```")
        text = parts[1].lstrip("json").strip() if len(parts) > 1 else text

    intent = json.loads(text)

    if intent["type"] == "analysis":
        if not tel_a or not tel_b:
            return {
                "type": "error",
                "message": "Load two laps first before asking for analysis.",
            }
        return _run_analysis(message, tel_a, tel_b, recent)

    return intent


def _run_analysis(message: str, tel_a: dict, tel_b: dict, history: list) -> dict:
    summary = _build_summary(tel_a, tel_b)
    li_a = tel_a["lap_info"]
    li_b = tel_b["lap_info"]
    delta_total = li_b["lap_time_seconds"] - li_a["lap_time_seconds"]

    context = f"""LAP A: {li_a['driver']} — {li_a['year']} {li_a['event']} {li_a['session']}, Lap {li_a['lap_number']}, {li_a['lap_time']}
LAP B: {li_b['driver']} — {li_b['year']} {li_b['event']} {li_b['session']}, Lap {li_b['lap_number']}, {li_b['lap_time']}
Total delta: {delta_total:+.3f}s (positive = B is slower overall)

Telemetry segments (10 zones across the lap):
{json.dumps(summary, indent=2)}

User question: {message}"""

    analysis_messages = [{"role": m["role"], "content": m["content"]} for m in history]
    analysis_messages.append({"role": "user", "content": context})

    resp = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=700,
        system=ANALYSIS_SYSTEM,
        messages=analysis_messages,
    )

    return {"type": "analysis", "message": resp.content[0].text}


def _build_summary(tel_a: dict, tel_b: dict) -> list:
    da = np.array(tel_a["distance"])
    ta = np.array(tel_a["time"])
    sa = np.array(tel_a["speed"])
    tha = np.array(tel_a["throttle"])
    bra = np.array(tel_a["brake"])

    db = np.array(tel_b["distance"])
    tb = np.array(tel_b["time"])
    sb = np.array(tel_b["speed"])
    thb = np.array(tel_b["throttle"])
    brb = np.array(tel_b["brake"])

    max_dist = max(da[-1], db[-1])
    seg = max_dist / 10
    segments = []

    for i in range(10):
        start, end = i * seg, (i + 1) * seg
        ma = (da >= start) & (da < end)
        mb = (db >= start) & (db < end)
        if not ma.any() or not mb.any():
            continue

        t_a0 = float(np.interp(start, da, ta))
        t_b0 = float(np.interp(start, db, tb))
        t_a1 = float(np.interp(end, da, ta))
        t_b1 = float(np.interp(end, db, tb))

        segments.append(
            {
                "zone": f"{int(start)}-{int(end)}m",
                "a_avg_speed": round(float(sa[ma].mean()), 1),
                "b_avg_speed": round(float(sb[mb].mean()), 1),
                "a_max_speed": round(float(sa[ma].max()), 1),
                "b_max_speed": round(float(sb[mb].max()), 1),
                "a_avg_throttle": round(float(tha[ma].mean()), 1),
                "b_avg_throttle": round(float(thb[mb].mean()), 1),
                "a_brake_pct": round(100 * float(bra[ma].mean()), 1),
                "b_brake_pct": round(100 * float(brb[mb].mean()), 1),
                "delta_at_zone_start": round(t_b0 - t_a0, 3),
                "time_gained_in_zone": round((t_b1 - t_b0) - (t_a1 - t_a0), 3),
            }
        )

    return segments
