import fastf1
import pandas as pd
import numpy as np
from pathlib import Path
from datetime import datetime

Path("./f1_cache").mkdir(exist_ok=True)
fastf1.Cache.enable_cache("./f1_cache")

SESSION_NAME_MAP = {
    "Practice 1": "FP1",
    "Practice 2": "FP2",
    "Practice 3": "FP3",
    "Qualifying": "Q",
    "Race": "R",
    "Sprint": "S",
    "Sprint Qualifying": "SQ",
    "Sprint Shootout": "SQ",
}


def get_events(year: int) -> list:
    schedule = fastf1.get_event_schedule(year, include_testing=False)
    today = datetime.now().date()
    events = []
    for _, row in schedule.iterrows():
        # Use Session1Date (FP1/first session) so events appear as soon as the weekend starts,
        # not just after race day (EventDate is always Sunday)
        try:
            cutoff = pd.Timestamp(row["Session1Date"]).date()
        except Exception:
            cutoff = pd.Timestamp(row["EventDate"]).date()
        if cutoff <= today:
            events.append(
                {
                    "round": int(row["RoundNumber"]),
                    "name": row["EventName"],
                    "country": row["Country"],
                    "date": str(pd.Timestamp(row["EventDate"]).date()),
                    "location": str(row.get("Location", "")),
                }
            )
    return events


def get_sessions(year: int, event: str) -> list:
    event_obj = fastf1.get_event(year, event)
    sessions = []
    for i in range(1, 6):
        try:
            name = event_obj[f"Session{i}"]
            if name and isinstance(name, str) and name not in ("None", ""):
                sessions.append({"name": name, "key": SESSION_NAME_MAP.get(name, name)})
        except (KeyError, TypeError):
            pass
    return sessions


def get_drivers(year: int, event: str, session: str) -> list:
    sess = fastf1.get_session(year, event, session)
    sess.load(telemetry=False, weather=False, messages=False, laps=True)
    drivers = []
    for _, row in sess.results.iterrows():
        abbr = str(row.get("Abbreviation", ""))
        if not abbr or abbr == "nan":
            continue
        drivers.append(
            {
                "abbreviation": abbr,
                "full_name": str(row.get("FullName", abbr)),
                "team": str(row.get("TeamName", "")),
            }
        )
    return sorted(drivers, key=lambda d: d["abbreviation"])


def get_laps(year: int, event: str, session: str, driver: str) -> list:
    sess = fastf1.get_session(year, event, session)
    sess.load(telemetry=False, weather=False, messages=False, laps=True)
    driver_laps = sess.laps.pick_driver(driver)
    laps = []
    for _, lap in driver_laps.iterrows():
        if pd.isna(lap["LapTime"]):
            continue
        laps.append(
            {
                "lap_number": int(lap["LapNumber"]),
                "lap_time": _fmt_td(lap["LapTime"]),
                "lap_time_seconds": float(lap["LapTime"].total_seconds()),
                "sector1": _fmt_td(lap.get("Sector1Time")),
                "sector2": _fmt_td(lap.get("Sector2Time")),
                "sector3": _fmt_td(lap.get("Sector3Time")),
                "compound": str(lap.get("Compound", "UNKNOWN")),
                "tyre_life": int(lap["TyreLife"]) if pd.notna(lap.get("TyreLife")) else None,
                "is_personal_best": bool(lap.get("IsPersonalBest", False)),
            }
        )
    return sorted(laps, key=lambda l: l["lap_number"])


def get_telemetry(year: int, event: str, session: str, driver: str, lap_number: int) -> dict:
    sess = fastf1.get_session(year, event, session)
    sess.load(telemetry=True, weather=False, messages=False, laps=True)

    driver_laps = sess.laps.pick_driver(driver)
    lap_rows = driver_laps[driver_laps["LapNumber"] == lap_number]
    if lap_rows.empty:
        raise ValueError(f"Lap {lap_number} not found for {driver}")

    lap = lap_rows.iloc[0]
    tel = lap.get_car_data().add_distance()

    # Time from lap start in seconds
    tel = tel.copy()
    tel["LapSeconds"] = (tel["Time"] - tel["Time"].iloc[0]).dt.total_seconds()

    # Downsample to ~600 points
    if len(tel) > 600:
        idx = np.linspace(0, len(tel) - 1, 600, dtype=int)
        tel = tel.iloc[idx].reset_index(drop=True)

    return {
        "distance": tel["Distance"].round(1).tolist(),
        "speed": tel["Speed"].round(1).tolist(),
        "throttle": tel["Throttle"].round(1).tolist(),
        "brake": tel["Brake"].astype(float).round(2).tolist(),
        "gear": tel["nGear"].tolist() if "nGear" in tel.columns else [],
        "time": tel["LapSeconds"].round(3).tolist(),
        "lap_info": {
            "driver": driver,
            "year": year,
            "event": event,
            "session": session,
            "lap_number": lap_number,
            "lap_time": _fmt_td(lap["LapTime"]),
            "lap_time_seconds": float(lap["LapTime"].total_seconds()),
            "compound": str(lap.get("Compound", "UNKNOWN")),
            "tyre_life": int(lap["TyreLife"]) if pd.notna(lap.get("TyreLife")) else None,
            "sector1": _fmt_td(lap.get("Sector1Time")),
            "sector2": _fmt_td(lap.get("Sector2Time")),
            "sector3": _fmt_td(lap.get("Sector3Time")),
        },
    }


def _fmt_td(td) -> str | None:
    if td is None or (hasattr(td, "__class__") and pd.isna(td)):
        return None
    try:
        total = td.total_seconds()
        m = int(total // 60)
        s = total % 60
        return f"{m}:{s:06.3f}"
    except Exception:
        return None
