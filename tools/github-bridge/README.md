# SEBA BONDHU GitHub Preview Bridge

Locked to `sayeeda3385/SEBA-BONDHU-CHARU` and `preview/verified-foundation`.

- `GET /health` health check.
- `POST /api/github/write` authenticated UTF-8 file create/update; JSON body: `{\"path\":\"docs/example.md\",\"content\":\"# Example\",\"message\":\"docs: add example\"}`.

Create a separate Render Web Service from this repository with Root Directory `tools/github-bridge`, Node runtime, empty build command, Start Command `npm start`, Health Check Path `/health`, branch `preview/verified-foundation`.

Set `GITHUB_TOKEN` to a fine-grained PAT scoped only to this repository with Contents Read/Write and Metadata Read-only. Set `CHARU_SHARED_SECRET` to a cryptographically random value of at least 32 characters. Never commit or paste either secret. Service returns 503 until both exist. It rejects path traversal, `.env`, `.git`, and workflow files; limits payloads and rate limits writes. Test a harmless docs-only file before integrating a client.
