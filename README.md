# Head's Gone!

A Heads Up-style party game for footballers. Pick a category, hold the phone to your
forehead, and your mates describe the player. Tilt down = got it, tilt up = pass.

- `index.html` - the whole game (no build step). Served by GitHub Pages from the `main` branch.
- `categories.js` - hand-picked starter categories.
- `verdicts.js` - full-time pundit lines, grouped by winning margin, each tagged with the scene that acts it out.
- `scenes.js` - hand-drawn (pencil and crayon on canvas) full-time animations.
- `wikidata-categories.js` - extra categories generated from Wikidata (empty until the script runs).
- `scripts/fetch-wikidata.mjs` - `node scripts/fetch-wikidata.mjs` queries Wikidata SPARQL and rewrites `wikidata-categories.js`.

Website homepage: people who open headsgone.app in a browser see a short homepage (`#landing` in `index.html`) with
"Play in browser" and "Get it on Google Play". The Android app, installed copies, `/?play` and deep links like
`/#fulltime` go straight to the game, as does a reload after "Play in browser" in the same tab.

Controls: tilt (DeviceOrientation; iOS asks permission on Start), the Pass / Got it buttons, or Up / Down arrow keys.
Pause (or Escape, or leaving the app) freezes the turn; Resume carries on with the same card, clock and score.
Settings (gear on the home screen): sound, vibration, share, rate, privacy policy, version. Bump `APP_VERSION` in `index.html` with each Play build.
Tilt detection uses cos(beta)·cos(gamma), the vertical component of the screen's facing direction, so it works in portrait or landscape.

## In-app purchases (Android app)
Packs are sold through Google Play Billing using the Digital Goods API (`billing.js`). Product ids are
`pack_<pack id>` for each paid pack and `all_clubs` for the club bundle (list: `store/in-app-products.csv` in project files).
After each purchase, and on every launch, the app sends the purchase token to `api/verify.mjs`, which checks it with the
Google Play Developer API and acknowledges it (Play refunds anything not acknowledged within three days).
That function needs the Vercel env var `GOOGLE_SERVICE_ACCOUNT` (the service account's JSON key). The PWABuilder Android
package must be built with Google Play Billing switched on.
Purchases are remembered per device (`whoareya:purchases`) so a refunded purchase locks again on a later launch.
The discount code works on the website only; in the Android app, packs open only through Play purchases.

## Tests
`node --test --test-concurrency=1 tests/*.test.mjs` (needs `npm i --no-save playwright` and Chromium). `tests/verify.test.mjs`
covers the server check with Google faked; `tests/billing.test.mjs` drives the game in Chromium with a fake Google Play
(`tests/fake-play.js`): buying, cancelling, pending, refunds, restores, network failures and the website/app split.
They run on every pull request (`.github/workflows/tests.yml`).

## Security
- `vercel.json` sets the security headers (CSP, HSTS, framing, permissions). The browser tests run under the same headers, so a change that the CSP would block fails the tests.
- `api/_guard.mjs`: per-caller rate limits (memory only), refusing other websites' requests, and constant-time secret checks for the API functions.
- `STATS_KEY` must be 24+ random characters or the stats page stays hidden.
- `.vercelignore` keeps tests, scripts, docs and workflows off the live site.
- Workflow actions are pinned to exact commits.
