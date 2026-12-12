# Hiphoo

Hiphoo is a coding workbench with Hippo, an AI mentor beside the editor. The landing page and the original Claude IDE export remain visual references. The functional workbench is at `/ide.html` and uses the supplied Hiphoo brand assets and Amethyst colors.

## Current build

- Monaco editor with Python, JavaScript, Java, C, and C++ starter exercises.
- Server-owned checks for the first `add-up-list` lesson, with run output and per-user attempts.
- Streaming Gemini text mentoring with editor code, selection, cursor line, lesson goal, and latest output as context.
- Opt-in browser speech recognition and speech synthesis for a turn-based voice preview. Native low-latency Gemini Live audio is still planned.
- Draft autosave, mentor history, and basic progress stored by the API.
- Supabase magic-link sign-in for invite-only access when configured. Localhost development works without Supabase; production does not.

## Local setup

```powershell
npm install
Copy-Item .env.example .env
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt -r backend\requirements-dev.txt
```

Set `HIPHOO_GEMINI_API_KEY` and the Supabase values in `.env` to enable those services. Start the API from `backend/` so its `.env` and SQLite path resolve there:

```powershell
Set-Location backend
$env:HIPHOO_LOCAL_DEV_AUTH = 'true'
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

In another terminal, start the frontend from the repository root:

```powershell
npm run dev
```

Open `/` for the landing and `/ide.html` for the functional IDE. `/design/ide/Main.dc.html` preserves the original static IDE reference.

## Isolated runner

The runner requires a Linux Docker host with gVisor `runsc`, pre-pulled language images, and a private network connection to the API. It refuses to execute code on the Windows development host or without the `runsc` runtime. Configure the same strong `HIPHOO_RUNNER_SECRET` on both services, set `HIPHOO_RUNNER_URL` for the API, and start `runner/app/main.py` via Uvicorn on the Linux host. See `runner/app/main.py` for image names and container limits. Code execution is unavailable until this service is configured.

## Environment

Frontend: `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

Production builds serve the landing page directly at `/`. The design URL remains available.
The IDE uses `/api` on the same origin when `VITE_API_URL` is unset. Configure the
deployment reverse proxy so `/api/v1/*` reaches the backend's `/v1/*` endpoints, or
set `VITE_API_URL` to a public HTTPS API origin before building. Builds reject an
explicit loopback API URL. Set the Supabase variables to enable production sign-in.
Serve hashed `/assets/*` files with long-lived immutable caching, serve HTML with
revalidation, enable Brotli or Gzip, and configure CSP, HSTS, MIME sniffing
protection, and frame restrictions at the hosting layer. Verify those headers on
the deployed origin.

API: `HIPHOO_GEMINI_API_KEY`, `HIPHOO_GEMINI_TEXT_MODEL`, `HIPHOO_SUPABASE_JWKS_URL`, `HIPHOO_SUPABASE_ISSUER`, `HIPHOO_DATABASE_URL`, `HIPHOO_ALLOWED_ORIGINS`, `HIPHOO_RUNNER_URL`, `HIPHOO_RUNNER_SECRET`. Production should use Postgres, Supabase JWT validation, HTTPS, and a private runner URL. The API accepts a normal `postgresql://` connection URL with psycopg 3.

## Verification

```powershell
npm run build
Set-Location backend
..\.venv\Scripts\python.exe -m pytest tests -q
Set-Location ..\runner
..\.venv\Scripts\python.exe -m pytest tests -q
```

The backend and runner test suites must run separately because both packages are named `app`. A full exercise run needs the Linux runner host; Gemini and Supabase end-to-end tests need project credentials.
