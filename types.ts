


export interface AlpacaAccount {
  id: string;
  portfolio_value: string;
  buying_power: string;
  cash: string;
  equity: string;
}

export interface AlpacaOrder {
  id: string;
  symbol: string;
}

export interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volatility: number; // Implied Volatility
  source?: string;
}

export type ShellViewMode =
  | 'overview'
  | 'chat'
  | 'report'
  | 'chain'
  | 'backtest'
  | 'news-impact'
  | 'macro'
  | 'trading'
  | 'timemachine'
  | 'whisper'
  | 'academy'
  | 'feedback'
  | 'admin';

export interface OptionLeg {
  type: 'call' | 'put';
  action: 'buy' | 'sell';
  strike: number;
  premium: number;
  expiration: string;
}

export interface Greeks {
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
  rho: number;
}

export interface ChainAggregateStats {
  totalCallVolume: number;
  totalPutVolume: number;
  totalCallOpenInterest: number;
  totalPutOpenInterest: number;
  putCallVolumeRatio: number;
  putCallOiRatio: number;
  atmIv: number;
  expectedMove: number;
  maxPain: number;
  netGammaExposure: number;
}

export interface StrategyRecommendation {
  name: string;
  ticker: string;
  currentPrice: number;
  thesis: string; // Bullish, Bearish, Neutral, Volatile
  explanation: string;
  legs: OptionLeg[];
  maxProfit: number | 'Unlimited';
  maxLoss: number | 'Unlimited';
  breakEven: number[];
  // New "Cool" Metrics
  pop: number; // Probability of Profit (0-100)
  riskScore: number; // 1-10
  complexity: 'Low' | 'Medium' | 'High' | 'Degen';
  marketDataSource?: string;
}

export interface CompanyFundamentals {
  symbol: string;
  companyName: string;
  description: string;
  sector: string;
  industry: string;
  marketCap: number;
  peRatio: number;
  beta: number; // Volatility measure
  website: string;
  eps?: number;
  revenue?: number;
}

export interface NewsItem {
  title: string;
  image: string;
  site: string;
  text: string;
  url: string;
  publishedDate: string;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  sentimentScore: number; // -1 to 1 range
}

export interface NewsSentimentAggregate {
  aggregateScore: number;
  dominantDirection: 'Positive' | 'Negative' | 'Neutral';
  confidenceSpread: number;
  counts: Record<'Positive' | 'Negative' | 'Neutral', number>;
  topHeadlines: Array<{
    title: string;
    sentiment: 'Positive' | 'Negative' | 'Neutral';
    score: number;
    source?: string;
    publishedDate?: string;
  }>;
  velocity: number[];
}

export type NewsSourceTier =
  | 'official'
  | 'finance_api'
  | 'major_media'
  | 'aggregator'
  | 'unknown';

export interface VerifiedNewsItem {
  title: string;
  url?: string;
  source: string;
  publishedDate?: string;
  text?: string;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  sentimentScore: number;
  sourceTier: NewsSourceTier;
  confidenceScore: number;
  verifiedBySources: string[];
  duplicateCount: number;
  relatedTickers?: string[];
  reliabilityNotes?: string[];
}

export type ReportGenerationStage =
  | 'idle'
  | 'quote'
  | 'fundamentals'
  | 'news'
  | 'trust'
  | 'ai'
  | 'finalizing'
  | 'done'
  | 'error';

export type DataSourceStatus =
  | 'success'
  | 'unavailable'
  | 'timeout'
  | 'rate_limited'
  | 'forbidden'
  | 'error'
  | 'simulation'
  | 'fallback';

export interface DataSourceHealth {
  key: string;
  label: string;
  status: DataSourceStatus;
  message?: string;
  reason?: string;
  updatedAt: string;
}

export interface NewsVerificationSummary {
  ticker: string;
  generatedAt: string;
  totalItems: number;
  highConfidenceCount: number;
  mediumConfidenceCount: number;
  lowConfidenceCount: number;
  sourcesUsed: string[];
  notes: string[];
}

export interface SecFiling {
  ticker: string;
  cik: string;
  accessionNumber: string;
  form: string;
  filingDate: string;
  reportDate?: string;
  primaryDocument?: string;
  description?: string;
  url?: string;
  source: 'SEC EDGAR';
}

export interface SecFilingVerification {
  ticker: string;
  cik?: string;
  generatedAt: string;
  filings: SecFiling[];
  formsIncluded: string[];
  status: 'available' | 'unavailable' | 'not_found' | 'error';
  error?: string;
  notes: string[];
}

