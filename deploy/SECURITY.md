# Security and integration release gates

The checks below describe release gates. Passing a unit test does not establish
production execution isolation or live authorization.

- [x] Same-origin /api prefix removal verified through Caddy and the real local API.
- [x] Private routes have noindex metadata.
- [x] Missing authentication configuration fails closed.
- [x] Missing, expired, wrong-audience and wrong-issuer tokens are rejected in tests.
- [x] User B cannot read user A's draft or mutate their learning attempt in tests.
- [x] Runner requires a shared secret and refuses a non-runsc runtime in tests.
- [x] All five command builders require no network, read-only root/workspace,
      non-root UID, dropped capabilities, no-new-privileges, PID/CPU/memory limits.
- [x] Local HTTPS test used an explicitly trusted short-lived test certificate.
      No system trust store modification was required.
- [ ] Public DNS, trusted HTTPS certificate issuance and renewal on the real host.
- [ ] Real Supabase login, refresh, logout, key rotation and authorization failures.
- [ ] Load test API/mentor/run quotas and configure deployment rate limiting.
      The application and stock Caddy configuration currently have no rate limiter.
      Set per-account run/mentor quotas and proxy abuse controls before public access.
- [ ] Verify firewall ingress to the runner is restricted to the API host.
      Use a dedicated runner machine. Docker socket access is host-privileged.
- [ ] Execute accepted, rejected, infinite-loop, excessive-output and resource-heavy
      programs on the actual Linux gVisor host. Verify timeout/output cleanup.
- [ ] Pin runner images to approved digests after validating all language harnesses.
- [ ] Verify database isolation, backups, restore, key rotation and secret access.
- [ ] Review telemetry consent, access, retention, IP logging and collection limits.

API and runner environment files contain credentials. Keep them outside the checkout,
owned by the deployment operator with mode 0600. Inject secrets through protected
host files or a secret manager. Frontend VITE_* values are public bundle inputs.
Use Supabase's public anonymous key only, never its service-role key. Do not print
compose's expanded environment or bearer tokens into CI logs.

The Compose file publishes only frontend HTTP/HTTPS ports. The API has no host
port mapping. The runner is deliberately deployed on a separate host using the
provided systemd unit. Do not mount a Docker socket into the API or frontend.

The API signing-key client now persists per configured JWKS URL, allowing PyJWT's
expiring key-set cache to work across requests. Tokens are still verified on every
request. Cached key sets use PyJWT defaults. Validate rotation against the real
Supabase project before release.
