from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Any, Optional
import f1_data
import chat as chat_module

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/events")
def events(year: int):
    try:
        return f1_data.get_events(year)
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get("/api/sessions")
def sessions(year: int, event: str):
    try:
        return f1_data.get_sessions(year, event)
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get("/api/drivers")
def drivers(year: int, event: str, session: str):
    try:
        return f1_data.get_drivers(year, event, session)
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get("/api/laps")
def laps(year: int, event: str, session: str, driver: str):
    try:
        return f1_data.get_laps(year, event, session, driver)
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get("/api/telemetry")
def telemetry(year: int, event: str, session: str, driver: str, lap: int):
    try:
        return f1_data.get_telemetry(year, event, session, driver, lap)
    except Exception as e:
        raise HTTPException(500, str(e))


class ChatRequest(BaseModel):
    message: str
    history: list = []
    telemetry_a: Optional[Any] = None
    telemetry_b: Optional[Any] = None


@app.post("/api/chat")
def chat_endpoint(req: ChatRequest):
    try:
        return chat_module.chat(req.message, req.history, req.telemetry_a, req.telemetry_b)
    except Exception as e:
        raise HTTPException(500, str(e))
