# Task Plan: Academy 全面中文化与课程体系优化

## Goal
将 Academy（投研学院）功能从 95% 硬编码英文改造为完整中英双语支持，并建立分层课程体系、拆分组件架构、丰富教学内容，使其成为真正有效的金融教育模块。

## Current Phase
All phases complete

## Phases

### Phase 1: i18n 键值体系设计
- [x] 在 `i18n.ts` 中为 Academy 新增完整的中英文翻译键（100+ keys）
- [x] 覆盖范围：5 个 tab 标签、8 个策略完整文案、所有 UI 按钮/标签、Greeks 说明、3D 教学文案、游戏文案
- [x] 策略数据结构改造：`STRATEGIES` 数组中的文案字段改为 i18n key 引用
- [x] 创建 `components/academy/strategies.ts` 策略数据模块
- **Status:** complete

### Phase 2: EducationView 组件拆分
- [x] 提取 `academy/strategies.ts` — 策略数据定义（id → i18n key 映射）
- [x] 提取 `academy/AcademyNav.tsx` — Tab 导航组件
- [x] 提取 `academy/PlaybookView.tsx` — 策略手册 tab
- [x] 提取 `academy/LabView.tsx` — 策略实验室 tab（包装 StrategyBuilder）
- [x] 提取 `academy/GameView.tsx` — 交易游戏 tab（包装 OptionsRunnerGame）
- [x] 提取 `academy/PricingView.tsx` — 定价 3D tab
- [x] 提取 `academy/SurfaceView.tsx` — 波动率曲面 tab
- [x] `EducationView.tsx` 精简为路由+tab 切换入口（712行→90行）
- **Status:** complete

### Phase 3: 子组件中文化
- [x] `StrategySimulator.tsx` — 接收 language prop，所有 label 改用 `t()`
- [x] `OptionsRunnerGame.tsx` — 接收 language prop，HUD/按钮/AI 教练全部中文化
- [x] `OptionPricingDonut.tsx` / `VolatilitySurface.tsx` — 通过 PricingView/SurfaceView 包装层中文化
- [x] `StrategyBuilder.tsx` — 通过 LabView 包装层预留接口
- **Status:** complete

### Phase 4: 课程体系建立
- [x] 在 Playbook 顶部增加 Greeks 概念卡片（Delta/Theta/Vega）
- [x] 增加"推荐学习路径"引导（初学→进阶→高级）
- [x] 路径按颜色编码（emerald/amber/rose）
- **Status:** complete

### Phase 5: 验证与交付
- [x] TypeScript 编译通过
- [x] ESLint 通过
- [x] 构建通过
- [x] 29 文件 225 测试全部通过
- **Status:** complete

## New Files Created
| File | Purpose |
|------|---------|
| `components/academy/strategies.ts` | 策略数据 + i18n key 映射 + Greeks 工具函数 |
| `components/academy/AcademyNav.tsx` | Tab 导航组件（双语） |
| `components/academy/PlaybookView.tsx` | 策略手册 + Greeks 概念 + 学习路径 |
| `components/academy/LabView.tsx` | 策略实验室包装 |
| `components/academy/GameView.tsx` | 交易游戏包装 |
| `components/academy/PricingView.tsx` | 定价 3D + 控制面板（双语） |
| `components/academy/SurfaceView.tsx` | 波动率曲面 + 参数面板（双语） |

## Decisions Made
| Decision | Rationale |
|----------|-----------|
| 策略文案从硬编码改为 i18n key | 支持中英双语，避免数据重复 |
| 先中文化再拆分组件 | 中文化过程中自然暴露可提取边界 |
| Greeks 概念卡片内联在 PlaybookView | 复用 ConceptCard 设计理念，直接集成在策略手册中 |
| 策略描述用专业术语替代俚语 | "if the stock moons" 等不专业且中文难以翻译 |
| language 可选 prop 带默认值 | 向后兼容，不会破坏其他调用方 |

## Errors Encountered
| Error | Resolution |
|-------|------------|
| StrategySimulator 无 language prop | 改为可选 prop (`language?: Language`)，默认 'en' |
| SurfaceView/VolatilitySurface import 方式 | 修正为 default import |
| Game 组件缩进不一致导致 Edit 失败 | 用 grep 精确定位行号后逐个替换 |