export type OfficialSourceType =
  | 'sec'
  | 'investor_relations'
  | 'press_release'
  | 'newsroom'
  | 'official_website'
  | 'exchange'
  | 'wire_service'
  | 'major_media'
  | 'aggregator'
  | 'unknown';

export type OfficialSourceStatus =
  | 'available'
  | 'partial'
  | 'not_found'
  | 'unsupported'
  | 'error';

export type OfficialSourceTier =
  | 'official'
  | 'official_channel'
  | 'major_media'
  | 'aggregator'
  | 'unknown';

export type AiAuthorityAssessment =
  | 'likely_official'
  | 'possibly_official'
  | 'third_party'
  | 'unknown';

export interface OfficialCompanySource {
  ticker: string;
  companyName?: string;
  type: OfficialSourceType;
  name: string;
  url: string;
  domain?: string;
  sourceTier: OfficialSourceTier;
  authorityScore: number;
  aiReviewed?: boolean;
  aiAssessment?: AiAuthorityAssessment;
  aiConfidence?: number;
  aiReasoning?: string;
  warnings?: string[];
  notes: string[];
}

export interface OfficialSourceVerification {
  ticker: string;
  companyName?: string;
  generatedAt: string;
  status: OfficialSourceStatus;
  sources: OfficialCompanySource[];
  notes: string[];
  mode: 'rule_only' | 'rule_plus_ai';
}

export type SourceTrustLevel = 'high' | 'medium' | 'low' | 'unknown';

export interface SourceTrustSummary {
  ticker: string;
  generatedAt: string;
  overallScore: number;
  confidenceLevel: SourceTrustLevel;
  officialSourceCount: number;
  secFilingCount: number;
  verifiedNewsCount: number;
  highConfidenceNewsCount: number;
  aiReviewed: boolean;
  mode: 'rule_only' | 'rule_plus_ai';
  strengths: string[];
  warnings: string[];
  notes: string[];
}

export interface PriceHistoryPoint {
  date: string;
  close: number;
  open?: number;
  high?: number;
  low?: number;
  volume?: number;
}

export interface ReportEvidencePack {
  ticker: string;
  generatedAt: string;
  priceHistory?: PriceHistoryPoint[];
  priceHistoryStatus: 'available' | 'unavailable' | 'simulation' | 'fallback' | 'error';
  sentimentSummary: {
    positive: number;
    neutral: number;
    negative: number;
    total: number;
  };
  fundamentalsSnapshot?: {
    marketCap?: number;
    peRatio?: number;
    beta?: number;
    sector?: string;
    industry?: string;
    eps?: number;
    revenue?: number;
  };
  sourceTrustScore?: number;
  sourceTrustLevel?: 'high' | 'medium' | 'low' | 'unknown';
  dataQualityNotes: string[];
}

// --- News Impact Predictor Types ---
export interface HistoricalEvent {
    event: string;
    date: string;
    ticker: string;
    movePercent: number;
    similarity: number; // 0-100 match
    description?: string;
}

export interface NewsImpactAnalysis {
    headline: string;
    ticker: string;
    publishedTime: string;
    sentimentScore: number; // 0-100
    predictedMoveLow: number; // %
    predictedMoveHigh: number; // %
    currentMove: number; // %
    remainingAlpha: number; // % (Average Predicted - Current)
    confidence: number; // 0-100
    reasoning: string;
    similarEvents: HistoricalEvent[];
    verdict: 'Positive Event Signal' | 'Negative Event Signal' | 'Mixed Event Signal' | 'Likely Priced In' | 'Needs More Evidence';
}

// --- Macro Data Types ---

export interface EnergyDataPoint {
    period: string;
    value: number;
    seriesId: string;
}

export interface FredObservation {
    realtime_start: string;
    realtime_end: string;
    date: string;
    value: string;
}

export interface FredSeriesResponse {
    seriesId: string;
    observations: FredObservation[];
    source: 'FRED';
}

export interface MacroCalendarEvent {
    release_id: number;
    release_name: string;
    date: string;
}

export type MacroTab = 'dashboard' | 'calendar' | 'analysis';

export interface MacroAiAnalysis {
    overallOutlook: string; // "Expansionary" | "Contractionary" | "Neutral" | "Mixed" (supports bilingual values)
    summary: string;
    interestRateView: string;
    inflationView: string;
    employmentView: string;
    yieldCurveSignal: string;
    volatilitySignal: string;
    energyImpact: string;
    tickerContext: string;
    risks: string[];
    keyTakeaways: string[];
    confidence: number;
}

