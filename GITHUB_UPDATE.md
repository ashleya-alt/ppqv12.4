# PPQV12.4 — exactly what to update in GitHub

This is a multi-file update, not the earlier one-file renewal patch. Applies whether your current repo is original V12.2 or either narrow V12.2 fix.

## Required runtime files — replace all together

- `src/App.tsx`
- `src/components/index.tsx`
- `src/data/campaigns.ts`
- `src/data/constants.ts`
- `src/game/gameLogic.ts`
- `src/game/resolveChoice.ts`
- `src/game/resolveV11.ts`

Also replace `package.json` (version12.4.0 and test script; dependency declarations unchanged).

## Test files — copy with package.json so npm test works

- `sim/conversion-gating-check.ts`
- `sim/regression-v12.2.ts`
- `sim/regression-v12.4.ts`
- `sim/renewal-gating-check.ts`

## Documentation

Replace README.md, OVERVIEW.md, CHANGELOG.md, VALIDATION.md and DEPLOY_GUIDE.md. Add/replace PATCH_NOTES.md and this GITHUB_UPDATE.md. MANIFEST.sha256 and release-evidence/ are optional verification artifacts, not runtime dependencies.

## GitHub browser workflow

1. Download and unzip PPQV12.4.zip.
2. Open the repository branch that currently contains V12.2, at the project root (where package.json and src/ live).
3. Choose Add file → Upload files. Drag the extracted project's **src folder, sim folder, package.json and documentation files** into that root. Do not upload the ZIP or create a nested PPQV12.4 directory. Uploading matching paths replaces those files; deletion first is unnecessary.
4. Review the changes, then commit with a message such as “PPQV12.4: pricing-model gates and premature-buy-rate cap.” Follow any required pull-request process.
5. Run the tests/build/browser checks in VALIDATION.md before production promotion. If that branch auto-deploys, committing can trigger deployment; use a review/preview branch if needed.

No other V12.2 runtime/config file needs changing. Retain existing repository-only configuration and secrets. Do not mix these files with V12.3.
