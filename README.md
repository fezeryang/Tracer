<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# NUX AI Financial Research Terminal

**NUX 智能金融研究终端** — An AI-powered financial research terminal that combines real-time market data, intelligent chat, options analysis, macro dashboards, and an interactive learning academy into a single-page application.

> **Disclaimer:** 仅供学习研究使用，不构成投资建议。
> This tool is for educational and research purposes only. It does not constitute investment advice.

---

## Features

### Real-Time Market Data
- Multi-provider stock quotes (Alpaca, Polygon, Finnhub, Yahoo Finance)
- Company fundamentals, SEC EDGAR filings, and news aggregation
- Historical price data with charting

### AI-Powered Chat
- Google Gemini integration with function calling (quotes, fundamentals, news, strategy proposals)
- Server-side chat routing with intent classification
- Streaming SSE responses with rich render blocks (charts, tables, formulas, Mermaid diagrams)
- RAG (Retrieval-Augmented Generation) with in-memory vector store for context persistence
- Tool trace panel for transparency into AI reasoning steps

### Options Analysis
- Full options chain viewer with Black-Scholes pricing
- Strategy builder with payoff charts and Greeks visualization
- Volatility surface and 3D chain visualizer
- Options strategy simulator and runner game

### Macro Analysis
- Macro AI Panel with real-time economic indicators
- Macro calendar for tracking key economic events
- Macro dashboard with visual data summaries

### News & Sentiment
- Multi-source news feed with cross-verification
- News impact analysis with sentiment scoring
- Source trust center with credibility ratings
- Verified news panel with evidence tracing

### Backtesting
- Historical options strategy simulation
- Equity curves, trade logs, and P&L analysis
- Time machine for replaying past market events

### Academy (学院)
- Interactive learning workspace with curriculum-based courses
- Strategy playbook, options lab, volatility surface explorer, and trading games
- AI tutor and academy agent for guided learning
- Progress tracking across learning modules

### Paper Trading
- Alpaca paper trading integration
- Order placement, position tracking, and portfolio management

### Report Generation
- Comprehensive stock analysis reports with AI
- Evidence-backed research with source citations
- Report quality scoring and caching

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript, Vite |
| Backend | Express.js (API gateway) |
| AI | Google Gemini SDK (client-side + server-side routing) |
| Data | Alpaca, Polygon.io, Finnhub, Yahoo Finance, EIA, SEC EDGAR |
| Storage | SQLite (local), BigQuery (analytics) |
| Testing | Vitest (unit), Playwright (E2E) |

---

## Project Structure

```
volt/
├── components/
│   ├── academy/          # Academy workspace (courses, games, labs)
│   ├── chat/             # Chat UI (renderer, input, blocks, evidence)
│   ├── AdminDashboard.tsx
│   ├── AppShell.tsx       # Main layout shell
│   ├── BacktestView.tsx
│   ├── EducationView.tsx  # Academy entry point
│   ├── MacroAiPanel.tsx
│   ├── MacroCalendar.tsx
│   ├── MacroDashboard.tsx
│   ├── MacroView.tsx
│   ├── NewsImpactView.tsx
│   ├── OptionsChainView.tsx
│   ├── OverviewView.tsx
│   ├── ReportView.tsx
│   ├── TradingView.tsx
│   └── ...
├── services/
│   ├── geminiService.ts           # AI chat with function calling
│   ├── marketDataService.ts       # Market data client
│   ├── reportService.ts           # Report generation
│   ├── ragService.ts              # Vector store for RAG
│   ├── newsVerificationService.ts # News cross-verification
│   ├── sentimentAnalysisService.ts
│   ├── chatContextService.ts      # Chat session management
│   ├── chatIntentClassifierService.ts
│   ├── chatToolRegistry.ts        # AI function registry
│   ├── officialSourceService.ts
│   ├── secFilingService.ts
│   ├── tradingService.ts
│   ├── timeMachineService.ts
│   └── ...
├── server/
│   ├── index.js                   # Express API gateway
│   ├── chatRouteService.js        # Server-side chat orchestration
│   ├── chatStreamService.js       # SSE streaming
│   ├── chatIntentService.js       # Intent classification
│   ├── chatToolExecutorService.js # Tool execution on server
│   ├── newsImpactService.js       # News impact analysis
│   ├── academyAgentService.js     # Academy AI agent
│   ├── academyTutorService.js     # Academy AI tutor
│   ├── aiReportService.js         # AI report generation
│   └── ...
├── types.ts                # Shared TypeScript interfaces
├── i18n.ts                 # Bilingual support (EN/ZH)
├── App.tsx                 # Main orchestrator
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/fezeryang/Tracer.git
   cd Tracer/volt
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**

   Create a `.env.local` file in the `volt/` directory:
   ```
   VITE_GEMINI_API_KEY=your_gemini_api_key
   ```

   Create a `.env` file for backend API keys:
   ```
   ALPACA_API_KEY=your_alpaca_key
   ALPACA_SECRET_KEY=your_alpaca_secret
   POLYGON_KEY=your_polygon_key
   FINNHUB_KEY=your_finnhub_key
   EIA_API_KEY=your_eia_key
   ```

4. **Start the development server:**
   ```bash
   npm run dev:full
   ```

   The app runs on `http://localhost:3000` — Express serves both the Vite frontend (hot reload) and the backend API.

---

## Development Commands

```bash
npm run dev:full      # Full dev server (frontend + backend with hot reload)
npm run dev           # Same as dev:full
npm run server        # Backend only (Express on port 3000)
npm run build         # Production build (tsc + vite build)
npm run preview       # Preview production build
npm run lint          # TypeScript type checking
npm run test          # Run unit tests (Vitest)
npm run test:watch    # Run tests in watch mode
npm run test:e2e      # Run E2E tests (Playwright)
```

---

## Architecture

### Server as API Gateway
The Express server (`server/index.js`) proxies all external market data APIs, hiding API keys behind a unified `/api/*` interface.

### Client-Side AI
Google Gemini SDK runs in the browser for real-time chat, with function calling for on-demand data fetching (quotes, fundamentals, news, strategies).

### Server-Side Chat Pipeline
Chat messages are routed through a server-side pipeline: intent classification → context building → tool execution → rich answer composition → SSE streaming.

### RAG Context
`services/ragService.ts` provides an in-memory vector store using Gemini embeddings, storing context from queries for semantic retrieval in subsequent chats.

---

## Internationalization

Bilingual support (English/Chinese) via `i18n.ts`. All user-facing strings are defined as translation keys with `t()` lookups.

---

## License

This project is proprietary. All rights reserved.