export interface OptionContract {
  contractName?: string;
  contractSymbol?: string;
  strike: number;
  type: 'call' | 'put';
  bid: number;
  ask: number;
  lastPrice: number;
  theoreticalPrice: number; // Black-Scholes Model Price
  volume: number;
  openInterest: number;
  impliedVolatility: number;
  inTheMoney: boolean;
  mid?: number;
  mark?: number;
  spread?: number;
  spreadPct?: number;
  dte?: number;
  moneynessPct?: number;
  intrinsicValue?: number;
  extrinsicValue?: number;
  breakeven?: number;
  delta?: number;
  gamma?: number;
  theta?: number;
  vega?: number;
  rho?: number;
  quoteTime?: string;
  lastTradeTime?: string;
  isSynthetic?: boolean;
  liquidityScore?: number;
}

export interface OptionsChainRow {
  strike: number;
  dte: number;
  moneynessPct: number;
  isAtm: boolean;
  call: OptionContract;
  put: OptionContract;
  gex?: number;
}

export interface UnusualActivity {
  strike: number;
  side: 'call' | 'put';
  volume: number;
  openInterest: number;
  vOverOiRatio: number;
  interpretation: string;
}

export interface OptionsChain {
  symbol: string;
  currentPrice: number;
  expirations: string[];
  selectedExpiration: string;
  calls: OptionContract[];
  puts: OptionContract[];
  rows?: OptionsChainRow[];
  provider?: string;
  asOf?: string;
  isDelayed?: boolean;
  isSynthetic?: boolean;
  rate?: number;
  dividendYield?: number;
  atmStrike?: number;
  expectedMove?: number;
  putCallVolumeRatio?: number;
  putCallOiRatio?: number;
  maxPain?: number;
  aggregateStats?: ChainAggregateStats;
  source?: string;
  fetchedAt?: string;
  priceSource?: 'real' | 'simulated';
  rateLimited?: boolean;
}

// --- Chat Table Types ---
export interface ChatTableColumn {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
}

export interface ChatTableRow {
  [key: string]: string | number | null | undefined;
}

// --- Chat Render Block Types ---
export type ChatBlockType =
  | 'markdown'
  | 'metric_grid'
  | 'data_quality'
  | 'source_trust'
  | 'formula'
  | 'chart'
  | 'mermaid'
  | 'action_buttons'
  | 'evidence_list'
  | 'disclaimer'
  | 'data_table';

export interface ChatMetricItem {
  label: string;
  value: string | number;
  helper?: string;
  tone?: 'neutral' | 'positive' | 'negative' | 'warning' | 'info';
}

export interface ChatAction {
  label: string;
  view?: ShellViewMode;
  ticker?: string;
  prompt?: string;
  tone?: 'primary' | 'secondary' | 'warning';
}

export type ChatChartType =
  | 'line'
  | 'bar'
  | 'area'
  | 'pie';

export type ChatMermaidDiagramType =
  | 'flowchart'
  | 'sequenceDiagram'
  | 'stateDiagram'
  | 'erDiagram'
  | 'unknown';

export interface ChatChartPoint {
  label: string;
  value: number;
  secondary?: number;
  category?: string;
  source?: string;
}

export interface ChatRenderBlock {
  id?: string;
  type: ChatBlockType;
  title?: string;
  content?: string;
  metrics?: ChatMetricItem[];
  data?: any;
  actions?: ChatAction[];
  tone?: 'neutral' | 'info' | 'warning' | 'danger' | 'success';
  // Backward-compatible metadata fields
  source?: string;
  sourceUrl?: string;
  dataQuality?: 'available' | 'limited' | 'simulation' | 'unavailable' | 'fallback';
  disclaimer?: string;
  compact?: boolean;
  createdBy?: 'system' | 'ai_suggested' | 'tool';
  validationStatus?: 'valid' | 'limited' | 'unavailable' | 'fallback';
  createdAt?: string;
  // DataTable fields
  columns?: ChatTableColumn[];
  rows?: ChatTableRow[];
  caption?: string;
  emptyState?: string;
  // FormulaBlock v2 fields
  formulaId?: string;
  // ChartBlock v2 fields
  chartType?: ChatChartType;
  xAxisLabel?: string;
  yAxisLabel?: string;
  secondaryYAxisLabel?: string;
  legend?: string[];
  colorScheme?: 'default' | 'positive' | 'negative' | 'neutral' | 'mixed';
  annotations?: {
    label: string;
    x: string;
    y?: number;
    note?: string;
  }[];
  // MermaidBlock safe source fields
  diagramType?: ChatMermaidDiagramType;
  validated?: boolean;
  validationMessage?: string;
  maxLength?: number;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text?: string;
  strategy?: StrategyRecommendation; // If the model proposes a strategy
  fundamentals?: CompanyFundamentals; // If the model fetches fundamentals
  news?: NewsItem[]; // If the model fetches news
  whisper?: WhisperData; // If the model fetches whisper data
  impactAnalysis?: NewsImpactAnalysis; // If the model predicts news impact
  quote?: StockQuote; // If the model fetches a quote
  isLoading?: boolean;
  ragContext?: string[];
  blocks?: ChatRenderBlock[]; // Optional structured blocks for future AI-generated rendering
  traceId?: string; // C-4: Link message to tool trace
}

