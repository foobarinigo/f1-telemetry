import os
os.environ.setdefault("ANTHROPIC_API_KEY", "test-placeholder")

import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from datetime import date, timedelta
from unittest.mock import patch
import pandas as pd
import pytest

from f1_data import _fmt_td, get_events

TODAY = date.today()
YESTERDAY = TODAY - timedelta(days=1)
TOMORROW = TODAY + timedelta(days=1)
NEXT_WEEK = TODAY + timedelta(days=7)


def _make_schedule(*events):
    rows = []
    for e in events:
        rows.append({
            "RoundNumber": e["round"],
            "EventName": e["name"],
            "Country": e.get("country", "Testland"),
            "Location": e.get("location", "TestCity"),
            "EventDate": pd.Timestamp(e["event_date"]),
            "Session1Date": pd.Timestamp(e["session1_date"]),
        })
    return pd.DataFrame(rows)


class TestFmtTd:
    def test_basic(self):
        assert _fmt_td(timedelta(minutes=1, seconds=23.456)) == "1:23.456"

    def test_sub_minute(self):
        result = _fmt_td(timedelta(seconds=58.1))
        assert result.startswith("0:")

    def test_none_returns_none(self):
        assert _fmt_td(None) is None

    def test_nat_returns_none(self):
        assert _fmt_td(pd.NaT) is None

    def test_zero(self):
        assert _fmt_td(timedelta(0)) == "0:00.000"


class TestGetEvents:
    def test_past_session1_date_included(self):
        schedule = _make_schedule(
            {"round": 1, "name": "Past GP", "event_date": str(TOMORROW), "session1_date": str(YESTERDAY)},
        )
        with patch("f1_data.fastf1.get_event_schedule", return_value=schedule):
            events = get_events(2026)
        assert len(events) == 1
        assert events[0]["name"] == "Past GP"

    def test_future_session1_date_excluded(self):
        schedule = _make_schedule(
            {"round": 1, "name": "Future GP", "event_date": str(NEXT_WEEK), "session1_date": str(TOMORROW)},
        )
        with patch("f1_data.fastf1.get_event_schedule", return_value=schedule):
            events = get_events(2026)
        assert len(events) == 0

    def test_session1date_used_not_event_date(self):
        """Key regression: event whose weekend has started but race day is tomorrow must appear."""
        schedule = _make_schedule(
            {"round": 1, "name": "Weekend Started", "event_date": str(TOMORROW), "session1_date": str(YESTERDAY)},
            {"round": 2, "name": "Not Yet",          "event_date": str(NEXT_WEEK), "session1_date": str(NEXT_WEEK)},
        )
        with patch("f1_data.fastf1.get_event_schedule", return_value=schedule):
            events = get_events(2026)
        assert len(events) == 1
        assert events[0]["name"] == "Weekend Started"

    def test_today_included(self):
        schedule = _make_schedule(
            {"round": 1, "name": "Today GP", "event_date": str(TODAY), "session1_date": str(TODAY)},
        )
        with patch("f1_data.fastf1.get_event_schedule", return_value=schedule):
            events = get_events(2026)
        assert len(events) == 1

    def test_returns_correct_fields(self):
        schedule = _make_schedule(
            {"round": 5, "name": "Monaco GP", "country": "Monaco", "location": "Monte Carlo",
             "event_date": str(YESTERDAY), "session1_date": str(YESTERDAY - timedelta(days=2))},
        )
        with patch("f1_data.fastf1.get_event_schedule", return_value=schedule):
            events = get_events(2024)
        e = events[0]
        assert e["round"] == 5
        assert e["name"] == "Monaco GP"
        assert e["country"] == "Monaco"
        assert e["location"] == "Monte Carlo"
        assert "date" in e

    def test_empty_schedule(self):
        schedule = _make_schedule()
        with patch("f1_data.fastf1.get_event_schedule", return_value=schedule):
            events = get_events(2026)
        assert events == []
