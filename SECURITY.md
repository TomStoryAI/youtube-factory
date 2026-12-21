# Security Policy

## Reporting a vulnerability

Please report vulnerabilities privately via
[GitHub Security Advisories](https://github.com/TomStoryAI/youtube-factory/security/advisories/new).
Do not open a public issue for security problems.

## Secrets and personal data

- Never commit `.secrets/`, tokens, OAuth clients, Chrome profiles, cookies, real comment/reply
  ledgers or scraped third-party data. These paths are gitignored; keep them local.
- Token files are written with owner-only permissions (`0600`, parent dir `0700`).
- CI runs gitleaks on every push and pull request; CodeQL analyses the TypeScript/JavaScript code.
- The public repo is sanitised: history was rewritten and scanned for personal data, tokens and
  third-party personal data before publication.

## Local dashboard threat model

`apps/dashboard` is a localhost-only tool (`127.0.0.1`). It holds no user accounts and is not
meant to be exposed to a network. Protections:

- Binds to `127.0.0.1` only; every request (GET and POST) validates the `Host` header
  (`127.0.0.1`/`localhost`) and, when present, the `Origin` header (same host).
- POST endpoints accept only `application/json`, cap the body at 64 KB and use a strict CSP
  (`default-src 'self'`, `frame-ancestors 'none'`, no inline script/style).
- Tokens and credential-shaped strings (`ya29.`, `EAA…`, `GOCSPX-`, `1//…`, `Bearer …`,
  `access_token=…`) are redacted from API error responses and logs.
- The OAuth loopback callback validates `state` before anything else, never reflects query
  values into HTML, rejects non-loopback Host headers and times out if abandoned.
- Stats collection runs with bounded concurrency and a per-channel in-flight dedupe to protect
  platform quotas.

## Supported versions

Only the `main` branch is supported. Dependency updates arrive via Dependabot and CI.
