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

## Alpha 0.3 — map interaction and interface
- One compact national header, three main management statistics, expandable ranking and orders, optional minimap, and no management overlays before founding a capital.
- Faster setup: map, nation, color, opponents and difficulty; all previous rules are under an optional advanced section.
- Absolute drag anchors, immediate cursor-centered wheel zoom, stable pinch anchors, and distinct drag/click thresholds; no action from middle-button navigation.
- Click own unoccupied land or right click / long-press for a contextual build menu. Click a building to inspect it. Click other territory to expand, or open diplomatic actions with right click / long-press.
- Show currently unlocked buildings in the build menu. Economy, government and technology are available in the management tabs. Construction placement returns to expansion mode.
- Array-based engine, geography, all existing rules, and v2 saves preserved. No new economic balance changes in this iteration.
- Cloudflare Pages: branch `main`, no build command, output directory `dist`.
- Tests: `node test/camera.test.mjs`, `node test/engine.test.mjs`.

## Alpha 0.4 — sustainable expansion
- Rebalanced linear revenue, administration, staple food production and maintenance; an emergency service reduction automatically restores a depleted treasury at reduced effectiveness.
- Neutral expansion uses limited reserves rather than directly spending treasury; disputes still need gold. The reserve slider now shows the actual allocation, respects a protected reserve, and recovers at a rate influenced by stability and development.
- Directional, compact territorial growth with local infill; parallel advances share one capped rate, and recent cells show a subtle frontier highlight. Completion/cancellation reasons are visible without opening a panel.
- Lowered visual noise, added contextual budget recovery and displayed the reserve recovery rate. Existing v2 saves and maps are retained.
- Bots use the same constraints, prioritize administrative capacity and food, and consider liquidity and relations before disputes, consolidate between claims, and avoid automatic disputes during the first 15 seconds. Incoming disputes are highlighted on the map.
- Regression suite: `node test/playability.test.mjs` (zero treasury, repeated expansion past 45 seconds on three maps, austerity, administration, reserve accounting and a five-minute 100-bot stress simulation with non-dispute pacts protecting the test nation).

## Alpha 0.5 — expanded atlas and navigation
- New games use a 3× denser grid per axis (approximately 9× playable area). The original Natural Earth 1:110m raster is resampled; this increases cell resolution, not geographic source detail. Existing games retain their original resolution.
- Expansion grows in broad contiguous frontier layers, scoped to the clicked landmass. Clicking a disconnected island no longer redirects an order to mainland neutral cells.
- Explicit Navigate mode (N) selects a coastal destination on a port-connected or capital-connected game board; a timed symbolic expedition consumes simulated gold and reserve. Treaties and changed destinations are respected.
- Political repaint uses dirty cells, compact run-length saves prevent large maps from exceeding ordinary browser storage limits, and old raw ownership-array saves are supported.
- Cartographic symbols, simplified management panels, responsive action controls, separate landing page and dedicated guide, FAQ, privacy, disclaimer and credits.
- `node test/world.test.mjs`: enlarged grid, Corsica, timed voyage and its saved state, pacts, legacy save, connected broad frontier, 100-rival enlarged-map load test.
- `dist/index.html` is the public start page; `dist/play.html` is the game. Existing localStorage key is unchanged.

## Alpha 0.6 — command interface, original identity and expanded atlas
- Original MAGNVS emblem, copper/petrol/ivory identity, locally hosted open-source display and UI fonts with licenses. Home preview is rendered from a deterministic simulation, not third-party game artwork. Atlas links preselect a region.
- Fifteen geographic boards. Nine additions are derived from the previously bundled Natural Earth 1:110m land masks; regional resampling increases gameplay cells, not detail of the underlying geographic data. Existing map IDs and dimensions are unchanged.
- Single source of permanent shortcuts: E expand, N navigate, C construct, D diplomacy, G government, F economy, T technology, V continuous neutral claim, M minimap, L layer, R ranking, H capital, 0 whole map, P menu, Space pause, ? help, Escape cancel. Arrow keys move the view. Buildings 1–8 and Shift+1–8 always retain the same assignments. B remains a legacy alias.
- Overview shows capital markers and readable nation labels; selected national borders, land and sea contrast improved. Choice, progress and keyboard assignments visible. Build menu shows locked structures and their eras.
- Optional sustained neutral claims replenish only from available reserves, stop at administrative overload on enlarged maps, never initiate disputes or maritime connections, and are saved/cancelled like ordinary orders. Default off. Fast/extended campaign rhythms now also affect expansion rates.
- Selective bitmap upload in dirty tiles, cached port and infrastructure links, a bounded grid cache, pre-rendered home preview. No external runtime dependencies or ads.
- Tests: `node test/alpha06.test.mjs` validates shortcut separation and all 16 fixed building assignments; 15 map starts and saves; continuous order reserve accounting, save and cancel.

