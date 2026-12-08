# Source layout · Beta 0.25.17

No build step. Classic scripts still have an explicit dependency order in index.html; bootstrap runs last. Do not reorder scripts independently.

| Area | Modules and ownership |
|---|---|
| Core | state.js: compatibility facade and live state; save-schema.js: versioned validation; save-recovery.js: validated replacement and archive; bootstrap.js: single startup; settings-audio.js: settings and audio |
| Gameplay | ink-rules.js / book-rules.js: explicit-state transactions; glyph-rules.js: shared glyph rewards and sampling; ballpoint.js, fountain.js, quill.js, brush.js, typewriter.js: five pen modes; pen-state-rules.js: DOM-free board lifecycle for fountain/quill/brush; other-pens.js: shared pen controller and view; economy-books.js: book/notebook view and orchestration |
| Furniture | features/furniture/catalog.js: stable definitions; stack-rules.js / container-rules.js: capacity and transfer rules; box-state.js: cardboard container transactions |
| World | room-state.js: transient room/input state; scene-furniture.js: one live collection per room; furniture.js: furniture instantiation and compatibility persistence; furniture-geometry.js: cached collision masks; surface-world.js / box-world.js: attachments and ground projections; deployment-world.js: staged placement; shop-world.js: scene switching and shop economy; assets.js / render.js: assets and cached room background; movement.js: movement loop |
| UI | pointer-sessions.js: pointer lifecycle and cancellation; controls.js: keyboard and joystick; dialogs.js: dialog navigation; box-inventory.js, surface-ui.js, deployment-ui.js, furniture-catalog.js: editor views |
| Tests | ink-shop-smoke.cjs / container-rules.cjs: Node regression; shop-browser.cjs: Chromium acceptance |

Future feature stubs grocery/catalog.js and social/service.js are not active. Preserve stable IDs, save keys, and all protected novel documents. New code should accept explicit state and return transaction results; never write progress from purely presentational functions. Legacy global wrappers remain during migration. Deployment and containers must validate before committing. No changes to existing prices or rewards are implied by refactoring.

Run `node tests/ink-shop-smoke.cjs` and the existing browser workflow. Run `node tests/notebook-transaction.cjs` and `node tests/pen-state-rules.cjs` for persistent notebook transactions and explicit pen board state. CI is not equivalent to device performance or mobile acceptance.

Art: src/data/art-manifest.js defines art-only paths, revisions, directions and pixel anchors; world/furniture-sprites.js composes sprite layers and falls back to procedural drawing. tools/validate-art.cjs validates manifest records; tools/convert-art.py produces non-destructive derivatives. Performance: core/performance-monitor.js is opt-in; tests/geometry-performance.cjs produces synthetic Node timings, not device FPS.

World performance: geometry caches layout records, spatial buckets, depth order and under-furniture relationships; movement queries swept regions then applies exact collision. The world loop runs RAF while moving/animated, otherwise a 100 ms legacy-state watchdog; hidden tabs suspend it. Asset cache has a 48 MiB estimated decoded budget, excluding currently pinned assets, and background canvases are explicitly released on replacement.

Native ES modules: `main.mjs` is the sole startup caller, imports the explicit-state GameStore, scene definitions, SceneManager, camera projection and renderer contract. Existing classic scripts remain as a compatibility adapter; load them before main.mjs. New modules should not reference global game data or DOM. Store commands validate before mutation; domain revisions are published on accepted commands, critical purchases use immediate persistence, and compound pen operations keep caller-owned saves. The Canvas backend still reads legacy drawing helpers; the renderer interface is a migration boundary, not a fully portable backend yet.
