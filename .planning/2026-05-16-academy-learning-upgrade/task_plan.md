# Task Plan: Academy 完整教学学院升级

## Goal
将 Academy 从策略说明和可视化工具集合升级为个人自学可用的完整教学学院：学习路径工作台、交互练习、AI Tutor、结构化反馈、本地学习进度和错因复习。

## Current Phase
Phase 17 complete

## Constraints
- v1 只做个人自学，不做教师后台、账号、班级、多人课堂或数据库持久化。
- AI Tutor 必须走服务端模型路由和安全过滤，不从 Academy 前端直连 Gemini。
- 学习进度使用本地 localStorage，不能保存 API key、token、cookie、原始 provider response 或完整外部 payload。
- 保持 NUX 深色金融终端风格，不恢复可见 VOLT 品牌。
- 所有用户可见新增文案进入 `i18n.ts`，中英同步。
- 新增 Agent 是教学 Agent，不是交易 Agent；不得提交真实交易、不得自动选择真实仓位、不得给出交易指令。
- 真实市场体验采用“真实优先 + 明确标记的模拟/历史回退”，无 API key 时不能阻断学习。
- Agent 可代操作演示必须用户确认，且只能执行白名单教学 UI 动作。

## Phases

### Phase 1: Planning files and baseline tests
- [x] Create isolated planning files under `.planning/2026-05-16-academy-learning-upgrade/`
- [x] Add focused tests for curriculum, progress, and Tutor service contracts
- [x] Record current repo findings before implementation
- **Status:** complete

### Phase 2: Curriculum and progress data layer
- [x] Add typed Academy curriculum with modules, lessons, exercises, objectives, and tool mapping
- [x] Add localStorage-backed progress service with safe parse, reset, lesson completion, and mastery updates
- [x] Add frontend Tutor client and shared Academy types
- **Status:** complete

### Phase 3: Server AI Tutor endpoint
- [x] Add server Tutor service with request validation, snapshot sanitization, no-key fallback, provider routing, and safety filtering
- [x] Wire `POST /api/academy/tutor` in Express
- [x] Cover invalid input, fallback, provider success, and secret scrubbing
- **Status:** complete

### Phase 4: Academy learning workspace UI
- [x] Replace tab-first Academy with learning path workspace: left curriculum, center interactive lesson, right Tutor panel
- [x] Reuse existing Playbook, Lab, Pricing, Surface, and Game modules through lesson-driven rendering
- [x] Add exercise submission, scoring, completion state, progress reset, and next-lesson navigation
- **Status:** complete

### Phase 5: Module teaching integration
- [x] Surface lesson snapshots from Pricing, Lab, Surface, and Game contexts
- [x] Convert Game AI coach to service-backed structured Tutor feedback
- [x] Avoid trading directive copy in educational flows
- **Status:** complete

### Phase 6: Verification and polish
- [x] Run focused tests
- [x] Run `npm run lint`
- [x] Run `npm run test`
- [x] Run `npm run build`
- [x] Update progress and findings with final status
- [x] Continuation review: align Tutor pass threshold, persist failed attempts, remove remaining Academy inline labels, and smoke-test desktop/mobile Academy navigation
- **Status:** complete

### Phase 7: Agentic curriculum contract and runtime foundation
- [x] Extend Academy lesson data into a richer manifest with concepts, interactive blocks, data policy, Agent objectives, demo actions, and Remotion composition IDs.
- [x] Add runtime snapshot and interaction event types for chart clicks, slider changes, contract loads, strategy leg changes, game trades, answer submissions, and Agent demo application.
- [x] Add safe event/snapshot utilities with secret-like field scrubbing and size limits.
- [x] Add unit tests before implementation.
- **Status:** complete

### Phase 8: Academy Agent service contract
- [x] Add `POST /api/academy/agent` backed by a server-side service, distinct from `/api/academy/tutor`.
- [x] Return structured observations, diagnosis, next teaching move, optional demo action, and safety notes.
- [x] Provide deterministic no-key fallback based on lesson manifest, recent events, and runtime snapshot.
- [x] Reject or strip non-whitelisted demo actions and all sensitive snapshot fields.
- **Status:** complete

### Phase 9: Agent UI integration and confirmable demo actions
- [x] Add frontend Academy Agent client.
- [x] Add a lesson-side Agent panel state that can request guidance from current runtime snapshot.
- [x] Add a demo action executor that only applies whitelisted UI teaching actions after user confirmation.
- [x] Record `agent_demo_applied` events after successful demo execution.
- **Status:** complete

### Phase 10: Interactive chart instrumentation
- [x] Instrument pricing, surface, lab, and scenario game interactions so each emits structured events and readable chart snapshots.
- [x] Instrument payoff chart point click/hover details and visible data-mode labels.
- [x] Add real/fallback/simulation data-mode labels to relevant snapshots and UI.
- [x] Preserve current visual style and avoid blocking no-key learning.
- **Status:** complete

