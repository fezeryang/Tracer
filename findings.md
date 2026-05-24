# Findings: News/Impact Module Optimization

## Research Date: 2026-05-24

## Current Architecture

### File Inventory (News/Impact)

**Services (client):**
- `services/marketDataService.ts` — `analyzeSentiment()` (line 144), `fetchStockNews()` (line 167)
- `services/newsVerificationService.ts` — Source tiering, confidence scoring, dedup, verification
- `services/sourceTrustService.ts` — 4-dimensional trust scoring
- `services/geminiService.ts` — `predictNewsImpact` tool declaration (line 104), keyword-based handler (line 320)

**Server:**
- `server/index.js:584` — `GET /api/news/:ticker` — Proxies to Finnhub/Polygon/Yahoo with 7-min TTL cache

**UI Components:**
- `components/NewsImpactView.tsx` — Standalone impact analysis page (~297 lines)
- `components/NewsFeed.tsx` — Sentiment feed card (~82 lines)
- `components/VerifiedNewsPanel.tsx` — Verified news grid (~133 lines)
- `components/SourceTrustCenter.tsx` — Source trust composite panel
- `components/ReportView.tsx` — Full report with news section
- `components/ReportEvidencePanel.tsx` — Evidence layer with SentimentDonut
- `components/charts/SentimentDonut.tsx` — Sentiment distribution pie chart

**Chat Integration:**
- `components/chat/ChatMessageRenderer.tsx` — Renders `message.news` via `<NewsFeed>`
- `components/chat/ActionButtonRow.tsx` — "Analyze News Impact" action button
- `services/chatCommandRegistry.ts` — `/news`, `/impact`, `/verified-news` commands
- `services/chatIntentRouter.ts` — Intent routing for news/impact/verified_news

**Types (`types.ts`):**
- `NewsItem` (line 101) — Raw news with sentiment
- `VerifiedNewsItem` (line 119) — Enriched with tier/confidence
- `NewsImpactAnalysis` (line 320) — Impact prediction result
- `HistoricalEvent` (line 312) — Similar historical event
- `NewsVerificationSummary` (line 165) — Aggregate verification

---

## Critical Issues Found

### Issue 1: Duplicate & Divergent Sentiment Logic

Two separate keyword lists exist:

**`marketDataService.ts:147-148`** (used for news items): 18 positive / 18 negative words
**`geminiService.ts:326-327`** (used for impact prediction): 12 positive / 12 negative words

Problems:
- No word boundary matching: "bull" matches "bulletin", "buy" matches "buyer's remorse"
- Different thresholds and normalization schemes
- No financial context awareness

### Issue 2: Impact Prediction is Fake

`geminiService.ts:320-381` — The `predictNewsImpact` handler:
- Confidence always hardcoded to `78`
- Similar events always hardcoded: "Q3 Earnings Report" (90%) and "Strategic Announcement" (75%)
- Predicted move is `currentMove ± 1.5~5.0` fixed offset
- Creates a temporary Gemini session but the handler never uses AI reasoning

### Issue 3: NewsImpactView UI Problems

- Sentiment velocity chart: hardcoded `[20, 35, 45, 60, 55, 75, 85, 92]`
- Impact gauge markers at fixed CSS positions (30%, 70%) not from actual values
- Only analyzes the first news item
- Simulated headlines use `Math.random()` — non-deterministic
- `console.warn`/`console.error` left in production code

### Issue 4: Deduplication Too Simple

`newsVerificationService.ts:130-135`:
- Title containment only (>= 20 chars) — false positive risk
- O(n²) complexity

### Issue 5: No Client-Side Caching

- `fetchVerifiedStockNews()` called independently by 4+ callers
- Each call fetches + transforms fully

### Issue 6: Hardcoded English Strings

`NewsFeed.tsx` and `NewsImpactView.tsx` have ~15 hardcoded English strings not in i18n.

---

## Technical Decisions

| Decision | Rationale |
|----------|-----------|
| Create unified `sentimentAnalysisService.ts` | Eliminates duplicate keyword logic, single source of truth |
| Move impact prediction to server-side AI route | Gemini function handler currently does keyword matching, not AI reasoning; server can call AI model with proper prompt |
| Build real multi-headline aggregation | Only analyzing news[0] wastes 80%+ of available data |
| Replace hardcoded sentiment velocity with computed data | Currently cosmetic, should reflect actual sentiment over time |
| Add client-side memoization for verified news | Simple TTL cache avoids redundant fetch+transform |

## Issues Encountered

| Issue | Resolution |
|-------|------------|
| None yet | - |

## Resources

- Existing `i18n.ts` has `news.*` and `impact.*` key namespaces (~30 keys)
- Server already has `modelProviderService.js` for AI routing
- Types already defined in `types.ts`, no schema changes needed for Phase 1-2
