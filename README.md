# Platform Payments Quest — PPQV12.4

Version **12.4.0**. V12.2 with pricing-model consistency fixes and a permanent 509-point ceiling after an actual premature buy-rate launch. Not the V12.3 redesign.

- Rev-share and buy-rate choices/results follow the actual current model.
- Explicit split books and deliberate reversion scenarios are preserved.
- OrderOS IC++ renewals require the IC++ transition.
- Grand Renewal and Conversion Forge fixes are included.
- Premature history caps final rank at Champion, including after recovery/reversion; inherited OrderOS buy rate is unaffected.

## Run and verify

```bash
npm install
npm test
npm run typecheck
npm run build
npm run dev
```

The normal TypeScript/Vite production checks and browser smoke test still need to run in your development environment. Source-level checks and simulations passed here; see [VALIDATION.md](VALIDATION.md).

## Updating GitHub

See [GITHUB_UPDATE.md](GITHUB_UPDATE.md). This release changes more than campaigns.ts: update the listed runtime files together, plus package.json and the test files. The ZIP has a PPQV12.4 wrapper folder; upload its contents into the repository's existing project root, not an extra nested PPQV12.4 folder.

[PATCH_NOTES.md](PATCH_NOTES.md) covers the scoped changes. [OVERVIEW.md](OVERVIEW.md) explains the behavior. Original V12.2 remains untouched. No deployment was performed.
