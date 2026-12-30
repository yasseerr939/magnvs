# MAGNVS — alpha

Independent original single-player territorial strategy game in real time, with an original canvas pixel map, Spanish UI, and public-domain Natural Earth coastline geography. No OpenFront code, art or levels. No network backend, music or external runtime dependencies.

## Run
Serve the static dist directory using the configured Sites hosting or a static HTTP server. Run engine tests: node test/engine.test.mjs.

## Systems
- Six real-geography map extents, pixel territory, 4–100 autonomous rivals, player-click expansion, indirect abstract territorial contests.
- Limited reserves, simulated population, administrative load, food, tax, investment, autonomy, destabilization and territorial separation.
- 16 placeable structures with original pixel sprites and upgrade levels, including cities, ports, farms, markets and government centers.
- Simulated trade, no-interest game loans, resource market, treaty negotiation via fixed actions and keyword-based conversational interface.
- Seven technology eras, optional succession, difficulty and game rules, local save/import/export.
- Map data: Natural Earth 1:110m land (public domain); terrain, resources and state identities are stylized fictional game data, not accurate natural-resource or historical layers.

Prototype: balance, economic detail and bots need extended human playtesting. No live multiplayer, real-world tactical system, or LLM-powered diplomacy.

## Alpha 0.2
- Smooth cursor-anchored zoom, immediate drag, pinch gestures, keyboard navigation, interactive minimap and capital focus.
- Up to four parallel player expansion orders; a repeat click near an order allocates additional reserve. Cancel individually or together. Reserve accounting prevents double allocation.
- Faster pixel expansion, improved atlas coloration and colored borders, dynamic map labels, persistent quick-build shortcuts.
- Prior version 2 game saves are migrated on load; test camera geometry with node test/camera.test.mjs.
