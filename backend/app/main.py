import json
import logging
import uuid
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import httpx
from sqlalchemy import select, func

from .auth import current_user
from .config import settings
from .db import Draft, LearningAttempt, MentorExchange, RunAttempt, Session, create_tables
from .mentor import mentor_chunks
from .schemas import DraftPayload, Language, LessonSubmission, MentorRequest, RunRequest, RunResult, StartAttempt


@asynccontextmanager
async def lifespan(_app: FastAPI):
    create_tables()
    yield


app = FastAPI(title="Hiphoo API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.origins, allow_methods=["GET", "POST", "PUT"], allow_headers=["Authorization", "Content-Type"])
log = logging.getLogger("hiphoo")


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/v1/capabilities")
def capabilities(user: str = Depends(current_user)):
    return {"runner": bool(settings.runner_secret), "mentor": bool(settings.gemini_api_key), "user": user}


@app.get("/v1/drafts/{language}")
def get_draft(language: Language, user: str = Depends(current_user)):
    with Session() as session:
        draft = session.get(Draft, (user, language.value))
        return {"code": draft.code if draft else None}


@app.put("/v1/drafts/{language}")
def save_draft(language: Language, payload: DraftPayload, user: str = Depends(current_user)):
    with Session.begin() as session:
        draft = session.get(Draft, (user, language.value))
        if draft:
            draft.code = payload.code
        else:
            session.add(Draft(user_id=user, language=language.value, code=payload.code))
    return {"saved": True}


@app.get("/v1/mentor/history")
def mentor_history(user: str = Depends(current_user)):
    with Session() as session:
        rows = session.scalars(select(MentorExchange).where(MentorExchange.user_id == user).order_by(MentorExchange.id.desc()).limit(30)).all()
        return [{"mode": row.mode, "language": row.language, "question": row.question, "response": row.response, "created_at": row.created_at.isoformat()} for row in reversed(rows)]


@app.get("/v1/progress")
def progress(user: str = Depends(current_user)):
    with Session() as session:
        attempts = session.scalar(select(func.count()).select_from(RunAttempt).where(RunAttempt.user_id == user)) or 0
        passing = session.scalar(select(func.count()).select_from(RunAttempt).where(RunAttempt.user_id == user, RunAttempt.passed_sample.is_(True))) or 0
        independent = session.scalar(select(func.count()).select_from(LearningAttempt).where(LearningAttempt.user_id == user, LearningAttempt.completed.is_(True), LearningAttempt.hint_count == 0)) or 0
        return {"run_attempts": attempts, "passing_samples": passing, "independent_solves": independent}


@app.post("/v1/learning/attempts")
def start_attempt(payload: StartAttempt, user: str = Depends(current_user)):
    attempt = LearningAttempt(id=str(uuid.uuid4()), user_id=user, language=payload.language.value, exercise_id="add-up-list")
    with Session.begin() as session:
        session.add(attempt)
    return {"attempt_id": attempt.id}


@app.post("/v1/learning/attempts/{attempt_id}/hints")
def record_hint(attempt_id: str, user: str = Depends(current_user)):
    with Session.begin() as session:
        attempt = session.get(LearningAttempt, attempt_id)
        if not attempt or attempt.user_id != user or attempt.completed:
            raise HTTPException(status_code=404, detail="Active attempt not found")
        attempt.hint_count += 1
        return {"hint_count": attempt.hint_count}


@app.post("/v1/runs", response_model=RunResult)
async def run_code(payload: RunRequest, user: str = Depends(current_user)):
    result = await call_runner(payload.model_dump(), user)
    with Session.begin() as session:
        session.add(RunAttempt(user_id=user, language=payload.language.value, passed_sample=False, exit_code=result.exit_code))
    return result


@app.post("/v1/lessons/add-up-list/submit")
async def submit_lesson(payload: LessonSubmission, user: str = Depends(current_user)):
    if payload.attempt_id:
        with Session() as session:
            attempt = session.get(LearningAttempt, payload.attempt_id)
            if not attempt or attempt.user_id != user or attempt.language != payload.language.value:
                raise HTTPException(status_code=404, detail="Learning attempt not found")
    result = await call_runner({"language": payload.language.value, "code": payload.code, "exercise_id": "add-up-list"}, user)
    passed = result.exit_code == 0 and result.stdout.strip().endswith("PASS 4/4")
    with Session.begin() as session:
        session.add(RunAttempt(user_id=user, language=payload.language.value, passed_sample=passed, exit_code=result.exit_code))
        if payload.attempt_id and passed:
            attempt = session.get(LearningAttempt, payload.attempt_id)
            attempt.completed = True
    return {"passed": passed, "result": result.model_dump()}


async def call_runner(body: dict, user: str) -> RunResult:
    if not settings.runner_secret:
        raise HTTPException(status_code=503, detail="Isolated code runner is not configured")
    try:
        async with httpx.AsyncClient(timeout=18) as client:
            response = await client.post(
                f"{settings.runner_url.rstrip('/')}/execute",
                json=body,
                headers={"X-Hiphoo-Runner-Secret": settings.runner_secret},
            )
        response.raise_for_status()
        return RunResult.model_validate(response.json())
    except (httpx.HTTPError, ValueError) as error:
        log.exception("runner_failed", extra={"user": user})
        raise HTTPException(status_code=502, detail="Code runner is unavailable") from error


@app.post("/v1/mentor/turns")
async def mentor_turn(payload: MentorRequest, user: str = Depends(current_user)):
    if not settings.gemini_api_key:
        raise HTTPException(status_code=503, detail="Hippo AI is not configured")

    async def events():
        response_parts = []
        try:
            async for part in mentor_chunks(payload):
                response_parts.append(part)
                yield f"data: {json.dumps({'type': 'delta', 'text': part})}\n\n"
            with Session.begin() as session:
                session.add(MentorExchange(user_id=user, language=payload.context.language.value, mode=payload.mode, question=payload.message, response="".join(response_parts)))
            yield 'data: {"type":"done"}\n\n'
        except Exception:
            log.exception("mentor_failed", extra={"user": user})
            yield 'data: {"type":"error","message":"Hippo is temporarily unavailable"}\n\n'

    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})
