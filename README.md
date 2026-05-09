# ORB Trader

iPhone PWA · 美股日内 ORB（Opening Range Breakout）策略助手 · 完全离线

—— 计算器 + 自适应入场决策 + 交易日记 + 统计 + Bayesian/Kelly + 风控守卫，一并装进口袋。

---

## 功能

| 模块 | 内容 |
|---|---|
| **ORB 计算器** | 输入 OR 高/低 + 突破收盘价 → 自动出方向、止损、止盈、股数、风险（USD + HKD）；现金账户上限自动截断 |
| **自适应入场决策（核心）** | 输入实际市价 → 三色（绿市价/黄限价/红放弃）+ 仓位实时重算 + 滑点/回踩区分 |
| **时间助手** | 美东 + 香港双时区、4 个关键时刻倒计时、自动 DST、半日提早收盘检测 |
| **美股交易日历** | 2026 / 2027 节假日 + 半日硬编码；点击查看完整日历 |
| **交易日记** | 一键保存计划；后续补录实际成交价；5 种出场原因（含「放弃」）；自动算 pnl |
| **统计面板** | 累计盈亏、胜率、期望值、利润因子、最佳/最差、月度图（Recharts）、按标的分组 |
| **Bayesian 胜率** | Beta-Binomial 后验更新 + 95% CI + 密度图；样本不足时弹警告 |
| **Kelly 仓位建议** | Full / Half / Quarter；< 50 笔时显眼警告"不可靠"；负期望直接劝退 |
| **风控守卫** | 连亏 3 弹窗、单日亏 2% 强制冷静、月度回撤 10% 顶部 banner |
| **设置** | 账户/阈值/先验全部可调；标的全权管理（编辑、删除、设默认、恢复预设）；JSON / CSV 导入导出 |
| **iOS PWA** | 添加到主屏幕全屏运行；启动时检测 localStorage 丢失提示恢复备份 |

---

## 技术栈

- React 18 + TypeScript（strict）
- Vite 5
- Tailwind CSS 3
- Recharts（统计图表）
- date-fns + date-fns-tz（DST / 时区）
- vite-plugin-pwa（manifest + Service Worker + 离线缓存）
- localStorage（数据持久化，无后端）
- 自实现 Beta CDF / Beta⁻¹（无 jStat 依赖）

---

## 本地运行

```bash
git clone <your-repo-url> orb-trader
cd orb-trader
npm install
npm run dev
```

打开 http://localhost:5173/ 即可。

> npm 缓存如果有权限问题（`EACCES /Users/.../npm/_cacache/...`），先一次性修：`sudo chown -R $(id -u):$(id -g) ~/.npm`

### 命令一览

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动 dev server（5173 端口，HMR） |
| `npm run build` | 生产构建 → `dist/`（含 SW + manifest + 预缓存） |
| `npm run preview` | 本地预览 production build（验证 PWA） |
| `npm run typecheck` | 仅类型检查 |
| `npm run icons` | 从 `public/icons/icon.svg` 重新生成所有 PNG（需要 sharp） |

### 生产构建本地验证

```bash
npm run build
npm run preview -- --host --port 4173
```

打开 http://localhost:4173/，DevTools → Application → Service Worker 应能看到 `sw.js` 已注册，Manifest 有 3 个图标。**断网后刷新页面**仍然可用 = PWA 离线缓存生效。

---

## 部署到 Vercel

最快方式：

1. 把仓库推到 GitHub
2. 进 https://vercel.com → "Add New Project" → 选这个仓库
3. Framework 自动识别为 Vite，**保持默认设置直接 Deploy**
4. 部署完成 → 拿到 `https://orb-trader-xxxx.vercel.app`

如果想用自己的域名：在 Vercel 项目里 Settings → Domains 添加。

CLI 方式（可选）：

```bash
npm i -g vercel
vercel        # 第一次回答交互问题
vercel --prod # 生产部署
```

> Vercel 默认对静态资源和 SW 配置都正确。无需 `vercel.json`。

---

## 在 iPhone 上添加到主屏幕

1. iPhone Safari 打开你部署的 URL（例如 `https://orb-trader-xxxx.vercel.app`）
2. 等页面加载完，最下方/上方点 **分享 ⬆️**
3. 滚到 **「添加到主屏幕」** → 名称已经预填 "ORB" → 点添加
4. 桌面就有蓝底白字 "ORB" 图标了，点开是**全屏 standalone 模式**（没有 Safari 工具栏）
5. iOS 会自动应用 status bar `black-translucent` 主题，与深色背景融合

> Tips：第一次打开后建议立刻进「设置 → 数据 → 导出 JSON」备份。iOS 在内存紧张或长时间未访问时**可能清空 localStorage**；有备份就能一键恢复。

---

## 数据备份与恢复

**备份**：设置页 → 数据 → 「导出 JSON」（文件名 `orb-trader-YYYY-MM-DD.json`）

包含：trades、settings、symbols、symbolInputs（即使切回旧设备也完全可还原）

**恢复**：

- 主动：设置 → 数据 → 「导入 JSON」 → 选文件
- 被动：当 App 启动检测到 localStorage 空时，**顶部黄色横幅**自动提示导入

**CSV 导出**仅交易记录，方便用 Excel / Numbers 看；不能用于恢复。

---

## 自定义

### 修改默认账户和风险参数

设置页 → 账户与基础参数：账户资金、默认风险 %、默认盈亏比、HKD 汇率

### 切换 Bayesian 先验

设置页 → 贝叶斯先验：保守 Beta(1,2) / 中性 Beta(1,1) / 乐观 Beta(2,1)

> 中性是默认。建议除非你明确知道自己策略偏向，否则不要改。

### 调整决策与风控阈值

