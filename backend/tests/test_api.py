import os
os.environ.setdefault("ANTHROPIC_API_KEY", "test-placeholder")

import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from datetime import date, timedelta
from unittest.mock import patch, MagicMock
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

TODAY = date.today()
YESTERDAY = TODAY - timedelta(days=1)


def _make_schedule(*events):
    rows = []
    for e in events:
        rows.append({
            "RoundNumber": e["round"],
            "EventName": e["name"],
            "Country": e.get("country", "Test"),
            "Location": e.get("location", "City"),
            "EventDate": pd.Timestamp(e["event_date"]),
            "Session1Date": pd.Timestamp(e["session1_date"]),
        })
    return pd.DataFrame(rows)


class TestEventsEndpoint:
    def test_returns_list(self):
        schedule = _make_schedule(
            {"round": 1, "name": "Test GP", "event_date": str(YESTERDAY), "session1_date": str(YESTERDAY)},
        )
        with patch("f1_data.fastf1.get_event_schedule", return_value=schedule):
            resp = client.get("/api/events?year=2024")
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    def test_event_shape(self):
        schedule = _make_schedule(
            {"round": 3, "name": "Monaco GP", "country": "Monaco", "location": "Monte Carlo",
             "event_date": str(YESTERDAY), "session1_date": str(YESTERDAY)},
        )
        with patch("f1_data.fastf1.get_event_schedule", return_value=schedule):
            resp = client.get("/api/events?year=2024")
        e = resp.json()[0]
        assert e["round"] == 3
        assert e["name"] == "Monaco GP"
        assert "date" in e

    def test_missing_year_returns_422(self):
        resp = client.get("/api/events")
        assert resp.status_code == 422

    def test_fastf1_error_returns_500(self):
        with patch("f1_data.fastf1.get_event_schedule", side_effect=Exception("network error")):
            resp = client.get("/api/events?year=2024")
        assert resp.status_code == 500


class TestSessionsEndpoint:
    def test_missing_params_returns_422(self):
        resp = client.get("/api/sessions?year=2024")
        assert resp.status_code == 422

    def test_fastf1_error_returns_500(self):
        with patch("f1_data.fastf1.get_event", side_effect=Exception("not found")):
            resp = client.get("/api/sessions?year=2024&event=Monaco")
        assert resp.status_code == 500


class TestDriversEndpoint:
    def test_missing_params_returns_422(self):
        resp = client.get("/api/drivers?year=2024")
        assert resp.status_code == 422

    def test_fastf1_error_returns_500(self):
        with patch("f1_data.fastf1.get_session", side_effect=Exception("not found")):
            resp = client.get("/api/drivers?year=2024&event=Monaco&session=Q")
        assert resp.status_code == 500


class TestTelemetryEndpoint:
    def test_missing_params_returns_422(self):
        resp = client.get("/api/telemetry?year=2024")
        assert resp.status_code == 422

    def test_fastf1_error_returns_500(self):
        with patch("f1_data.fastf1.get_session", side_effect=Exception("session not found")):
            resp = client.get("/api/telemetry?year=2024&event=Monaco&session=Q&driver=LEC&lap=1")
        assert resp.status_code == 500
