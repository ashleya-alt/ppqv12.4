# PPQV12.4 — release notes and validation

November 26, 2026. Package version **12.4.0**.

## Scope

**V12.2 plus pricing-model consistency fixes and the requested premature-buy-rate scoring consequence. Not the V12.3 redesign.** The earlier Grand Renewal and Conversion Forge fixes are included.

Current-model actions, outcomes, debriefs and status labels must agree with the platform's pricing model. Intentional front-book/back-book splits and explicitly described reversions remain. Existing scenarios that deliberately propose a future migration remain available where appropriate; they are not represented as the current model before the transition.

## Changes

- **FitStack:** model-compatible Grand Renewal and Conversion Forge choices; no unavailable pricing alternatives in Roads Not Taken; proper current-buy-rate Rival alternatives; existing split renewals name both books; split recovery does not trigger the same Wyrm again; margin-repair outcomes and downstream gates agree.
- **RentFlow:** Cost of Power separates rev-share optimization from buy-rate control, with a no-change/review-later alternative; split work explicitly targets the buy-rate back book; competitor comparisons and concessions follow the current model without silently migrating it; recovered, reverted and split paths can reach the appropriate pricing scene; renewals match the model.
- **OrderOS:** IC++ renewals require earned IC++; buy-rate renewals are hidden while on IC++; defense receipts no longer claim unearned IC++. The inherited starting buy rate is not treated as a player mistake.
- **Cross-campaign:** ordinary Roads Not Taken alternatives are filtered against eligibility at decision time, not after an outcome changes flags. Split labels identify Rev Share 2.0 front book and Buy Rate back book in the header, results, journal and final screen.
- **Premature-launch consequence:** an actual premature launch permanently caps the final score at **509**, making **Champion** the highest possible rank and excluding Legendary Strategist. Repair, split, full reversion, or a later qualified relaunch cannot erase that history. Lower scores are not raised to the ceiling. The score screen shows subtotal, cap adjustment and final score, with an explanation even when no points need subtracting. Legitimate ready launches and inherited OrderOS buy rate remain uncapped.

Authored V12.2 dice semantics remain: some failed persuasion rolls still result in a bad launch. The consequence follows what actually launches, not merely which option was attempted. Readiness assessments that do not launch do not create premature-launch history.

## Deliberately unchanged

No V12.3 canonical-state redesign, branding overhaul, new recovery encounters, early-ending system, or general product-ledger rewrite. V12.2 discovery matching, readiness mini-games, manual Continue behavior, risk continuations, and base rank thresholds remain. Pricing-inconsistent actions/copy and their directly related transitions are corrected rather than leaving contradictory outcomes in place.

## Validation

| Check | Result |
|---|---|
| Retained V12.2 regression | 16 checks passed; split-renewal expectation updated for intentional correction |
| V12.4 regression | 18 checks passed, including real resolver transitions and model matrices |
| Renewal state fixtures | 14 cases passed |
| Conversion Forge fixtures | 6 cases passed |
| Scripted full-campaign paths | Passed |
| Seeded simulations | 2,100 playthroughs completed; not exhaustive coverage |
| Source/copy sweep | Passed |
| Independent final focused review | PASS for scoped source packaging; 5 probe groups passed |
| Supplemental Deno strict core/data check | Passed |
| Supplemental Deno React/JSX check using local declaration stubs | Passed; not a real React/Vite toolchain check |
| Normal npm typecheck | Unavailable: local tsc not installed |
| Vite production build | Unavailable: local vite not installed |
| Browser/responsive smoke tests | Not run |

Independent review initially found three remaining issues (historical Cost reachability, Rival alternatives and split display labels). They were corrected and independently retested before packaging. This is a source-package PASS, not production/browser certification.

## Before deployment

Run `npm install`, `npm test`, `npm run typecheck`, and `npm run build` in an environment with dependency access. Preview the built app and check all three campaigns, split/reverted renewals, early-launch cap arithmetic, and narrow-screen layouts. No prebuilt dist, installed dependencies or generated lockfile is included. If your repository has a lockfile, update it using your normal package-manager workflow when needed; dependency versions in package.json were not changed.

No deployment or Google Drive upload was performed. The original V12.2 source remains unchanged. All scenario economics are fictional training content, not commercial pricing, product-eligibility or contractual guidance.
