# Source layout

Classic scripts load synchronously in index.html in the original execution order. Shared globals are intentional during this first refactor; do not reorder or add async/defer independently. No build step.

- `core/state.js`
- `gameplay/ballpoint.js`
- `gameplay/typewriter.js`
- `gameplay/other-pens.js`
- `gameplay/economy-books.js`
- `core/settings-audio.js`
- `world/room-state.js`
- `world/furniture.js`
- `world/render.js`
- `world/movement.js`
- `ui/dialogs.js`
- `ui/controls.js`

Future feature entry points (not loaded yet):
- `src/features/furniture/catalog.js`
- `src/features/grocery/catalog.js`
- `src/features/social/service.js`

Assets: `assets/furniture/`, `assets/grocery/`, `assets/social/`. Existing comic and music paths unchanged. Save keys unchanged. Future features should use stable IDs and explicit interfaces rather than changing existing globals directly.
