# Development log

## 2026-12-13 – Project start

**Stage 1 – Inspect and prepare**
- Inspected the development PC: Windows, Node.js 26.14.0, npm 11.21.3, Git 2.56.1, Chrome and Edge installed, 49.7 GB free disk space.
- Chose a free, open-source stack: React + TypeScript + Vite for the app, Three.js for stylised 3D, a PWA service worker for installation and offline play, IndexedDB for local saves, the Web Audio API for sound.
- No paid services or assets were introduced. Hosting plan: free GitHub Pages.

**Stage 2 – Foundation**
- Scaffolded the project in `C:\Users\MISTERMARKIE\the-last-witness`.
- Configured the PWA manifest, service worker, offline caching and episode runtime caching.
- Generated the icon set (192, 512, maskable, Apple touch icon) with a dependency-free PNG script.
- Built local profiles, IndexedDB storage, settings, save export/import and schema migration.

**Stage 3 – Game systems**
- Content types, episode validator, catalogue loader and version checks.
- Pass/fail run engine, scene checkpoints, episode unlocking, achievements and season flags.
- Procedural audio engine: rain, room tone, tension pulse, UI and story sound effects, optional device voice.
- Nine reusable 3D location sets with first-person and third-person exploration, cinematic camera moves, hotspot markers and a touch joystick.
- Menu screens, case-file overlays (evidence, board, people, objectives), pause menu and settings.

**Stage 4 – Episode 1**
- Wrote *Room 214*: 15 scenes, 19 pieces of evidence, 6 suspects, 8 objectives, ~2,277 words of story text (roughly 15 minutes with interaction).
- Authored it as `content/ep01.mjs` and added a compiler that produces the published JSON and catalogue.

**Stage 5 – Update system and Creator tools**
- Catalogue-driven episode loading, network-first episode caching, save compatibility rules.
- Creator Studio: episode validation, release summary, catalogue and Facebook post generation, backups, location previews and a plain-language guide.

**Stage 6 – Testing**
- Playwright suite against the production build using the installed Chrome.
- Full Episode 1 auto-playthrough: deliberate interrogation failure → failure screen → restart from scene one → complete playthrough → success → save survives reload.
- Engine tests for update compatibility, failure isolation, completion records, run migration, effect idempotency and objective gating.
- PWA manifest and offline reload tests.
- Responsive checks at 360×740, 390×844, 768×1024 and 1280×800.
- New-episode update test with a simulated catalogue change.
- Creator tools test: the published episode validates as READY and a 3D location preview renders.
- Pause → save & exit → continue test: the game resumes at the same scene.
- Result: **18/18 passing**.
- Fixes found by testing: exploration scene effects were not forwarded on exit; a test locator waited on an unmounted screen after the failure screen appeared.

**Stage 7 – Delivery**
- Production build, deployment workflow, promotional artwork, owner guide, Facebook kit, story bible and privacy note.
- Ready for the owner's GitHub account and a real-device install check.

### Known outstanding items
- The live deployment needs the owner's free GitHub account (cannot be created on the owner's behalf).
- “Add to Home Screen” on a real Android and a real iPhone must be confirmed once the site is online.
- Episode 2 onward is not written yet.