// --- Backtest Types ---
export interface EquityPoint {
  date: string;
  strategyValue: number;
  benchmarkValue: number; // Buy & Hold stock
  underlyingPrice: number; // Raw stock price for reference
  // Granular Debug Data
  cash: number;
  sharesHeld: number;
  contractsHeld: number;
  optionValue: number;
  action?: 'entry' | 'exit' | 'hold'; // For chart markers
}

export interface TradeLog {
  id: number;
  entryDate: string;
  exitDate: string;
  type: 'call' | 'put';
  action: 'buy' | 'sell';
  strike: number;
  stockPrice: number; // Stock price at time of entry
  entryPrice: number; // Premium per share
  exitPrice: number; // Settlement per share
  pnl: number; // Total Dollar PnL
  status: 'Win' | 'Loss';
}

export interface BacktestResult {
  ticker: string;
  strategy: string;
  totalReturn: number;
  winRate: number;
  maxDrawdown: number;
  tradeCount: number;
  equityCurve: EquityPoint[];
  trades: TradeLog[];
}

// --- Auth & Admin Types ---
export interface UserSession {
  username: string;
  sessionId: string;
  loginTime: string;
}

export interface AdminLog {
  username: string;
  loginTime: string;
  lastActive: string;
  durationMinutes: number;
  platform: string; // 'BigQuery' or 'SQLite' source
  ipAddress?: string;
}

export interface RegisteredUser {
  username: string;
  email: string;
  created_at: string;
  ipAddress?: string;
}

// --- Time Machine Types ---
export interface TimeMachineFrame {
  date: string;
  price: number;
  volatility: number;
  news: string;
  commentary: string;
}

export interface MarketEvent {
  id: string;
  title: string;
  ticker: string;
  description: string;
  frames: TimeMachineFrame[];
}

// --- Whisper / Alternative Data Types ---
export interface WhisperSource {
    source: 'Reddit' | 'Twitter' | 'Stocktwits' | 'Glassdoor' | 'Google Trends' | 'App Store' | 'LinkedIn';
    score: number; // Normalized 0-100 or specific metric
    trend: 'up' | 'down' | 'flat';
    sentiment: 'Bullish' | 'Bearish' | 'Neutral';
    insight: string; // "Hiring spree detected", "Negative employee reviews"
    icon?: any;
}

export interface WhisperData {
    ticker: string;
    overallScore: number; // 0-100
    sentimentLabel: 'Very Positive' | 'Positive' | 'Neutral' | 'Negative' | 'Very Negative';
    sources: WhisperSource[];
    summary: string;
    provider?: string;
    fetchedAt?: string;
}

// --- Backward Compatibility Helpers ---
const OLD_TO_NEW_SENTIMENT_LABEL: Record<string, WhisperData['sentimentLabel']> = {
  'Strong Buy': 'Very Positive',
  'Buy': 'Positive',
  'Hold': 'Neutral',
  'Sell': 'Negative',
  'Strong Sell': 'Very Negative',
};

/** Maps old sentimentLabel values (e.g. "Strong Buy") to new values (e.g. "Very Positive"). */
export const migrateSentimentLabel = (label: string): WhisperData['sentimentLabel'] => {
  return OLD_TO_NEW_SENTIMENT_LABEL[label] || 'Neutral';
};

export interface AiReportSections {
  summary: string;
  dataAvailabilityAnalysis: string;
  priceAnalysis: string;
  fundamentalsAnalysis: string;
  newsAnalysis: string;
  sourceTrustAnalysis: string;
  volatilityAnalysis: string;
  optionsEducation: string;
  risks: string[];
  followUpChecklist: string[];
  conclusion: string;
}

