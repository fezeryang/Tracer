# Findings: Academy Optimization

## 现状分析

### 组件清单
| 文件 | 行数 | i18n 覆盖 |
|------|------|-----------|
| EducationView.tsx | 712 | 仅 title/subtitle 用 t()，其余 95% 硬编码英文 |
| StrategySimulator.tsx | 227 | 0% i18n |
| StrategyBuilder.tsx | 449 | 0% i18n |
| OptionsRunnerGame.tsx | 747 | 0% i18n |
| OptionPricingDonut.tsx | 322 | 0% i18n |
| VolatilitySurface.tsx | 686 | 0% i18n |
| PayoffChart.tsx | 178 | 0% i18n |

### 需要翻译的内容清单

#### EducationView.tsx 硬编码文案
- Tab: "Playbook", "Lab", "Game", "Pricing 3D", "Surface 3D"
- 子标题: "Master the Greeks and advanced structures."
- 筛选: "Browse Strategies", "Neutral / Range", "Beginner Lvl"
- 按钮: "Load Real Data", "Select Contract"
- 3D Surface: "Parameters", "Understanding the Mesh", "Strike Price ($)", "Option Type", "Implied Volatility", "Risk-Free Rate", 教学说明
- Pricing 3D: "Stock Price", "Strike Price", "Volatility", "Time (Days)", "Call"/"Put"

#### 8 个策略文案 (STRATEGIES 数组)
每个策略有: name, setup, description, scenario, riskDetail, greeks 标签
- long-call, covered-call, bull-call-spread, long-put, bear-put-spread, iron-condor, iron-butterfly, straddle
- 总计: 8 × 7 = 56 个文案字段需翻译

#### StrategySimulator.tsx
- 标签: "Stock Price", "Strike", "DTE", "IV", "Reset"
- Greeks: "Delta", "Theta", "Vega"

#### StrategyBuilder.tsx
- 按钮: "Add Leg", "Import Real Data"
- 标签: "Strategy Lab", "Market Conditions", "Leg Manager"
- Greeks 面板标签

#### OptionsRunnerGame.tsx
- HUD: "Time", "Price", "Session P&L"
- 按钮: "BUY CALL", "BUY PUT", "Close Position", "Generate AI Performance Coach"
- 新闻: 6 条历史新闻标题
- 开始/结束画面文案

#### OptionPricingDonut.tsx
- 控制标签: "Stock Price", "Strike", "Volatility", "DTE"
- 组件说明文字

#### VolatilitySurface.tsx
- 参数面板、模式切换、教学面板

### 死代码
- ConceptCard 组件 (EducationView.tsx:14-87): 已定义但未使用，88 行
- emptyTitle/emptyBody i18n keys: 已定义但未引用

### 策略描述俚语问题
- "if the stock moons" → 不专业
- "the landlord strategy" → 难翻译
- "the Chaos trade" → 不准确
- "Theta kills the trade" → 过于随意
- "if the stock skyrockets" → 可用但需调整

### 语言传递链
- EducationView 接收 `language: Language` prop
- StrategySimulator: 不接收 language → 需要添加
- StrategyBuilder: 不接收 language → 需要添加
- OptionsRunnerGame: 不接收 language → 需要添加
- OptionPricingDonut: 不接收 language → 需要添加
- VolatilitySurface: 不接收 language → 需要添加
- PayoffChart: 无文字标签，不需要

### 技术决策
| Decision | Rationale |
|----------|-----------|
| STRATEGIES 数据保持英文 id，文案通过 t() 获取 | 保持数据驱动，支持多语言切换 |
| 先中文化再拆分组件 | 中文化过程自然暴露可提取边界 |
| language prop 逐层传递 | 不引入 Context，保持简单 |