## Alpha 0.7 — long campaigns and a cleaner, faster atlas
- The original board is scanned at start/load only to rebuild a compact typed-array frontier index. Territorial totals, centroids and frontier membership update as cells change, including loss and regional separation. Building placement uses a spatial bucket index. Treaty lookup is cached, and AI decisions are scheduled rather than retried every frame. Saved ownership stays compatible with v2.
- Dirty rectangles are uploaded instead of whole bitmap tiles; political map no longer draws long dashed expansion, commercial or road lines. Structures are culled by viewport and screen-density, names avoid collisions, unnamed cities have no map text, and the renderer limits idle redraws. Simulation work per display frame is bounded, autosaves are throttled and deferred until idle where supported.
- Regional state names and titles use a geographic inspiration roster; actual city names are used only near their approximate location, otherwise regional-inspired fictional toponyms or an unnamed city. Legacy numbered towns and generic rival identities migrate; explicit player renames are preserved. All generated states, borders, succession and chronicles are fictional.
- AI invests in administration, food, urban development, trade, healthcare, energy and infrastructure according to capacity and need; it can upgrade existing buildings rather than endlessly place new ones, and uses the same costs/reserves as players. Power is built in response to actual energy demand. Autonomous rivals can offer trade/non-dispute agreements to the player, who must explicitly respond. Open disputes suspend commercial agreements.
- Four national development programs (administration, supply, trade, welfare) have ten levels each, treasury- and infrastructure-based prerequisites, finite completion time, recurring maintenance, real effects and persistent records. Larger economies pay more. The Extended rhythm slows technology and programs and lengthens reigns. Game time displays hours after the first hour. No new required map overlays or actions.
- `node test/alpha07.test.mjs`: 100 unique geographic names, old save migration, full-index comparison, paid project and active-save round trip, incoming agreements, and five simulated hours on an enlarged Mediterranean board with twelve autonomous rivals and the player protected by non-dispute pacts. The accelerated endurance test uses one-second simulation steps; it is not a five-hour human playtest or a measurement of browser FPS. Previous regression tests cover 100-rival simulation, reserve conservation, Corsica, compact expansion, shortcuts and all 15 maps.

## Alpha 0.8 — responsive commands and city development
- A founding/capital focus zoom is based on actual cell screen size. Cursor previews use the same read-only order quote as the engine, distinguish unavailable actions, and show assigned reserve and neutral territory estimates. A brief marker acknowledges the chosen cell; no persistent expansion lines. Construction previews report real placement costs and reasons. A map click on neutral land can no longer be intercepted by a nearby own-building marker. Existing shortcuts are unchanged.
- Atlas colors, stylized terrain shading and coastal shallows derived from the land mask, neutral place labels, contrast, controls, typography and compact dock refined; includes touch-accessible minimap, economic ranking, city roles and era in the national header. No new permanent management overlay.
- Cities/capitals can specialize in commerce, agriculture, administration or science. Effects scale with upgrades, cost gold and upkeep, and are limited to one role per town with a 45-second reassignment cooldown. AI uses the same rules. Bilateral trade volume now depends on each partner's actual commerce capacity. Loan repayment details and the prior-game recovery slot are visible.
- Previous saves retain their cities as general-purpose unless specialized. A prior save is backed up when founding a replacement campaign. `node test/alpha08.test.mjs` validates exact quote and order accounting, city role cost and upgrades, role save roundtrip and bilateral trade.

## Alpha 0.9 — continuous frontier and atlas identity

- New campaigns start with continuous neutral expansion enabled. Click an unclaimed region on the same connected landmass to redirect its existing sustained frontier without spending another allocation. Disable Continuo (V) for independent, finite orders.
- Sustained neutral expansion pauses under administrative overload and releases committed reserves; it automatically resumes once pressure recovers. The on-map status explains the cause and opens direct Government construction. It never automatically initiates a dispute or voyage.
- Enlarged maps use a wider founding footprint and quicker early reserve recovery and neutral expansion for both sides, with the early bonus diminishing as territory grows. The previous save format remains unchanged.
- Redesigned homepage, interactive geographic atlas and documentation use Cormorant Garamond (SIL OFL, license in dist/assets), paper, ink and red clay; the game keeps its practical map-first layout.
- Regression: `node test/alpha09.test.mjs` checks redirect, reserve conservation, pause, persistence and construction-triggered resumption.

### 0.9.1 — dark atlas and progression

- Ink-blue dark homepage and game palette, no light page background. Founding camera shows more surrounding geography.
- On enlarged maps, urban development progresses with simulation time and depends on stability, food and investment; mature cities provide population, tax and administrative benefits. Upgrades add fresh capacity that matures over time.
- Roads, rail, granaries and supply-specialized cities improve reserve recovery with diminishing returns; upgraded ports shorten voyage duration. Initial government capacity allows room for expansion before infrastructure is necessary. Bots share those rules.
