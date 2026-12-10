"""Dedicated Linux service for untrusted learner code. Never colocate with the API."""
import asyncio
import hmac
import os
from pathlib import Path
import shutil
import tempfile
import uuid

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from .lesson_harnesses import HARNESS


app = FastAPI(title="Hiphoo isolated runner")
SECRET = os.getenv("HIPHOO_RUNNER_SECRET", "")
RUNTIME = os.getenv("HIPHOO_DOCKER_RUNTIME", "runsc")
MAX_OUTPUT = 20_000


class OutputLimitExceeded(Exception):
    pass
LANGUAGES = {
    "python": ("python:3.12-alpine", "main.py", ["python", "-I", "-B", "/workspace/main.py"]),
    "javascript": ("node:22-alpine", "main.js", ["node", "/workspace/main.js"]),
    "java": ("eclipse-temurin:21-jdk", "Main.java", ["sh", "-lc", "javac -d /tmp /workspace/Main.java && java -cp /tmp Main"]),
    "c": ("gcc:14", "main.c", ["sh", "-lc", "gcc /workspace/main.c -O0 -o /tmp/main && /tmp/main"]),
    "cpp": ("gcc:14", "main.cpp", ["sh", "-lc", "g++ /workspace/main.cpp -O0 -o /tmp/main && /tmp/main"]),
}


class RunRequest(BaseModel):
    language: str
    code: str = Field(min_length=1, max_length=100_000)
    stdin: str = Field(default="", max_length=10_000)
    exercise_id: str | None = None


def docker_command(language: str, folder: Path, name: str, exercise_id: str | None = None) -> list[str]:
    if language not in LANGUAGES:
        raise ValueError("Unsupported language")
    image, _, command = LANGUAGES[language]
    if exercise_id == "add-up-list":
        command = HARNESS[language][3]
    return [
        "docker", "run", "--rm", "--pull=never", "--name", name,
        f"--runtime={RUNTIME}", "--network=none", "--read-only",
        "--cap-drop=ALL", "--security-opt=no-new-privileges",
        "--pids-limit=64", "--memory=256m", "--cpus=1",
        "--user=65534:65534", "--tmpfs=/tmp:rw,nosuid,size=96m",
        "--mount", f"type=bind,src={folder.resolve()},dst=/workspace,readonly",
        "-i", image, *command,
    ]


async def execute(payload: RunRequest) -> dict:
    name = f"hiphoo-{uuid.uuid4().hex}"
    image, filename, _ = LANGUAGES[payload.language]
    if payload.exercise_id == "add-up-list":
        filename, harness_file, harness, _ = HARNESS[payload.language]
    with tempfile.TemporaryDirectory(prefix="hiphoo-run-") as temp:
        folder = Path(temp)
        source = folder / filename
        source.write_text(payload.code, encoding="utf-8")
        if payload.exercise_id == "add-up-list":
            (folder / harness_file).write_text(harness, encoding="utf-8")
        folder.chmod(0o755)
        source.chmod(0o644)
        if payload.exercise_id == "add-up-list":
            (folder / harness_file).chmod(0o644)
        proc = await asyncio.create_subprocess_exec(
            *docker_command(payload.language, folder, name, payload.exercise_id),
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        async def read_limited(stream):
            chunks = []
            size = 0
            while part := await stream.read(4096):
                size += len(part)
                if size > MAX_OUTPUT:
                    raise OutputLimitExceeded
                chunks.append(part)
            return b"".join(chunks)

        try:
            proc.stdin.write(payload.stdin.encode())
            await proc.stdin.drain()
            proc.stdin.close()
            stdout, stderr = await asyncio.wait_for(
                asyncio.gather(read_limited(proc.stdout), read_limited(proc.stderr)),
                timeout=10,
            )
            await proc.wait()
            if proc.returncode == 125:
                raise RuntimeError("Container runtime or image is unavailable")
            return {"exit_code": proc.returncode, "stdout": stdout.decode(errors="replace"), "stderr": stderr.decode(errors="replace"), "timed_out": False}
        except (asyncio.TimeoutError, OutputLimitExceeded, asyncio.CancelledError) as error:
            if proc.returncode is None:
                proc.kill()
            await proc.wait()
            cleanup = await asyncio.create_subprocess_exec("docker", "kill", name, stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.DEVNULL)
            await cleanup.wait()
            if isinstance(error, asyncio.CancelledError):
                raise
            timeout = isinstance(error, asyncio.TimeoutError)
            return {"exit_code": None, "stdout": "", "stderr": "Time limit exceeded" if timeout else "Output limit exceeded", "timed_out": timeout}


@app.get("/health")
def health():
    return {"ok": bool(SECRET and shutil.which("docker"))}


@app.post("/execute")
async def run_code(payload: RunRequest, x_hiphoo_runner_secret: str = Header(default="")):
    if not SECRET or not hmac.compare_digest(x_hiphoo_runner_secret, SECRET):
        raise HTTPException(status_code=401, detail="Unauthorized")
    if payload.language not in LANGUAGES:
        raise HTTPException(status_code=422, detail="Unsupported language")
    if payload.exercise_id not in {None, "add-up-list"}:
        raise HTTPException(status_code=422, detail="Unsupported exercise")
    if os.name != "posix" or RUNTIME != "runsc":
        raise HTTPException(status_code=503, detail="Isolated Linux runtime required")
    try:
        return await execute(payload)
    except (OSError, RuntimeError):
        raise HTTPException(status_code=503, detail="Isolated code runner is unavailable")
