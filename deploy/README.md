# HIPHOO staging deployment

The checked-in artifacts prepare a static frontend, a private API and a separate
Linux runner. Public deployment remains gated by deploy/SECURITY.md.

## Environment and secrets

Copy deploy/frontend.env.example to a protected file outside the checkout. Set
HIPHOO_HOST to the staging DNS name, VITE_SUPABASE_URL and the public anonymous
key, and HIPHOO_API_ENV_FILE to the absolute path of the API secret file. Build
inputs prefixed VITE_ are public. Never use a Supabase service-role key there.

Use deploy/api.env.example and deploy/runner.env.example as checklists. Keep real
files outside source control with mode 0600 and inject them from the host or a
secret manager. API and runner must share HIPHOO_RUNNER_SECRET. Set a private
runner address, Postgres, the exact Supabase issuer/JWKS URL and the frontend's
HTTPS allowed origin. Production local development authentication stays false.

## Frontend and API

From the repository root on a Linux Docker host, run the following with the
protected frontend configuration file. Compose validates variables before build.

    docker compose --env-file /etc/hiphoo/frontend.env -f deploy/compose.yaml config --quiet
    docker compose --env-file /etc/hiphoo/frontend.env -f deploy/compose.yaml build
    docker compose --env-file /etc/hiphoo/frontend.env -f deploy/compose.yaml up -d

