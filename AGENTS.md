# MAGNVS — Shared development charter
Owner and final design authority: Yzzy. All agents must read this file before changing code.
## Workflow
main is production; magnvs-rebuild is the previous reconstruction baseline. develop is integration. Work only on dev/chatgpt or dev/gemini respectively. Synchronize from develop before each task; submit a pull request to develop, never directly to main. Do not overwrite another agent's work, force push, or merge unresolved conflicts. One assigned task per session. Record changes, tests, known defects and next steps in PR. Owner approves releases. Never expose credentials. Branch rules are procedural until enforced by repository settings.
## Product
Free solo browser strategy against competent bots. Relaxing, map-first, intuitive, deep without overwhelming menus. Dark distinctive cartographic aesthetic; no generic dashboard, no white theme, no religious crosses on hospitals, no human/animal illustrations. No interest-bearing loans, gambling, arbitrary confiscation or disputed fiscal mechanics; review existing tax slider and replace with legitimate public revenue and spending choices. No monetization until quality is proven. Respect all asset and code licenses.
## Roadmap and acceptance gates
1. Expansion, camera, controls and feel: contiguous visible growth, intuitive click/drag/zoom, responsive feedback, no compulsory keyboard shortcuts, meaningful reserve recovery. Test actual browser play.
2. Visual identity and map selection: dark coherent original design, readable geography, preview maps, responsive layouts. Avoid unnecessary decoration.
3. Cities and infrastructure: visible urban growth, actual connected roads and rails, meaningful economic effects, historically coherent unlocks, slow comprehensible progression.
4. Armies and battles: recruitment, abstract composition choices, live battle view and meaningful decisions without excessive micromanagement.
5. Economy, diplomacy and historical progression: viable peaceful small states, interest-free loans, trade, stability, competent bots under same rules.
6. Performance, balance, release: automated regression tests, save compatibility, browser and mobile tests, long simulations and human playtesting. No claims of tests not actually run.
## Baseline and immediate assignments
Reconstruction baseline magnvs-rebuild, campaign-3. Existing preview has cities, routes, slower eras, basic battle view and recruitment. Prior reports indicate nine automated tests and one-hour simulation; reverify before release. Not a finished game. Known gaps: battle depth, multi-hour human balance, mobile verification, fiscal policy mismatch, visual quality and gameplay feel. No new features until phase 1 passes owner playtest.
ChatGPT: phase 1 engine and interaction (engine.js, campaign.js, camera.js, relevant tests).
Gemini: audit visual identity and map selection; work on campaign.css, campaign-home.js, index.html and original visual assets only. Coordinate before touching shared files. No changes to engine or campaign.js during phase 1.
## Definition of done
Small focused diff, documented rationale, relevant automated tests, browser verification where applicable, no regressions or license violations. Report blockers honestly. Do not publish production without owner approval.
