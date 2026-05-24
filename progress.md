# Progress Log

## Session: 2026-05-24

### Current Status
- **Phase:** Implementation and verification complete
- **Branch:** feature/news

### Actions Taken
- Added unified client sentiment analysis with word-boundary matching, weighted financial keywords, negation handling, degree modifiers, and aggregate headline scoring.
- Rewired stock news and chat impact analysis to use the unified sentiment service.
- Added server-side news impact route with DeepSeek JSON analysis, validated normalization, and deterministic local fallback.
- Updated the Impact view to analyze all available headlines, call the server route, render top headlines, compute sentiment velocity from news, and derive gauge marker positions from actual move data.
- Added TTL caching for stock news and verified news with explicit force-refresh support.
- Completed news/impact i18n keys for English and Chinese UI copy.
- Improved verified news deduplication with Jaccard title similarity and normalized URL-domain/path matching.
- Added unit tests for sentiment analysis, aggregation, server fallback/normalization, cache behavior, and deduplication.
- Added Playwright acceptance coverage for server-backed news impact analysis and aggregate headlines.

### Test Results
| Test | Result | Notes |
|------|--------|-------|
| `npm run test` | PASS | 7 files, 49 tests |
| `npm run lint` | PASS | `tsc --noEmit` |
| `npm run build` | PASS | Vite large chunk warning only |
| `npx playwright test e2e/news-impact-acceptance.spec.ts` | PASS | 1 test |
| `npx playwright test e2e/report.spec.ts` | PASS | 9 tests; required temporary local proxy `5175 -> 3000` because Playwright config baseURL is 5175 while app server uses 3000 |

### Notes
- `report.spec.ts` fails with `ERR_CONNECTION_REFUSED` unless a service is available at port 5175 or a proxy forwards 5175 to the app server on 3000.
- Running the server touched the local `volt_local.db` runtime database.