### Phase 11: Full lesson module expansion
- [x] Expand all 10 current lessons into independent modules with a task, interaction checklist, Agent observation focus, demo action, assessment rubric, and data policy.
- [x] Keep existing IDs stable: `options-premium-basics`, `moneyness-breakeven`, `delta-direction`, `theta-time-decay`, `vega-volatility`, `black-scholes-intuition`, `surface-skew-term`, `long-call-put`, `vertical-spread-risk`, `scenario-cpi-reversal`.
- **Status:** complete

### Phase 12: Remotion teaching layer
- [x] Add Remotion dependencies and an Academy composition registry.
- [x] Embed lesson-linked Remotion animations in the Academy workspace.
- [x] Sync key composition props from current lesson/runtime parameters.
- [x] Keep first version as embedded teaching animation only; no video export/render server requirement.
- **Status:** complete

### Phase 13: Verification and browser QA
- [x] Run focused Academy unit/server tests.
- [x] Run `npm run lint`, `npm run test`, and `npm run build`.
- [x] Run Academy desktop/mobile Playwright smoke covering navigation, Agent guidance, fallback data labels, and Remotion nonblank render.
- **Status:** complete

### Phase 14: Acceptance and type contract tests
- [x] Add Academy E2E acceptance coverage for lesson navigation, Remotion context, Agent manifest guidance, and confirmable demo actions.
- [x] Add TypeScript contract coverage that locks curriculum, Agent, Remotion, and interaction event shapes together.
- [x] Run the new focused tests in RED state before implementation.
- **Status:** complete

### Phase 15: Course manifest and Agent contract alignment
- [x] Extend lesson manifests with typed acceptance criteria and Remotion scene metadata.
- [x] Send the active lesson manifest to the Academy Agent request.
- [x] Make server Agent fallback prefer the request manifest instead of duplicated lesson rules.
- **Status:** complete

### Phase 16: Remotion and interaction event runtime context
- [x] Extend Remotion lesson props with active concept, latest event, selected chart point, interaction count, and acceptance criteria.
- [x] Emit Remotion scene events from the embedded lesson player.
- [x] Promote chart interaction metadata into the runtime snapshot for Agent and Remotion context.
- **Status:** complete

### Phase 17: Verification and browser QA
- [x] Run focused Academy tests.
- [x] Run `npm run lint`.
- [x] Run `npm run test`.
- [x] Run `npm run build`.
- [x] Run the Academy Playwright acceptance smoke.
- [x] Update planning files with final status and any residual risks.
- **Status:** complete

## Decisions
| Decision | Rationale |
|----------|-----------|
| New plan directory instead of reusing 2026-05-15 plan | The old plan covered i18n/component split and is complete; this is a larger product capability. |
| Personal self-study only | User confirmed no teacher/classroom/multi-user scope for v1. |
| Server AI + local progress | Balances security and product value without adding auth/database scope. |
| Learning workspace layout | Better supports a teaching loop than five disconnected tabs. |
| Failed attempts are saved locally | Enables错因复习 without adding database or account scope. |
| Continue in existing Academy plan directory | The active plan already owns the Academy learning upgrade; new work is a continuation rather than a separate Chat rollout. |
| Agent can demo but not trade | Matches user preference for active teaching while preserving the educational safety boundary. |
| Real-first with simulation fallback | Keeps market realism when credentials are available and keeps no-key learning usable. |
| Continue with contract-first Agent/Remotion/event alignment | User requested acceptance and type tests before changing course modules, Agent, Remotion, and interaction events. |

## Errors Encountered
| Error | Attempt | Resolution |
|-------|---------|------------|
| Malformed hardcoded-text search regex | Continuation review | Replaced with targeted literal search. |
| Old Tutor test assertion expected 60-point pass | Focused verification | Updated test fixture and added explicit below-threshold coverage. |
| Login overlay blocked first Playwright smoke | Desktop UI verification | Seeded existing local session shape and reran desktop/mobile smoke successfully. |
| TDD red run failed on missing `academyRuntimeService` and `academyAgentService` | Phase 7/8 | Added runtime sanitizer, server Agent service, route, and focused tests. |
| Agent safety-note test expected lowercase `educational` | Phase 8 focused verification | Changed Agent fallback note to match existing Tutor wording style. |
| First Academy Agent browser smoke did not detect Agent/Remotion text | Phase 13 smoke | Fixed smoke assertions for uppercase rendered text and cleared persisted Academy layout state. |
| Agent guidance smoke initially waited only 2.5s while live provider route took longer | Phase 13 smoke | Re-ran with full client timeout window and confirmed `/api/academy/agent` response renders Diagnosis and Teaching Move. |
| New TypeScript contract tests failed on missing manifest/event fields | Phase 14 RED | Implemented typed acceptance criteria, Remotion scene metadata, `remotion_scene_viewed`, and `remotion` event source. |
| New runtime test failed because chart point metadata stayed only in events | Phase 14 RED | Runtime sanitizer now derives `selectedChartPoint` from latest chart hover/click metadata; workspace also stores selected chart point. |
| Agent manifest fallback test initially used server duplicate lesson rules | Phase 14 RED | Agent request and server fallback now consume request `lessonManifest` concepts, objectives, demo actions, and acceptance criteria. |