Only the frontend publishes HTTP/HTTPS ports. API traffic passes through Caddy.
Caddy strips /api, so /api/v1/* reaches /v1/*. Its persistent volumes retain TLS
state. Public DNS must point to the host and ports 80/443 must be reachable for
certificate issuance. The API image runs as UID 10001 with a read-only root
filesystem and no host port mapping.

Caddy 2.11.9 was downloaded from the official release and its SHA-512 checked
against the release checksum file. Both HTTP and public-host HTTPS configurations
passed caddy validate. Local tests verified /api/health against the real API,
protected-route failure with auth unconfigured, gzip, cache headers and MIME
sniffing protection. A separate local HTTPS test trusted a generated one-day
certificate only within the test client. Public certificate issuance remains an
external check. Docker Compose syntax passed. Container builds could not run
because this Windows host's Docker Linux daemon was unavailable.

For a direct static installation, build with npm ci and npm run build, copy dist
to /srv/hiphoo/dist and use deploy/Caddyfile. Set HIPHOO_HOST,
HIPHOO_API_UPSTREAM and optionally HIPHOO_DIST before running Caddy.

    caddy validate --config deploy/Caddyfile --adapter caddyfile
    curl -I https://YOUR_HOST/
    curl -I -H "Accept-Encoding: gzip" https://YOUR_HOST/landing-upgrade.js
    curl -I https://YOUR_HOST/assets/ACTUAL_HASHED_FILE.js
    curl https://YOUR_HOST/api/health

HTML and unhashed brand files should have no-cache. Hashed and versioned Monaco
assets should have one-year immutable caching. API responses have no-store.
Confirm Content-Encoding gzip on sufficiently large text responses. The stock
configuration supports gzip and zstd. Brotli needs a platform providing it.
Check HSTS, X-Content-Type-Options, Referrer-Policy and frame restrictions on HTTPS.

## Isolated runner

Install Docker and gVisor runsc on a dedicated Linux host. Never mount its Docker
socket into the API or frontend. Create the hiphoo-runner account and a Python
virtual environment at /srv/hiphoo-runner/.venv. Place runner sources under
/srv/hiphoo-runner/runner and install runner/requirements.txt. Pre-pull each image
in runner/app/main.py. Validate their digests before production pinning.

Install deploy/hiphoo-runner.service and a protected /etc/hiphoo/runner.env. Set
HIPHOO_RUNNER_BIND to the private interface. Keep systemd PrivateTmp=false so the
Docker daemon can access the generated bind-mount paths. Docker group membership
is host-privileged. Restrict TCP 8001 ingress to the API host using the host firewall.

    sudo systemd-analyze verify deploy/hiphoo-runner.service
    sudo systemctl daemon-reload
    sudo systemctl enable --now hiphoo-runner
    curl http://PRIVATE_RUNNER_IP:8001/health

Run accepted, failing, infinite-loop and output-heavy examples in every language.
Confirm timeout cleanup, no outbound network, resource limits and no filesystem
escape on that host. Unit tests validate command construction and fail-closed
behavior, but do not execute gVisor in this Windows environment.

## Live authentication and execution

Supabase redirect allowlists must include the deployed /login.html and /ide.html.
Use a short-lived token locally without putting it in source control or logs.

    curl -H "Authorization: Bearer YOUR_TOKEN" https://YOUR_HOST/api/v1/capabilities
    curl -H "Authorization: Bearer YOUR_TOKEN" https://YOUR_HOST/api/v1/drafts/python

Sign in, type, reload and check draft persistence. Switch languages and run their
lesson harnesses. Test rejected tokens, cross-account access, token expiry,
logout, refresh, JWKS rotation, mentor streaming and backend failures. Configure
and load-test account quotas and gateway rate limiting before public exposure.
The current application and stock Caddy configuration have no rate limiter.

## Regression and benchmark commands

Use Node 24, npm ci and a Python environment with tests/requirements.txt. Browser
checks require Chrome. Start a production preview before the browser suite.

    npm run lint
    npm run typecheck
    npm run build
    npm run preview -- --port 4713 --strictPort
    python -m pytest tests/browser -q
    python -m pytest -c backend/pytest.ini backend/tests -q
    python -m pytest -c runner/pytest.ini runner/tests -q

Install backend/requirements-dev.txt and runner/requirements-dev.txt in the test
environment. They add httpx2 for Starlette's test client. Keep backend and runner
suites separate because both use the package name app. Browser API responses and
JWT key fixtures are mocks. They do not establish real production integration.

Preserve two builds in separate directories and serve each with the same HTTP
server and cache/compression settings. The comparison script runs A/B pairs and
unchanged login as control. It saves browser/settings metadata and distributions.

    python scripts/benchmark-alternating.py BASELINE_ORIGIN CANDIDATE_ORIGIN --lighthouse CLI_PATH --output output/alternating-applied
    python scripts/benchmark-alternating.py BASELINE_ORIGIN CANDIDATE_ORIGIN --lighthouse CLI_PATH --throttling simulate --output output/alternating-simulated
    python scripts/benchmark-alternating.py BASELINE_ORIGIN CANDIDATE_ORIGIN --lighthouse CLI_PATH --desktop --output output/alternating-desktop

The script was exercised end to end with five alternating pairs per route on the
Monaco candidate. Use separate serial sessions for throttling modes. Avoid builds
and other browser tests during a measurement session.

## Real devices and field metrics

On a real Android device, enable USB debugging and adb reverse tcp:4713 tcp:4713,
then open localhost:4713 on the phone. Capture remote Chrome traces during typing,
suggestions, language switching, scrolling and mobile panel changes. Repeat on
the deployed HTTPS origin to include its real network and caches. Record device,
refresh rate, thermal state, browser and network. Use a stable host for desktop
renderer-wait traces. Synthetic key-to-model latency is distinct from field INP.

src/vitals.ts provides opt-in collection using the standard web-vitals library.
It is disabled when VITE_VITALS_PATH is empty. To enable it, first provide an
approved same-origin collector, then build with that path. Query strings and
external collector URLs are rejected. The payload contains only metric name,
value, rating, a fixed landing/login/ide label and coarse mobile/desktop class.
Fetch omits cookies and referrer, and uses keepalive. Code, email, tokens, URLs,
query strings, element attribution and persistent IDs are omitted.

The collector must accept JSON POSTs and return 204. Configure its Caddy route
before the static fallback or /api route as appropriate. Bound payloads and
request volume, avoid logging full IP addresses, and define retention and access
controls. Apply the site's consent requirements before enabling collection.
Aggregate p75 INP from real interactions, with sufficient traffic and separate
route/device cohorts. No collector or real traffic is available in this workspace,
so field INP remains unmeasured. Browser tests verify the payload and absence of
cookies/referrer against a mocked collector.
