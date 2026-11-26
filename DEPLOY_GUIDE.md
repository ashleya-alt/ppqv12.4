# PPQV12.4 — update and deployment checks

No deployment has been performed.

1. Extract PPQV12.4.zip. The project files are inside PPQV12.4/.
2. In your existing V12.2 GitHub project, update the files listed in GITHUB_UPDATE.md, or replace the matching project files with this full source package. Do not nest the wrapper folder inside the repository. Preserve repository-only files such as .git, secrets and your existing deployment settings.
3. In a dependency-capable environment run npm install, npm test, npm run typecheck and npm run build.
4. Run npm run preview and test all three campaigns, current-model renewals, split/reversion, cap arithmetic and narrow-screen layout.
5. Commit/merge only after review. If your GitHub branch automatically deploys to Vercel, that merge may trigger a build. Use your normal preview/production approval process.

Vite settings remain build command npm run build and output directory dist. No installed dependencies, prebuilt bundle or newly generated lockfile is included. Dependency declarations are unchanged from V12.2. Normal tsc/Vite/browser validation could not run here; supplemental Deno/source checks are not substitutes.
