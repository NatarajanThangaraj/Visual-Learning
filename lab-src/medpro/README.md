# MedPro: static build wrapper

`client-src/public/labs/java/medpro/` is a build output, not hand-written. It comes from the
MedPro Live source (a Next.js app that normally runs on Catalyst AppSail) built with Vite, so it
runs on Slate as plain files.

What the wrapper changes:

- `static/main.tsx` answers every `fetch("/api/v1/...")` in the page by calling the app's own
  router (`lib/server/api.ts`). The database (`lib/server/db.ts`) runs on sql.js, SQLite compiled
  to WebAssembly, through `static/sqlite.ts`, which stands in for `node:sqlite`. The API Inspector
  still shows each request, its checks and its SQL. Data resets when the page reloads.
- Claude is not available (no server can hold an API key). `static/anthropic.ts` makes Meena use
  the app's built-in matcher, and photo reading answers "use the sample prescription".
- `next/dynamic` and `server-only` are swapped for small shims (see `vite.config.ts`).

## Rebuild after MedPro changes

1. Copy MedPro's `components/`, `lib/`, `data/`, `store/`, `app/globals.css` (into `app/`) and
   `public/samples/` (into `public/`) next to this README, into a scratch folder with these files.
2. Copy `static/live.ts` from here, then apply these edits:
   - `components/ui/ScanSheet.tsx`: `"/samples/sample-prescription.svg"` becomes `"samples/sample-prescription.svg"`.
   - `components/ui/ApiInspector.tsx`: "Real REST calls · SQLite on the server" becomes "REST calls · SQLite running in your browser".
   - `lib/server/assistant.ts`: the no-key note becomes "This copy runs without Claude."
   - `components/App.tsx` (`OutsideIntro`) and `components/ui/ApiInspector.tsx` (header): the
     highlighted "Open the live MedPro ↗" and "Live server version ↗" links to `LIVE_URL`.
   - `app/globals.css`: the `.live-link` and `.live-dot` rules at the end.
   - Replace `components/three/Pharmacist.tsx` with `character/Pharmacist.tsx` from here, and copy
     `character/meena/shapes.ts` to `components/three/meena/shapes.ts`. This is the lifelike Meena:
     a sculpted head, eyes with irises and lids that blink and glance about, glasses, jhumkas, a bun
     with jasmine, an open lab coat over a kurta, jointed hands, and arms driven by two-bone IK so
     her hands rest on the counter, point at racks, wave, and go to her chin while she thinks.
   - Replace `lib/speech.ts` with `character/lib/speech.ts`. Meena only ever speaks with a female
     voice: known female voices by name, Indian English first (Veena, Isha, Neerja, Heera), then
     Samantha, Google UK English Female and the like; male and novelty voices (Rishi, Ravi, Daniel,
     Eddy…) are never used. With no usable voice she stays silent and her mouth moves with the text.
3. Run `npm install` and `npx vite build`, then replace the lab folder with `dist/`, keeping `thumb.png`.
4. Capture the thumbnail again with `node .claude/skills/capture-lesson-thumbnail/shoot.mjs java/medpro` and run `npm run deploy:build` in `client-src/`.
