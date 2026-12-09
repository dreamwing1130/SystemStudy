# Source layout · Beta 0.25.26

No build step. The source tree groups existing features by responsibility. Classic scripts retain explicit dependency order in index.html; main.mjs starts the game after all registrations. Do not reorder scripts independently.

| Area | Modules and ownership |
|---|---|
| Core | state.js: new-game defaults, DOM lookup, loaded state and GameStore compatibility facade; save/: validation, local persistence, recovery and scheduler; bootstrap.js: single startup; settings.js: settings storage |
| Data | books.js: built-in book text; art-manifest.js: art metadata; scene-definitions.mjs: scene definitions |
| Engine | camera.mjs and renderer.mjs: projection and backend contract; audio.js: shared synthesized sound and music playback settings |
| Pens | gameplay/pens/: five pen modes; glyph-rules.js: shared rewards and sampling; pen-state-rules.js: board lifecycle; other-pens.js: shared pen controller; pen-view.js: common board view; pen-pointer.js: drag lifecycle |
| Books | gameplay/books/: book-rules.js, book-progress.js, book-ui.js, notebook.js |
| Economy | gameplay/economy/: ink-rules.js and ink-runtime.js, glyph-ui.js, economy-view.js (shared render orchestration) |
| Furniture | features/furniture/: catalog, stack and container rules, box state |
| Shop | features/shop/: product catalog, purchase/cart commands and shop UI; world/scene/stationery-scene.js owns room layout and transitions |
| Onboarding | features/onboarding/intro.js: introduction and space agreement |
| World | room-state.js: transient room/input state; scene/: scene manager, stationery scene and live furniture collections; furniture.js and furniture-geometry.js: furniture and collision; surface-world.js / box-world.js: attachments and ground projections; deployment-world.js: staged placement; assets.js: image cache; render/: furniture/player drawing, room background cache and scene render coordinator; movement.js: movement loop |
| UI | input/: keyboard, touch and pointer sessions; menu.js: menu and folder navigation; dialogs.js: dialog navigation; save-management.js: save import/export and recovery UI; ink-inventory.js: ink status and inventory rendering; box-inventory.js, surface-ui.js, deployment-ui.js, furniture-catalog.js: editor views |
| Tests | ink-shop-smoke.cjs / container-rules.cjs: Node regression; notebook-transaction.cjs and pen-state-rules.cjs: gameplay regression; shop-browser.cjs: Chromium acceptance |

Stage 2 separates mixed-responsibility files while retaining gameplay and legacy global interfaces. Stage 3 consolidates state defaults, save download code, ink labels, pen presentation and brush-specific operations; removes obsolete wrappers and unused placeholder modules. The boundaries are practical file ownership, not a guarantee that every dependency is isolated or every function is pure.

Future grocery and social features have no runtime files until implementation is needed. Preserve stable IDs, save keys, and all protected novel documents. New code should accept explicit state and return transaction results; never write progress from purely presentational functions. Legacy global wrappers remain during migration. Deployment and containers must validate before committing. No changes to existing prices or rewards are implied by refactoring.

Run `node tests/ink-shop-smoke.cjs` and the existing browser workflow. Run `node tests/notebook-transaction.cjs` and `node tests/pen-state-rules.cjs` for persistent notebook transactions and explicit pen board state. CI is not equivalent to device performance or mobile acceptance.

Art: src/data/art-manifest.js defines art-only paths, revisions, directions and pixel anchors; world/render/furniture-sprites.js composes sprite layers and falls back to procedural drawing. tools/validate-art.cjs validates manifest records; tools/convert-art.py produces non-destructive derivatives. Performance: core/performance-monitor.js is opt-in; tests/geometry-performance.cjs produces synthetic Node timings, not device FPS.

World performance: geometry caches layout records, spatial buckets, depth order and under-furniture relationships; movement queries swept regions then applies exact collision. The world loop runs RAF while moving/animated, otherwise a 100 ms legacy-state watchdog; hidden tabs suspend it. Asset cache has a 48 MiB estimated decoded budget, excluding currently pinned assets, and background canvases are explicitly released on replacement.

Native ES modules: `main.mjs` is the sole startup caller, imports the explicit-state GameStore, scene definitions, SceneManager, camera projection and renderer contract. Existing classic scripts remain as a compatibility adapter; load them before main.mjs. New modules should not reference global game data or DOM. Store commands validate before mutation; domain revisions are published on accepted commands, critical purchases use immediate persistence, and compound pen operations keep caller-owned saves. The Canvas backend still reads legacy drawing helpers; the renderer interface is a migration boundary, not a fully portable backend yet.

Dip pen (`gameplay/pens/dip.js`): five taps per random acquired-book glyph; saved tap progress and per-glyph ineligible counts. Book rules consume dip glyphs first and exclude them from automatic title matching. Consumes one quill ink drop per reward (universal fallback). Desktop mouse/space hold uses one 200 ms repeat timer; stops on release, blur, ink depletion, panel close or pen switch. Free notebook remains unchanged.

Book progression derives pending titles from reached lines of acquired books, adding title glyphs to the shared standard pen pool until unlocked. Random typing prompts include the pending titles. No new persisted fields.
