from enum import Enum
from pydantic import BaseModel, Field


class Language(str, Enum):
    python = "python"
    javascript = "javascript"
    java = "java"
    c = "c"
    cpp = "cpp"


class RunRequest(BaseModel):
    language: Language
    code: str = Field(min_length=1, max_length=100_000)
    stdin: str = Field(default="", max_length=10_000)


class RunResult(BaseModel):
    exit_code: int | None
    stdout: str
    stderr: str
    timed_out: bool = False


class EditorContext(BaseModel):
    language: Language
    file_name: str = Field(max_length=120)
    code: str = Field(max_length=100_000)
    selected_code: str = Field(default="", max_length=20_000)
    cursor_line: int = Field(default=1, ge=1)
    latest_output: str = Field(default="", max_length=20_000)
    lesson_goal: str = Field(default="", max_length=2_000)


class MentorRequest(BaseModel):
    mode: str = Field(pattern="^(explain|hint|debug|review)$")
    message: str = Field(min_length=1, max_length=4_000)
    hint_level: int = Field(default=1, ge=1, le=3)
    context: EditorContext


class MentorReply(BaseModel):
    text: str


class DraftPayload(BaseModel):
    code: str = Field(min_length=1, max_length=100_000)


class LessonSubmission(BaseModel):
    language: Language
    code: str = Field(min_length=1, max_length=100_000)
    attempt_id: str | None = Field(default=None, max_length=36)


class StartAttempt(BaseModel):
    language: Language
