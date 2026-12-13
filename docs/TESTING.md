# Testing

## Environment

- Windows development PC, Chrome (installed), headless Playwright browser automation.
- Production build served by `vite preview` on `http://localhost:4173`.
- Emulated viewports: 360×740 (Android phone), 390×844 (iPhone), 768×1024 (tablet), 1280×800 (desktop).
- Real Android/iPhone installation could not be tested from this computer; it needs the live site and a physical device.

## Automated suite

Run with:

```bash
npm run build
npx playwright test
```

| File | What it proves | Tests |
|---|---|---|
| `tests/engine.spec.ts` | New catalogue episodes unlock without damaging progress; failure keeps completed episodes; completion records, flags, stats and next-episode unlock; run resume and version discard; idempotent effects; objective gating; version comparison | 7 |
| `tests/playthrough.spec.ts` | Full black-box Episode 1 playthrough driven by the published JSON: deliberate interrogation failure → failure screen → restart at scene one → complete playthrough → success screen → progress survives reload | 1 |
| `tests/pwa.spec.ts` | Manifest fields and icons; service worker caches the app; the game reloads and runs offline | 2 |
| `tests/responsive.spec.ts` | No horizontal overflow and the game HUD/subtitles fit on four screen sizes | 4 |
| `tests/updates.spec.ts` | A newly published episode appears after refresh, without reinstalling | 1 |
| `tests/studio.spec.ts` | Creator tools validate the published episode and preview a 3D location | 1 |
| `tests/resume.spec.ts` | Pause → save & exit → continue resumes at the same scene | 1 |
| `tests/smoke.spec.ts` | Menu loads, a profile is created and Episode 1 starts | 1 |

**Latest result: 18 of 18 passing** (about 2 minutes).

## Manual checks after deployment

Once the game is live, check on real hardware:

- [ ] Link opens from a Facebook post in the phone browser.
- [ ] Android Chrome: “Install app” / “Add to Home screen” works and the icon is correct.
- [ ] iPhone Safari: Share → Add to Home Screen works and the game opens full-screen.
- [ ] Desktop Chrome/Edge: install icon appears in the address bar.
- [ ] Installed app opens offline after the first visit.
- [ ] A save survives closing and reopening the app.
- [ ] A second episode appears after updating the catalogue (when Episode 2 exists).
- [ ] Text is readable in daylight and subtitles can be turned off.
- [ ] Sound starts after the first tap and the volume controls work.

## Known limitations

- Automated tests run in a desktop Chrome engine; they cannot prove how a specific phone's browser installs the app.
- The 3D scenes use software rendering in the headless test browser, which is slower than a real GPU.
- No load testing: a Facebook traffic spike cannot be reproduced here. GitHub Pages' published limit is 100 GB/month of bandwidth; the app is about 1.2 MB per first visit and then cached.
