# Findings: Academy 完整教学学院升级

## Starting Context
- Existing active plan `2026-05-15-academy-optimization-i18n-curriculum` completed Academy i18n and component splitting.
- Current working tree already contains Academy-related uncommitted changes: `EducationView.tsx`, `OptionsRunnerGame.tsx`, `StrategySimulator.tsx`, `i18n.ts`, and new `components/academy/*` files.
- The current Academy shape is tab-driven: Playbook, Lab, Game, Pricing, Surface.
- The desired v1 is personal self-study with a learning path workspace, server-backed AI Tutor, structured exercises, and local progress.

## Current Technical Boundaries
- Frontend uses Vite + React + TypeScript.
- Server is Express in `server/index.js`.
- Existing server chat provider layer is in `server/modelProviderService.js` and safety filtering in `server/modelSafetyService.js`.
- Tests use Vitest.
- No React Testing Library dependency is present, so UI verification should favor pure unit tests plus Playwright smoke if needed.

## Product Decisions
- No teacher mode, no classroom mode, no account system, no database persistence in v1.
- Course scope is options core: basics, Greeks, pricing, volatility surface, strategy lab, scenario practice.
- UI should remain a quiet, dense NUX terminal-style workspace.
- New continuation scope is full agentic Academy expansion, not just static course copy.
- User selected one-shot full-scope planning, real-first data with simulation fallback, and confirmable Agent demo actions.
- Agent must be embedded in the lesson workflow and observe user operations; it should not remain a simple Q&A chatbot.

## Implementation Findings
- Added `services/academyTypes.ts`, `services/academyCurriculumService.ts`, and `services/academyProgressService.ts`.
- Added `server/academyTutorService.js` and wired `POST /api/academy/tutor`.
- Focused red tests initially failed because modules did not exist; after implementation, 10 focused tests passed.
- Academy now uses a lesson-driven workspace instead of the old tab-first flow in `EducationView.tsx`.
- Pricing, surface, and lab tools now feed current learner state back into Academy Tutor snapshots.
- The CPI replay game no longer uses the frontend Gemini session directly for coaching; it now requests structured teaching feedback from `/api/academy/tutor`.
- Added i18n coverage assertions so curriculum/module/lesson/exercise keys resolve in both `zh` and `en`.
- Continuation review found a progress consistency issue: Tutor fallback had a 60-point pass threshold while lesson completion uses 70. The fallback and UI progress recording now use consistent completion semantics.
- Low-score exercise attempts are now persisted so `mistakePatterns` can support later错因复习 behavior.
- Desktop and mobile Academy smoke tests confirmed the new collapsible app shell can reach the Academy workspace without console errors or horizontal overflow.

## 2026-05-16 Agentic Expansion Findings
- The active planning directory already matches the Academy work: `.planning/2026-05-16-academy-learning-upgrade/`.
- Current Academy lessons are typed in `services/academyCurriculumService.ts` as 10 lessons across 6 modules.
- Current `AcademyLesson` only maps each lesson to broad tools (`playbook`, `pricing`, `surface`, `lab`, `game`), so it needs a richer manifest for per-lesson modules.
- Current Tutor endpoint `/api/academy/tutor` is score/feedback oriented; the Agent expansion needs a separate process-guidance endpoint.
- Current snapshot type covers pricing/surface/lab/game end state but does not capture event streams, chart selection, hover/click state, data mode, or demo actions.
- Existing no-key fallback and server provider routing patterns in `academyTutorService.js` can be reused for the Agent service.
- Added Academy runtime event and snapshot sanitizer. It strips secret-like fields such as token, apiKey, authorization, cookie, raw provider response, response body, and stack.
- Every current lesson now carries a richer manifest: concepts, interactive blocks, data policy, Agent plan, assessment rubric, Remotion composition ID, and demo actions.
- Added `/api/academy/agent`; it returns observations, diagnosis, next teaching move, optional whitelisted demo action, safety notes, model route, and warnings.
- Agent demo actions are white-listed to teaching UI actions only: pricing params, option type selection, chart highlight, strategy leg addition, game speed, and lesson open.
- Frontend Academy Tutor panel now includes a Teaching Agent section that can observe the current runtime snapshot and render structured guidance.
- Pricing, Surface, StrategyBuilder, and OptionsRunnerGame now emit structured interaction events into the Academy runtime.
- Added Remotion dependencies `@remotion/player` and `remotion`, plus an Academy lesson composition and embedded Player.
- Build warning: Remotion Player increases the main Vite bundle; production build passes but code-splitting should be considered later.
- `npm audit` after dependency install reports 22 findings: 6 low, 9 moderate, 6 high, 1 critical. The critical finding is in `protobufjs`; `npm audit fix --force` would introduce breaking changes such as `sqlite3@6.0.1`, so it was not run automatically.
- Desktop and mobile Playwright smoke confirmed Academy navigation, Remotion teaching content, Teaching Agent guidance, no console errors, and no horizontal overflow.
- Phase 10 continuation added payoff chart `chart_hovered`/`chart_clicked` event emission with selected payoff point metadata for Agent context.
- Payoff charts now display a data-mode label where they are embedded in Academy strategy modules.
- Phase 11 added visible per-lesson interactive task copy, checklist items, and Agent focus text for all 10 current Academy lessons.
- AcademyWorkspace now shows `Interactive Task` and `Data Mode` immediately under the lesson objectives, before the Remotion teaching layer.
- Final continuation verification passed: focused curriculum/payoff tests, `npm run lint`, full Vitest suite, production build, desktop/mobile Playwright smoke, and `git diff --check`.

## 2026-05-16 Contract-First Continuation Findings
- No dedicated Academy Playwright acceptance spec exists yet; prior browser QA was run as smoke scripts and comprehensive navigation specs only mention Academy generically.
- Current TypeScript tests cover curriculum, runtime sanitizer, Remotion prop JSON safety, and server Agent fallback, but they do not yet enforce a cross-layer contract tying lesson manifests to Agent requests, Remotion scenes, and required interaction events.
- `academyAgentService.js` currently uses duplicated `LESSON_AGENT_RULES`; this can drift from the frontend `AcademyLesson.manifest` data.
- `AcademyRuntimeSnapshot.selectedChartPoint` exists in the type and sanitizer, but `AcademyWorkspace` does not currently promote chart hover/click metadata into the live runtime snapshot.
- `RemotionLessonPlayer` renders lesson animation props, but it does not emit a runtime event when a Remotion scene is viewed, and Remotion props do not include latest event or acceptance criteria context.
- The continuation closed these gaps: lesson manifests now carry acceptance criteria and Remotion scene metadata; Agent requests include the manifest; Agent fallback uses manifest-driven concepts/objectives/demo actions; chart point metadata is promoted into runtime context; Remotion props include active concept, latest event, selected point label, interaction count, and localized acceptance text.
- Academy acceptance E2E now verifies lesson navigation, Remotion context visibility, manifest-bearing Agent request payloads, recent interaction events, and confirmable Agent demo action application.
