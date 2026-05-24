# Progress Log

## 2026-05-16
- Started Academy complete learning upgrade implementation.
- Created isolated planning files instead of overwriting the completed 2026-05-15 Academy i18n plan.
- Confirmed current working tree already includes Academy component split/i18n changes that must be preserved.
- Added TDD coverage for curriculum, progress, and server Tutor contracts.
- Implemented curriculum, local progress, shared Academy types, server Tutor service, and `/api/academy/tutor`.
- Focused tests passed: `npx vitest run services/__tests__/academyCurriculum.test.ts services/__tests__/academyProgressService.test.ts server/__tests__/academyTutorService.test.ts`.
- Completed Academy workspace integration: English Academy i18n keys, server-backed game debrief, and lesson snapshot wiring for pricing/surface/lab tools.
- Verification passed:
  - `npm run lint`
  - `npx vitest run services/__tests__/academyCurriculum.test.ts services/__tests__/academyProgressService.test.ts server/__tests__/academyTutorService.test.ts`
  - `npm run test`
  - `npm run build`
- Build still reports a pre-existing large bundle warning for `dist/assets/index-*.js`, but production build succeeds.
- Continuation pass:
  - Tightened Academy Tutor fallback pass threshold to 70 so feedback matches lesson completion semantics.
  - Exercise submissions now record failed attempts and misconceptions instead of only persisting passed lessons.
  - Moved remaining Academy-visible labels for path, game direction tags, and day suffixes into `i18n.ts`.
  - Added focused coverage for fallback threshold and low-score progress attempts.
  - Re-verified `npm run lint`, focused Academy tests, `npm run test`, `npm run build`, and `git diff --check`.
  - Restarted `npm run dev` on `http://localhost:3000`.
  - Playwright smoke passed on desktop 1440x1000 and mobile 390x844 for Academy navigation; no console errors or horizontal overflow detected.

## Errors
| Error | Resolution |
|-------|------------|
| Initial hardcoded-text `rg` command had a malformed regex | Re-ran a targeted literal search for the remaining visible strings. |
| Focused Tutor test still expected a 60-point fallback pass after the implementation moved to 70 | Updated the sample answer to include all expected concepts and added a separate under-threshold assertion. |
| First Playwright smoke was blocked by the login overlay | Seeded the existing `nux-session` localStorage shape before navigation and reran desktop/mobile smoke successfully. |

## 2026-05-16 Agentic Expansion Continuation
- User requested execution of a deeper Academy expansion: all teaching content and chart units should become detailed interactive modules with realistic market feel, Remotion teaching media, and embedded Agent behavior.
- Re-read active Academy planning files and confirmed the existing plan is complete through Phase 6.
- Added Phase 7 through Phase 13 to the active Academy plan instead of creating a duplicate planning surface.
- Current execution focus: Phase 7 foundation, then Phase 8 server Agent contract.
- Added TDD coverage for richer curriculum manifests, Academy runtime sanitizer, Remotion registry, and server Academy Agent service.
- Implemented richer lesson manifests in `academyCurriculumService`.
- Added `academyRuntimeService` for event creation, snapshot sanitization, recent event trimming, and sensitive field scrubbing.
- Added `academyAgentService`, `academyAgentService.d.ts`, and `POST /api/academy/agent`.
- Added `academyAgentClient` and integrated Teaching Agent guidance into the Academy Tutor panel.
- Added confirmable demo-action application for safe UI teaching actions and runtime event logging for applied demos.
- Instrumented Pricing, Surface, StrategyBuilder/Lab, and OptionsRunnerGame to emit structured Academy interaction events.
- Installed `@remotion/player` and `remotion`.
- Added Remotion Academy composition, Remotion root, lesson prop registry, and embedded Player in Academy lessons.
- Focused Academy tests passed: curriculum, runtime service, Remotion registry, and server Agent service.
- Verification passed: `npm run lint`, `npm run test` with 35 files and 246 tests, and `npm run build`.
- `npm audit` reports 22 vulnerabilities; no automatic fix was applied because force-fix includes breaking dependency changes.
- Restarted local dev server on `http://localhost:3000`.
- Playwright smoke passed on desktop 1440x1000 and mobile 390x844: Academy loads, Remotion content is present, Teaching Agent returns guidance, no console errors, no horizontal overflow.
- Final cleanup passed: `git diff --check` and a final `npm run lint`.
- Continued Phase 10/11 after user requested continuation.
- Added tests requiring every Academy lesson to have a visible interactive task, checklist keys, and Agent focus key in both languages.
- Added `buildPayoffChartData` coverage so payoff points are agent-readable with price, expiry P/L, and current P/L.
- Implemented payoff chart hover/click event emission and selected-point reference line.
- Added visible Academy data-mode labels and per-lesson interactive task/checklist/Agent focus UI.
- Added 10 lesson-module i18n entries in Chinese and English.
- Re-verified focused curriculum/payoff tests, `npm run lint`, `npm run test` with 36 files and 247 tests, `npm run build`, desktop/mobile Playwright smoke, and `git diff --check`.

## 2026-05-16 Contract-First Continuation
- User requested continuation with `planning-with-files`, specifically to add acceptance and type tests before changing course modules, Agent, Remotion, and interaction events.
- Restored `.planning/2026-05-16-academy-learning-upgrade/` context. Existing plan was complete through Phase 13.
- Added Phase 14 through Phase 17 to keep the continuation in the same Academy planning surface.
- Current execution focus: Phase 14 acceptance and type contract tests.
- Added RED tests for Academy E2E acceptance, cross-layer TypeScript contracts, curriculum manifest fields, runtime chart-point promotion, Remotion context props, and Agent manifest fallback.
- RED verification confirmed expected failures:
  - Focused Vitest fails because `remotionScene`, `acceptanceCriteria`, selected chart point promotion, and manifest-driven Agent fallback are not implemented yet.
  - `npm run lint` fails on the same missing type contracts plus new `remotion_scene_viewed` / `remotion` source types.
- Implemented Phase 15 and Phase 16:
  - Added typed Academy acceptance criteria, Remotion scene metadata, `remotion_scene_viewed` event type, and `remotion` event source.
  - Course manifests now generate four required acceptance criteria per lesson.
  - Academy Agent requests now include the active lesson manifest.
  - Server Agent fallback now prefers request manifest concepts, objectives, demo actions, and reports missing acceptance events.
  - Runtime snapshot sanitizer promotes latest chart hover/click point metadata into `selectedChartPoint`.
  - Remotion props now include active concept, latest event, selected point label, interaction count, and localized acceptance text.
  - Embedded Remotion player emits `remotion_scene_viewed` when the lesson scene is viewed.
- Focused Academy contract tests passed: curriculum, runtime, Remotion registry, type contracts, and server Agent service.
- `npm run lint` passed after fixing the runtime service type import.
- Full verification passed:
  - `npm run test` with 37 files and 250 tests.
  - `npm run build`; production build succeeds and still reports the existing large bundle warning for the main Vite chunk.
  - `npx playwright test e2e/academy-learning-acceptance.spec.ts --project=chromium`.
- `git diff --check` passed.
- Note: Playwright regenerated tracked report artifacts under `artifacts/`; source changes are otherwise limited to the Academy continuation work.
