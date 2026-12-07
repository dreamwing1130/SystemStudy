# Source layout

Classic scripts load synchronously in index.html in the original execution order. Shared globals are intentional during this first refactor; do not reorder or add async/defer independently. No build step.

- `core/state.js`
- `gameplay/ballpoint.js`
- `gameplay/typewriter.js`
- `gameplay/other-pens.js`
- `gameplay/economy-books.js`
- `core/settings-audio.js`
- `world/room-state.js`
- `world/furniture-geometry.js` — independent actor and placement mask geometry; actor collision integrated, placement remains conservative; clockwise orientation transforms masks, surfaces and room-space container anchors.
- `world/furniture.js`
- `world/assets.js` — cached raster assets, tiled drawing and procedural fallback.
- `world/render.js`
- `world/movement.js`
- `world/shop-world.js` — stationery shop scene, shelf catalog, basket and checkout
- `ui/dialogs.js`
- `ui/controls.js`

Loaded shared feature data (before core/state.js):
- `src/features/furniture/catalog.js` — schema V2 catalog and preview; world collision integration pending.

- `src/features/furniture/stack-rules.js` — shared backpack placement rules.

Future feature entry points (not loaded yet):
- `src/features/grocery/catalog.js`
- `src/features/social/service.js`

Assets: `assets/furniture/`, `assets/grocery/`, `assets/social/`. Existing comic and music paths unchanged. Save keys unchanged. Future features should use stable IDs and explicit interfaces rather than changing existing globals directly.

## Beta 0.20.0 ownership

- `core/state.js`: `s.inkItems` physical inventory; `s.inks` derived per-tool balances, `inkAvailable`, `inkTake`, `inkSpend`, `inkGrant`, `inkRefundSources`. Legacy `s.ink` is migrated once to `universal` without resetting other save fields.
- `world/furniture.js`: fixed study entrance; does not allow pushing the doorway.
- `world/shop-world.js`: swaps the active furniture array without destroying saved study furniture; sells five dedicated supplies and six toys from category shelves, keeps checkout cart in `s.storeCart`. Shop uses the existing Canvas grid, controls and dialog.
- `gameplay/economy-books.js`: universal ink is not sold; emergency supply is available at the stationery checkout. Notebook selects one pen and consumes its ink plus universal fallback. Existing daily notebook reward limit remains unchanged.
- `tests/ink-shop-smoke.cjs`: Node-only migration, refund, scene-change and asset wiring checks. Run `node tests/ink-shop-smoke.cjs` from the repository root, plus `node --check` for each source script.

Dedicated stationery price of 6 points per 50 units is an **unapproved balance placeholder** for this playable build. Paper, special covers, tools and heavy-item carrying are display-only/not implemented. The current shop puts checked-out supplies immediately in inventory; physical carrying/packaging will require a later item system. Do not describe static/CI checks as player device or Pages deployment acceptance.
