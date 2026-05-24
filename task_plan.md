# Task Plan: News Impact Module Optimization

## Goal
Optimize the news/impact module: unify sentiment analysis, replace fake impact prediction with real AI-driven analysis, fix UI hardcoding, add caching, and complete i18n.

## Branch
`feature/news` (from `main`)

## Current Phase
Complete

## Phases

### Phase 1: Unified Sentiment Service
Create `services/sentimentAnalysisService.ts` as single source of truth for all sentiment logic.

- [x] Create unified keyword dictionary with word-boundary matching (`\b` regex)
- [x] Implement weighted scoring: financial-significance weights per keyword
- [x] Handle negation patterns ("not strong", "failed to beat", "denies crash")
- [x] Handle degree modifiers ("slightly beat" vs "crushed estimates")
- [x] Export `analyzeSentiment(text)` returning `{ sentiment, score, matchedKeywords }`
- [x] Update `marketDataService.ts` to import from new service
- [x] Update `geminiService.ts` `predictNewsImpact` handler to use new service
- [x] Add unit tests for sentiment service (boundary matching, negation, degree modifiers)
- **Status:** complete

### Phase 2: Server-Side Impact Analysis
Move impact prediction from client-side keyword hack to server-side AI route.

- [x] Create `server/newsImpactService.js` — POST handler that calls AI model with structured prompt
- [x] Build structured prompt: headline, ticker, currentMove, sentiment pre-score, similar event search
- [x] Parse AI response into `NewsImpactAnalysis` shape with validation
- [x] Implement keyword-based fallback (reuse unified sentiment service) when AI unavailable
- [x] Add route `POST /api/academy/news-impact` in `server/index.js`
- [x] Create `services/newsImpactClient.ts` — thin HTTP client for the new endpoint
- [x] Update `NewsImpactView.tsx` to call server endpoint instead of creating temp Gemini session
- [x] Update `geminiService.ts` `predictNewsImpact` handler to call server endpoint
- [x] Add unit tests for server service (validation, fallback, response parsing)
- **Status:** complete

### Phase 3: Multi-Headline Aggregation
Enhance impact analysis to process all available headlines, not just `news[0]`.

- [x] Add `aggregateNewsSentiment(news: NewsItem[])` to sentiment service
- [x] Compute: aggregate score, dominant direction, headline count by sentiment, confidence spread
- [x] Define `NewsSentimentAggregate` type in `types.ts`
- [x] Update impact analysis to accept aggregate as input
- [x] Update `NewsImpactView` UI to show top-3 headlines with individual scores + aggregate view
- [x] Add unit tests for aggregation logic
- **Status:** complete

### Phase 4: UI Fixes & Dynamic Data
Replace all hardcoded visual elements with computed data.

- [x] Replace hardcoded sentiment velocity `[20,35,45,60,55,75,85,92]` with computed from news timeline
- [x] Fix impact gauge to derive marker positions from actual predictedMoveLow/High/currentMove values
- [x] Remove simulated headline `Math.random()` — use deterministic fallback based on ticker hash
- [x] Remove `console.warn`/`console.error` from `NewsImpactView.tsx`
- [x] Remove `console.log` from `geminiService.ts:321`
- **Status:** complete

### Phase 5: Client-Side Caching
Add memoization layer for verified news to prevent redundant fetch+transform.

- [x] Create simple TTL cache (e.g., `Map<ticker, { data, expiry }>`)
- [x] Wrap `fetchVerifiedStockNews()` with cache layer (5-min TTL, invalidate on ticker change)
- [x] Wrap `fetchStockNews()` with same cache (reuse server's 7-min TTL window)
- [x] Add cache invalidation on explicit user refresh
- [x] Add unit tests for cache behavior
- **Status:** complete

### Phase 6: i18n Completion
Move all hardcoded English strings to i18n keys.

- [x] Add ~15 new keys to `i18n.ts` under `news.*` and `impact.*` namespaces (both en/zh)
- [x] Update `NewsFeed.tsx`: "Market Intelligence", "Live Sentiment Feed", "Read"
- [x] Update `NewsImpactView.tsx`: "Breaking", "Price Impact Velocity", "Current", "Predicted", "Alpha Left", "Historical Patterns", "Sentiment Velocity", "News Break", "Now", empty state text
- [x] Verify no remaining hardcoded strings in news/impact components
- **Status:** complete

### Phase 7: Deduplication Improvement
Upgrade news dedup to be more accurate.

- [x] Add Jaccard similarity for title comparison (word overlap) alongside containment
- [x] Reduce false positives for short titles
- [x] Add source URL domain normalization before URL comparison
- [x] Update unit tests in existing test files
- **Status:** complete

### Phase 8: Integration Testing & Verification
End-to-end verification of all changes.

- [x] Run `npm run build` — verify no TypeScript errors
- [x] Run `npm run lint` — verify no lint errors
- [x] Run existing E2E tests (`e2e/report.spec.ts`)
- [x] Browser verification: load app, navigate to Impact view, trigger analysis
- [x] Verify chat `/news` and `/impact` paths compile with updated impact/news rendering
- [x] Verify report generation still includes verified news
- **Status:** complete

## Decisions Made
| Decision | Rationale |
|----------|-----------|
| Create new `sentimentAnalysisService.ts` rather than extending marketDataService | Single responsibility; marketDataService is already large |
| Server-side AI for impact prediction | Client-side Gemini session creation is wasteful; server has modelProviderService already |
| TTL cache over SWR library | No new dependency; simple Map-based cache sufficient for this use case |
| Jaccard similarity for dedup | Lightweight, no external dependency, significantly better than title containment |
| Phase ordering: sentiment → server AI → aggregation → UI → cache → i18n → dedup | Each phase builds on previous; UI fixes depend on new data; i18n is last sweep |

## Errors Encountered
| Error | Resolution |
|-------|------------|
| `e2e/news-impact-acceptance.spec.ts` initially matched the same headline in two places | Tightened the assertion to exact headline text in the aggregate list |
| `e2e/report.spec.ts` expected `localhost:5175` while the app server runs on `localhost:3000` | Used a temporary local proxy from 5175 to 3000 for verification |
