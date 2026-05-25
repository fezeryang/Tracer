# NUX AI Financial Research Terminal

[简体中文](#简体中文) | [English](#english)

---

## 简体中文

# NUX 智能金融研究终端

**NUX 智能金融研究终端** — 一款 AI 驱动的金融研究终端，融合实时行情、智能对话、期权分析、宏观看板与交互式学习工作台，面向研究与学习场景提供一站式体验。

> **免责声明：**仅供学习研究使用，不构成投资建议。

---

## 功能特性

### 实时市场数据
- 多数据源股票报价（Alpaca、Polygon、Finnhub、Yahoo Finance）
- 公司基本面、SEC EDGAR 申报文件与新闻聚合
- 历史价格数据与图表展示

### AI 智能对话
- Google Gemini 集成（支持函数调用：报价、基本面、新闻、策略建议等）
- 服务端对话路由与意图分类
- SSE 流式响应，支持丰富渲染块（图表、表格、公式、Mermaid 图等）
- RAG（检索增强生成）：基于内存向量库的上下文持久化
- 工具 Trace 面板：提升可解释性与透明度

### 期权分析
- 完整期权链浏览器 + Black-Scholes 定价
- 策略构建器：收益曲线与 Greeks 可视化
- 波动率曲面与 3D 期权链可视化
- 期权策略模拟器与 Runner 游戏

### 宏观分析
- 宏观 AI 面板：实时经济指标解读
- 宏观日历：追踪关键经济事件
- 宏观数据仪表盘：可视化汇总

### 新闻与情绪
- 多来源新闻流 + 交叉验证
- 新闻影响分析与情绪评分
- 来源可信度中心（Source Trust Center）
- 已验证新闻面板：证据链追踪

### 回测
- 历史期权策略模拟
- 净值曲线、交易日志与 P&L 分析
- 时间机器：回放历史市场事件

### Academy（学院）
- 课程体系驱动的交互式学习工作台
- 策略手册、期权实验室、波动率曲面探索与交易游戏
- AI Tutor 与学院 Agent 辅助学习
- 学习进度追踪

### 模拟交易
- Alpaca 模拟盘接入
- 下单、持仓与组合管理

### 报告生成
- AI 生成的股票研究报告
- 证据驱动：引用来源与可追溯性
- 报告质量评分与缓存

---

## 技术栈

| 层级 | 技术 | 
|------|------|
| 前端 | React 18 + TypeScript, Vite |
| 后端 | Express.js（API Gateway） |
| AI | Google Gemini SDK（前端直连 + 服务端路由） |
| 数据 | Alpaca、Polygon.io、Finnhub、Yahoo Finance、EIA、SEC EDGAR |
| 存储 | SQLite（本地）、BigQuery（分析） |
| 测试 | Vitest（单测）、Playwright（E2E） |

---

## 项目结构

> 注意：仓库目录以 `NUX/` 为应用根目录展示（原 README 中的 `volt/` 命名已更名为 `NUX/`，后续以 NUX 为准）。

```
NUX/
├── components/
│   ├── academy/          # 学院工作台（课程 / 游戏 / Labs）
│   ├── chat/             # Chat UI（渲染器、输入、Blocks、证据面板）
│   ├── AdminDashboard.tsx
│   ├── AppShell.tsx       # 主布局
│   ├── BacktestView.tsx
│   ├── EducationView.tsx  # 学院入口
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
│   ├── geminiService.ts           # AI 对话与函数调用
│   ├── marketDataService.ts       # 市场数据客户端
│   ├── reportService.ts           # 报告生成
│   ├── ragService.ts              # RAG 向量存储
│   ├── newsVerificationService.ts # 新闻交叉验证
│   ├── sentimentAnalysisService.ts
│   ├── chatContextService.ts      # 会话上下文管理
│   ├── chatIntentClassifierService.ts
│   ├── chatToolRegistry.ts        # AI 工具注册表
│   ├── officialSourceService.ts
│   ├── secFilingService.ts
│   ├── tradingService.ts
│   ├── timeMachineService.ts
│   └── ...
├── server/
│   ├── index.js                   # Express API 网关
│   ├── chatRouteService.js        # 服务端对话编排
│   ├── chatStreamService.js       # SSE 流
│   ├── chatIntentService.js       # 意图分类
│   ├── chatToolExecutorService.js # 工具执行
│   ├── newsImpactService.js       # 新闻影响分析
│   ├── academyAgentService.js     # 学院 Agent
│   ├── academyTutorService.js     # 学院 Tutor
│   ├── aiReportService.js         # AI 报告
│   └── ...
├── types.ts                # 共享 TypeScript 类型
├── i18n.ts                 # 中英文国际化
├── App.tsx                 # 主编排器
└── package.json
```

---

## 快速开始

### 前置条件

- Node.js 18+
- npm

### 安装

1. **克隆仓库：**
   ```bash
   git clone https://github.com/fezeryang/Tracer.git
   cd Tracer/NUX
   ```

2. **安装依赖：**
   ```bash
   npm install
   ```

3. **配置环境变量：**

   在 `NUX/` 目录创建 `.env.local`：
   ```
   VITE_GEMINI_API_KEY=your_gemini_api_key
   ```

   创建后端 API Key 的 `.env`：
   ```
   ALPACA_API_KEY=your_alpaca_key
   ALPACA_SECRET_KEY=your_alpaca_secret
   POLYGON_KEY=your_polygon_key
   FINNHUB_KEY=your_finnhub_key
   EIA_API_KEY=your_eia_key
   ```

4. **启动开发环境：**
   ```bash
   npm run dev:full
   ```

   应用运行在 `http://localhost:3000` — Express 同时提供 Vite 前端（热更新）与后端 API。

---

## 开发命令

```bash
npm run dev:full      # 全量开发（前端 + 后端，热更新）
npm run dev           # 同 dev:full
npm run server        # 仅后端（Express 3000 端口）
npm run build         # 生产构建（tsc + vite build）
npm run preview       # 预览生产构建
npm run lint          # TypeScript 类型检查
npm run test          # 单元测试（Vitest）
npm run test:watch    # 监听模式单测
npm run test:e2e      # E2E（Playwright）
```

---

## 架构说明

### Server 作为 API Gateway
Express 服务（`server/index.js`）代理外部市场数据 API，通过统一的 `/api/*` 接口对外提供能力，并将密钥保留在服务端。

### 客户端 AI
Google Gemini SDK 运行在浏览器中，用于实时对话；通过函数调用按需拉取数据（报价、基本面、新闻、策略等）。

### 服务端对话流水线
对话消息会经过服务端流水线：意图分类 → 上下文构建 → 工具执行 → 富文本答案生成 → SSE 流式输出。

### RAG 上下文
`services/ragService.ts` 提供基于 Gemini Embeddings 的内存向量库，用于存储查询上下文并在后续对话中做语义检索。

---

## 国际化

通过 `i18n.ts` 实现中英文双语支持。所有面向用户的文案通过翻译 key + `t()` 查表获取。

---

## 许可协议

本项目为专有软件。保留所有权利。

---

## English

# NUX AI Financial Research Terminal

**NUX AI Financial Research Terminal** — An AI-powered financial research terminal that combines real-time market data, intelligent chat, options analysis, macro dashboards, and an interactive learning workspace for research and education.

> **Disclaimer:** This tool is for educational and research purposes only. It does not constitute investment advice.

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

### Academy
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

> Note: The app root folder is shown as `NUX/` (the previous `volt/` naming has been renamed to `NUX/` in documentation; please treat NUX as the canonical name going forward).

```
NUX/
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
   cd Tracer/NUX
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**

   Create a `.env.local` file in the `NUX/` directory:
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
