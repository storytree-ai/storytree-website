# The saved forest

The site draws the pictures it already has: `src/forest-snapshot.json` (storytree's own plan, saved on 2026-10-11),
`src/shop-snapshot.json` (the shop the shorts draw) and the two stills, `public/forest-*.png`. They are kept as they
are. Nothing in this repository reads a storytree library, by the owner's decision of 2026-12-26 (ADR-1636 in storytree's
library, `decision_ed135f01f346`).

A later update is made by hand: take a fresh copy, put it here, and push it when it is ready. **Publish no fresh
picture until a way to strip private details exists again.** The code that did it was removed with the refresh; it is in
this repository's git history (`src/tour-snapshot.ts` at `bb04ef5`) as a starting point. A picture stays in git history
once pushed, so a detail that slips through cannot be taken back.

What a saved picture never holds is contracts 3.3, 3.14 and 3.16, which `src/saved-snapshot.test.ts` checks on the
committed files. That test finds known kinds of private detail; it strips nothing, and passing it does not make a fresh
copy safe to publish.

`forest-data.ts` carries the pictures' types.

The browser entry waits for the text page to paint and for the map to enter the
viewport before importing React, the committed JSON and the public
`@storytree/forest/world/planet` canvas. The still stays visible until a frame has
drawn. Missing WebGL, download or initialization failures, a 15-second startup
timeout, and context loss leave the still in place. No JavaScript is needed for
the still. The map renders on demand and is turned by dragging it.

Retake the two stills (`public/forest-*.png`) whenever the JSON or shared renderer changes. They are captured from the
website's own live drawing of the framed map, with the frame's buttons and notes hidden. From the checkout root:

```sh
pnpm --filter @storytree/website build
node evidence/forest/forest-stills.mjs
```

This needs Playwright's Chromium installed. The capture serves the built site; it does not
access the running app or a database. Commit the snapshot, `public/forest-*.png` and renewed
evidence together. Each still is the rendered canvas's full width, cut to a band round
the sheet's names (1440 × 1000 at device scale 1, and 390 × 844 at scale 2). They are not
separately drawn illustrations. Do not present the saved health as independently verified health.

The still and loading behaviour (contracts 2.1 to 2.3: text and the closing call before the scene's
code, the live scene replacing the still, a saved picture of each view's own project when
WebGL is missing or the scene fails to load) is proven by the website's browser journey,
`node --import tsx testing/capture.mjs --verify-forest`, which writes its pictures to a
scratch folder (`forest --verify-forest --retake` writes them into the forest evidence). The 2026-10-02 harness that
compared the website's drawing with the desktop's on the same saved scene is retired; its
record and what replaced it are in [the forest evidence](evidence/forest/README.md).
