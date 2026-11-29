# Head's Gone!

A Heads Up-style party game for footballers. Pick a category, hold the phone to your
forehead, and your mates describe the player. Tilt down = got it, tilt up = pass.

- `index.html` - the whole game (no build step). Served by GitHub Pages from the `main` branch.
- `categories.js` - hand-picked starter categories.
- `verdicts.js` - full-time pundit lines, grouped by winning margin, each tagged with the scene that acts it out.
- `scenes.js` - hand-drawn (pencil and crayon on canvas) full-time animations.
- `wikidata-categories.js` - extra categories generated from Wikidata (empty until the script runs).
- `scripts/fetch-wikidata.mjs` - `node scripts/fetch-wikidata.mjs` queries Wikidata SPARQL and rewrites `wikidata-categories.js`.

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
