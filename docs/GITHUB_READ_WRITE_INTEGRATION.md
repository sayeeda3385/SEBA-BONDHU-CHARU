# GitHub Read/Write Integration — SEBA BONDHU CHARU

Preview-only bridge source: `tools/github-bridge/`. Local guarded sync: `scripts/sync-preview.sh`. Bridge is locked to `sayeeda3385/SEBA-BONDHU-CHARU` and `preview/verified-foundation`; it cannot target Production, `main`, or GitHub Actions workflows.

The bridge source is committed separately and requires Render Environment Variables `GITHUB_TOKEN` (fine-grained token, repository-only, Contents Read/Write) and `CHARU_SHARED_SECRET` (random 32+ characters). No credentials are stored in Git. Do not connect a client until a Render service is deployed, `/health` is verified, and a harmless documentation write succeeds.

The existing app already includes a persisted editable subscription-plan catalog and manual payment review. Prices remain estimates and admin-editable. Do not copy the supplied sample React component: its hard-coded user, fake agent telemetry, and client-only global switch are demo-only and do not enforce server permissions.
