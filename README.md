# The Last Witness

A free, installable, mobile-first interactive crime thriller. One continuous investigation across a season of ~15-minute episodes. No account, no purchases, no server bill.

**Live game:** https://fholee2-gif.github.io/the-last-witness/

- **Episode 1: “Room 214”** is written, implemented and playable from beginning to end.
- Installable as a Progressive Web App on Android, iPhone, tablets and desktop browsers.
- Progress and profiles are stored locally on the player's device.
- New episodes arrive through the same installed app.

## Screens

| Main menu | Investigation | Interrogation |
|---|---|---|
| ![Main menu](docs/screenshots/menu.png) | ![Exploring the pier](docs/screenshots/explore.png) | ![Dialogue](docs/screenshots/dialogue.png) |

| Deduction | Case closed |
|---|---|
| ![Deduction challenge](docs/screenshots/deduction.png) | ![Success screen](docs/screenshots/success.png) |

## Quick start (developer)

```bash
npm install
npm run content     # compile content/ep01.mjs into public/episodes/*.json
npm run dev         # local development
npm run build       # type-check + production build
npm run preview     # serve the production build
npx playwright test # full automated suite (uses the installed Chrome)
```

Node 20.19+ or 22.12+ is required by Vite 8.

## Project layout

```
content/            Story source (episode modules)
public/episodes/    Published episode JSON + catalogue (generated)
public/icons/       Installable-app icons (generated)
src/game/           Types, save system, progress rules, content loader, audio
src/three/          3D location builders and the Three.js scene component
src/ui/             Menu screens, game views, overlays, Creator Studio
scripts/            Icon + content generators
tests/              Playwright end-to-end, engine, PWA, update and layout tests
docs/               Owner guide, deployment, Facebook kit, story bible, logs
promo/              Source files for the promotional artwork
```

## How updates work

Episodes are content files listed in `public/episodes/catalogue.json`. The app checks the catalogue when it opens and when the player taps refresh; new episodes appear inside the same installed app. Saves are versioned and migrated, and a new episode never deletes completed progress.

## Documentation

- [Owner guide](docs/OWNER_GUIDE.md) – written for a non-programmer
- [Deployment](docs/DEPLOYMENT.md) – free GitHub Pages setup
- [Facebook kit](docs/FACEBOOK_KIT.md) – descriptions, posts and artwork
- [Story bible](docs/STORY_BIBLE.md) – characters and season arc (spoilers)
- [Testing](docs/TESTING.md) – what was tested and how
- [Features](docs/FEATURES.md) – completed and outstanding work
- [Development log](docs/DEVLOG.md)
- [Privacy](docs/PRIVACY.md)

## Technology and licences

Built with free and open-source software: React, TypeScript, Vite, Three.js, vite-plugin-pwa (Workbox), idb-keyval, and the Web Audio API. No paid APIs, assets, engines, subscriptions or hosted services are required.

All story, characters, dialogue, 3D locations, interface design, icons and sound are original to this project and generated in code or written for it.