// NEW: Expanded AI report sections for upgraded report structure
export interface AiReportSectionsExpanded {
  investmentContext?: string;
  executiveSummary?: string;
  dataQualityAssessment?: string;
  priceActionAnalysis?: string;
  fundamentalsAnalysis?: string;
  newsAndEventsAnalysis?: string;
  sourceTrustAnalysis?: string;
  volatilityAndOptionsAnalysis?: string;
  keyRisks?: string[];
  followUpChecklist?: string[];
  conclusion: string;
  disclaimer: string;
}

// --- Report Types ---
export interface StockAnalysisReport {
  ticker: string;
  generatedAt: string;
  quote: StockQuote | null;
  fundamentals: CompanyFundamentals | null;
  news: NewsItem[];
  verifiedNews?: VerifiedNewsItem[];
  officialFilings?: SecFilingVerification;
  officialSources?: OfficialSourceVerification;
  whisper: WhisperData | null;
  insiderTrading?: InsiderTradingSummary | null;
  summary: string;
  dataAvailabilityAnalysis?: string;
  priceAnalysis: string;
  newsAnalysis: string;
  fundamentalsAnalysis: string;
  volatilityAnalysis: string;
  optionsEducation: string;
  sourceTrustAnalysis?: string;
  followUpChecklist?: string[];
  risks: string[];
  conclusion: string;
  disclaimer: string;
  dataAvailability?: string[];
  dataSourceHealth?: DataSourceHealth[];
  evidencePack?: ReportEvidencePack;
  isCached?: boolean;
  cachedAt?: string;
  aiProvider?: 'deepseek' | 'gemini' | 'fallback';
  aiModel?: string;
  // NEW: Upgraded AI report fields (optional for backward compatibility)
  investmentContext?: string;
  executiveSummary?: string;
  dataQualityAssessment?: string;
  priceActionAnalysis?: string;
  newsAndEventsAnalysis?: string;
  volatilityAndOptionsAnalysis?: string;
  keyRisks?: string[];
}

// --- Insider Trading Types ---
export interface InsiderTrade {
  name: string;
  transactionType: 'buy' | 'sell';
  shares: number;
  price: number;
  date: string;
  form: '3' | '4' | '5';
  title: string;
}

export interface InsiderTradingSummary {
  ticker: string;
  generatedAt: string;
  status: DataSourceStatus;
  trades: InsiderTrade[];
  totalBuys: number;
  totalSells: number;
  netShares: number;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  notes: string[];
}

// --- Earnings Calendar Types ---
export interface EarningsEvent {
  date: string;
  hour?: string;
  epsEstimate?: number | null;
  epsActual?: number | null;
  surprise?: string | null;
}

// --- Dividend Types ---
export interface DividendEvent {
  date: string;
  amount: number;
  recordDate?: string;
  paymentDate?: string;
  frequency?: string;
}

// --- Chat Intent Router Types (C-2A) ---
// C-2B will add server-side DeepSeek intent classifier for ambiguous natural language inputs.
// Do not expose DeepSeek key to frontend.
// DeepSeek classifier must return strict JSON only.

export type ChatIntentName =
  | 'quote' | 'news' | 'fundamentals' | 'history' | 'chart'
  | 'verified_news' | 'sec' | 'official' | 'trust' | 'evidence'
  | 'report' | 'chain' | 'backtest' | 'impact' | 'macro'
  | 'insiders' | 'earnings' | 'dividends'
  | 'help' | 'clear' | 'unknown';

export type ChatIntentSource = 'slash' | 'local_rule' | 'llm_classifier';

export interface ChatIntent {
  /** Detected intent name. 'unknown' means fall through to Gemini. */
  name: ChatIntentName;
  /** Extracted ticker symbol, if any. Uses selectedTicker fallback. */
  ticker?: string;
  /** Confidence 0.0–1.0. >= 0.80 triggers local execution. */
  confidence: number;
  /** How the intent was determined. */
  source: ChatIntentSource;
  /** Original canonical command name for dispatch. */
  command?: string;
  /** Human-readable reason for the classification decision. */
  reason: string;
}

// --- Analyst Recommendation Types ---
export interface AnalystRecommendation {
  date: string;
  buy: number;
  hold: number;
  sell: number;
  strongBuy: number;
  strongSell: number;
  total: number;
}