设置页 → 高级（默认折叠）：滑点容忍度、风险倍数上限、单日亏损冷静、月度回撤警告

> 红色警告里写得清楚："修改前先做满 50 笔"。

### 标的管理

设置页 → 标的：每个 3 个图标（设默认 ⭐ / 编辑 ✎ / 删除 ✕）。预设也可以编辑和删除；删错了点底部 [↻ 恢复缺失预设] 找回。

### 重新生成图标

如果你想换 logo：

1. 编辑 `public/icons/icon.svg`（标准）和 `public/icons/icon-maskable.svg`（maskable safe area）
2. `npm run icons` 重新生成所有 PNG
3. `npm run build` 重新构建

---

## 故障排查

**Q：iPhone 添加主屏幕后还是 Safari 浏览器外观**  
确认 manifest `display: "standalone"`、`<meta name="apple-mobile-web-app-capable" content="yes">` 都在；从 Safari 重新添加（旧的图标先删除）。

**Q：localStorage 数据没了**  
这是 iOS PWA 已知行为（容量紧张 / 7 天未访问 / 用户清浏览器数据 / 私密浏览模式）。**唯一对策是定期导出 JSON 备份**。下次启动会有黄色横幅引导导入。

**Q：决策卡总是红色**  
检查设置 → 高级 → 实际风险倍数上限。tight ORB（1R 很小）容易触发。新手建议保留默认 2R。

**Q：贝叶斯卡 CI 太宽**  
样本不足。50 笔以内 CI 都很宽是数学正确表现，不是 bug。继续记录就会变窄。

**Q：Service Worker 改动后页面没更新**  
DevTools → Application → Service Workers → "Unregister"，然后硬刷新（Cmd-Shift-R）。生产环境用户那边 SW 会在新版本可用时自动 update（vite-plugin-pwa 配置 `registerType: 'autoUpdate'`）。

**Q：sharp 安装失败**  
sharp 需要预编译二进制。常见原因：网络不通、Node 版本过旧（需 Node 18+）。绕过：删除 `package.json` 里 sharp 这行 + 删 `npm run icons` 脚本，手动准备 5 个 PNG（或者别人帮生成后提交到仓库，安装就不需要 sharp）。

---

## 项目结构

```
orb-trader/
├── public/
│   ├── icons/                      # SVG 源 + 生成的 PNG
│   │   ├── icon.svg
│   │   ├── icon-maskable.svg
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── icon-maskable-512.png
│   ├── apple-touch-icon.png        # 180x180，iOS 主屏图标
│   └── favicon.png                 # 32x32
├── scripts/
│   └── generate-icons.mjs          # SVG → PNG 生成
├── src/
│   ├── lib/                        # 纯逻辑（无 React 依赖，可单测）
│   │   ├── orb.ts                  # ORB 计算
│   │   ├── decision.ts             # 三色入场决策
│   │   ├── stats.ts                # 统计指标
│   │   ├── bayesian.ts             # Beta CDF / Beta⁻¹
│   │   ├── kelly.ts                # Kelly 公式
│   │   ├── time.ts                 # 时区 / 倒计时
│   │   ├── marketCalendar.ts       # 美股日历（2026/2027）
│   │   ├── storage.ts              # 版本化 localStorage
│   │   ├── exportImport.ts         # JSON / CSV
│   │   ├── format.ts               # 数字格式化
│   │   ├── tradeFromPlan.ts        # 计划 → 日记记录
│   │   └── devHelpers.ts           # 开发期 console 工具
│   ├── hooks/                      # React Hooks
│   ├── components/
│   │   ├── ui/                     # 通用：Modal / NumberInput / Card
│   │   ├── layout/                 # TabBar
│   │   ├── calculator/             # M1/M2 计算器组件
│   │   ├── time/                   # 双时钟 / 倒计时 / 日历
│   │   ├── journal/                # M4 日记
│   │   ├── stats/                  # M5/M6 统计 + Bayesian + Kelly
│   │   ├── risk/                   # 风控 banner / overlay / alert
│   │   └── settings/               # M7 设置子页
│   ├── pages/                      # 4 个 Tab 页面
│   ├── types/                      # TypeScript 类型 + 默认值
│   ├── App.tsx                     # 路由 + RiskGuard + DataLossBanner
│   └── main.tsx                    # 入口
├── index.html                      # iOS PWA meta 完整
├── vite.config.ts                  # vite-plugin-pwa 配置
├── tailwind.config.js              # 配色 + 动画
└── tsconfig.json                   # strict
```

---

## 开发期 Console 工具（仅 dev 模式）

打开 DevTools Console，敲：

```js
__orbDev.seedLossStreak(3)            // 触发"连亏 3"弹窗
__orbDev.seedDailyLoss(150)           // 触发冷静模式
__orbDev.seedMonthlyDrawdown(12)      // 触发月度回撤 banner
__orbDev.clearTrades()                // 清空交易
__orbDev.setFakeDate("2026-11-26")    // 模拟 Thanksgiving
__orbDev.setFakeDate("2026-11-27")    // 模拟黑五半日
__orbDev.clearFakeDate()              // 恢复实时
__orbDev.listTrades()                 // 查看当前 trades 数组
```

生产环境（`npm run build`）这些方法不会注入。

---

## 隐私

- **没有任何后端**，所有数据存在你浏览器的 localStorage 里
- **没有任何分析 / 上报**
- **没有联网获取行情或日历**（节假日数据硬编码）
- 部署在 Vercel 时 Vercel 自身会有访问日志（与他们的隐私政策一致）

---

## License

个人使用 / 学习 / fork 修改自由。建议不要直接给真实账户用 — 没经过任何交易所审计，仅作策略复盘和决策辅助。

---

🤖 Built with assistance from Claude Code.
