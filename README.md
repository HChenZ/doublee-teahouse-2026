# 信号满格 · 一壶 2026

**DoublEE 茶馆 2026 年度群聊报告** 的静态网页源码。  
视觉方向为「霓虹芯片茶馆」：深蓝底色、青蓝到紫粉的电路与芯片光效，配合苹果官网式的滚动叙事。桌面端与移动端共用一套内容，所有文案与图表均由 `src/data/report.json` 驱动。

> 当前使用 2026 全年导出数据，统计区间固定为 **2025.12.31 — 2026.12.31**（共 365 个自然日，不再按首末消息时间推算）：5,750 句真人发言、195 个有消息的日子、19 位群友；2026 自然年 365 天中 195 天活跃、170 天安静。2025-12-31 的 152 条真人消息已并入 2026 年 1 月统计（按 2026-01-01 计入每日与月度数据）。

---

## 当前进度

**整体设计与开发已完成，目前处于上线前的细节调整阶段。**

- **已完成**：7 个章节的页面、年度海报（1080×1440 PNG）、分享封面（1200×630 PNG）、数据统计脚本与 GitHub Pages 工作流全部就绪。
- **时间展示统一到天**：封面正文、总量导语与口径台账、收盏告别文案、页脚、移动端目录抽屉、统计说明、OG 封面与海报统一写为 `2025.12.31 — 2026.12.31` /「从 2025.12.31 到 2026.12.31」，对外文案不再出现 `00:00`。内部统计边界仍按 `2025-12-31 00:00` 至 `2026-12-31 00:00` 计算，不影响 365 天等口径。
- **跨年消息并入 1 月**：2025-12-31 的 152 条真人消息已并入 2026 年 1 月（按 2026-01-01 计入每日与月度统计）；当日 4 条系统消息与 1 条 Q 群管家仍不计入。全年真人发言 5,750 条、1 月 493 条，数据账本已同步列明。
- **已完成的细节清理**：
  - 顶部 5 个章节选项合并进左侧章节目录，移动端收进顶部抽屉。
  - 封面左上角只保留「DoublEE茶馆 · 2026」；封面右下角、页脚右下角、收盏徽章与海报最下方的统计区间文字均已移除（收盏徽章只保留群名与年份）。
  - 「关于这份报告 / 数字是怎么数出来的」整块删除，保留并居中展示数据账本。
  - 多维榜单小字精简为「点击上方维度，榜单会重新洗牌。」。
  - 第 01、03、04 节 sticky 舞台移除滚动引导文字，仅保留进度条与页码。
  - 总量数字增长放慢到 3200ms。
  - 页面与海报移除全部版本词；海报只保留「保存海报」与移动端长按提示。
  - 头像改用 UID 哈希命名，`report.json` 不再写入成员 `uin` 与 remark 真名。
- **本地验证**：`npm run data`、`npm run check`、`npm run build`、`npm run og` 均通过；数据 / 隐私 / 文案核对与跨年并入口径校验全部通过；桌面 1440×900、平板 768×1024、手机 390×844 与 360×780 四个视口的交互与数据口径回归，外加 1536×864 / 390×844 / 360×780 三档词云稳定性检查，以及 1920 / 1400 / 1280 / 1041 四档左侧目录间距与响应式检查，共 110 项全部通过，无 console 错误；本地预览 `http://127.0.0.1:4173/` 正常。
- **待上线**：本地 Git 已初始化 `main` 分支并完成提交（工作区干净），`origin` 已指向 `https://github.com/HChenZ/doublee-teahouse-2026.git`。尚未推送到 GitHub，GitHub 仓库与 Pages 也尚未创建 / 开启，公网地址需上线后验证。
- **后续调整方式**：页面与海报都由 `report.json` 驱动，文案、图表与图片可直接替换；后续只做文案、视觉与选图等细节微调，不需要重写页面。

---

## 本地运行

环境要求：Node.js 22 及以上（当前使用 Node 26 验证）。

```bash
cd "C:\Nebula\HChenZ\DoublEE Teahouse\2026\doublee-teahouse-2026"
npm install          # 首次运行
npm run dev          # 开发预览 http://127.0.0.1:5173/
```

验证生产构建：

```bash
npm run check        # TypeScript 类型检查
npm run build        # 输出到 dist/（相对路径 base './'，可直接静态托管）
npm run preview      # 本地预览构建结果 http://127.0.0.1:4173/
```

`dist/` 是纯静态文件，构建与部署均由 GitHub Actions 完成，不需要手动上传；也可以临时用于本地预览。

---

## 部署到 GitHub Pages（项目站点）

目标地址：`https://hchenz.github.io/doublee-teahouse-2026/`，对应公开项目仓库 `HChenZ/doublee-teahouse-2026`。仓库根目录就是 `doublee-teahouse-2026/` 本身——**只提交这个目录**，不要提交上级的群聊导出 JSON 和 `resources/`（原始聊天记录与图片）。项目已内置 `.github/workflows/deploy.yml`，推送到 `main` 后会自动执行 `npm ci`、类型检查、构建并发布 `dist/`。

当前部署状态：**本地已准备好，尚未上线**。本地 `main` 分支已有提交，`origin` 已指向 `https://github.com/HChenZ/doublee-teahouse-2026.git`；GitHub 上没有仓库或 Pages 尚未开启。

首次上线步骤（只需做一次）：

1. 在 GitHub 新建一个名为 `doublee-teahouse-2026` 的 **Public** 仓库，不要勾选初始化 README / .gitignore / License。
2. 在项目目录执行：
   ```bash
   git push -u origin main
   ```
3. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
4. 到仓库 **Actions** 页查看「部署到 GitHub Pages」工作流；完成后访问 `https://hchenz.github.io/doublee-teahouse-2026/`，确认页面、字体、头像与海报可正常加载，并核对分享封面地址为 `https://hchenz.github.io/doublee-teahouse-2026/media/og-cover.png`。
5. 之后每次修改只需提交并推送 `main`，工作流会自动重新部署：
   ```bash
   git add -A
   git commit -m "更新内容"
   git push
   ```

部署说明：

- 项目站点使用相对路径（`vite.config.ts` 中 `base: './'`），无需为仓库名改配置；项目站点仓库不要填写 CNAME。
- 构建时工作流通过 `SITE_URL=https://<用户名>.github.io/<仓库名>/` 把 `index.html` 的 `og:image` 换成绝对地址；如以后绑定自定义域名，同步修改 `.github/workflows/deploy.yml` 里的 `SITE_URL`。
- 当前 `index.html` 含 `noindex, nofollow`，搜索引擎不会收录；这是按「仅群内分享」制作的默认设置，需要被检索时再移除。
- 免费账号的 GitHub Pages 只支持**公开仓库**。公开仓库意味着 `src/data/report.json`（含成员昵称、发言摘录）、`scripts/curation.json`、头像与表情包都会随源码公开；`noindex` 只约束页面收录，不保护仓库，也不包含 QQ 号与 remark 真名。私有仓库启用 Pages 需要 GitHub Pro 等付费计划。

---

## 页面内容

| 章节 | 锚点 | 内容 |
| --- | --- | --- |
| 00 封面 | `#top` | 霓虹芯片群头像、主题标题、核心数字、滚动提示；左上角只显示「DoublEE茶馆 · 2026」，正文时间范围为“从 2025.12.31 到 2026.12.31”，右下角统计区间已移除 |
| 01 总量 | `#overview` | 年度总量与口径账本（时间精确到天）；数字增长 3200ms；逐月滚动叙事（1–12 月，sticky 舞台，移动端月份步骤条自动跟随） |
| 02 节律 | `#rhythm` | 12 个月月度条、365 天全年每日热力图（固定 2026-01-01 至 2026-12-31，桌面两行 / 手机三行，53 周不横向滚动，共 365 个有效日期格；2026-01-01 格子为并入的 152 条真人消息，点选后详情会注明来源）、24 小时发言表盘 |
| 03 群友 | `#people` | 6 个维度排行榜（随滚动切换，也可点击标签或方向键切换，小字为“点击上方维度，榜单会重新洗牌。”）、回复线路图（19 个节点全部可点选）、9 项年度头衔 |
| 04 词云 | `#words` | 87 词词云（全部 / AI 与工具 / 学业与工程 / 茶馆日常 随滚动切换，也可点击标签或方向键切换；选词联动详情；画面拥挤时右上角角标显示「在场 / 总数」，不再用会撑高布局的提示行，避免排版循环跳动）、群聊口头禅 |
| 05 留影 | `#moments` | 名场面（被回复最多的话）、18 张精选表情包灯箱、10 条群友分享链接（2–12 月） |
| 06 收盏 | `#closing` | 年度结语（日期精确到天）、居中单栏数据账本、自动生成的海报（1080×1440 PNG，可保存）；“关于这份报告”整块已移除，收盏徽章只保留群名与年份，海报底部不再显示统计区间 |

导航与交互：顶部 5 个章节选项已合并进左侧章节目录（`≥1400px` 编号 + 章节名；`1041–1399px` 仅编号；`≤1040px` 收进顶部目录抽屉），桌面端正文与页头为目录让出左侧留白，目录不再贴近内容；悬停目录时其余条目轻微缩小、悬停项与当前章节节点放大高亮；全站连续画布与跨章节柔光、阅读进度条、章节高亮、灯箱左右方向键翻页与 Esc 关闭、`prefers-reduced-motion` 降级。第 01、03、04 节滚动切换舞台不再显示“继续向下滚动”提示文字，仅保留进度条与页码。

---

## 目录结构

```text
doublee-teahouse-2026/
├─ .github/workflows/deploy.yml  GitHub Actions：类型检查、构建并部署到 GitHub Pages
├─ index.html                 页面标题与分享 meta（由 scripts/sync-meta.mjs 同步）
├─ vite.config.ts             base './'，开发端口 5173、预览端口 4173
├─ public/
│  └─ media/
│     ├─ avatar-group.webp    群头像（来自导出 JSON）
│     ├─ avatars/             19 位群友头像（按 UID 哈希命名，不暴露 QQ 号）
│     ├─ stickers/            18 张精选表情包 webp
│     └─ og-cover.png         1200×630 分享封面（由 scripts/build-og.mjs 生成）
├─ scripts/
│  ├─ build-data.mjs          导出 JSON + curation.json → report.json 与媒体资源
│  ├─ curation.json           人工策展：统计年份、别名、词云主题词、例句、名场面、书签、相册选图
│  ├─ sync-meta.mjs           把统计数字同步到 index.html 的标题 / description / OG
│  └─ build-og.mjs            用本机 Chrome / Edge 无头模式重绘分享封面
└─ src/
   ├─ data/report.json        页面唯一数据源（由 build-data.mjs 生成）
   ├─ components/             Header、ChapterRail、Hero、Overview、MonthStory、Rhythm、People、Words、Moments、Closing 等
   ├─ lib/                    types、report 工具、poster.ts（Canvas 海报）
   ├─ styles/                 base / hero / overview / rhythm / people / words / moments / closing
   ├─ hooks.ts                useCountUp、usePinnedProgress、useInView、useSectionSpy、useScrollLock 等
   ├─ App.tsx / main.tsx      入口
   └─ ...
```

本地调试用的 `scripts/debug-quotes.json`、`dist/`、`node_modules/` 不提交到仓库；原始群聊导出 JSON 与 `resources/` 位于项目目录外，也不提交。

---

## 数据与统计口径

- **数据来源**：QQChatExporter 导出的群聊 JSON 与其 `resources/` 目录。
- **统计区间（固定写死）**：时间边界固定按 `2025-12-31 00:00` 至 `2026-12-31 00:00` 计算（常量定义在 `scripts/build-data.mjs` 顶部的 `PERIOD_START_DATE`、`PERIOD_END_DATE` 等），不再根据首末消息时间推算；对外展示、海报与分享文案统一精确到天，写作 **2025.12.31 — 2026.12.31**。`meta.periodStart / meta.periodEnd` 保存带 `00:00` 的边界值供内部口径使用，`meta.periodLabel / meta.periodShort` 为日期区间。页面不显示版本标签。
- **自然日与热力图**：按 2026 自然年计 365 天（热力图固定展示 2026-01-01 至 2026-12-31，共 53 周、371 格，其中 365 个有效日期格）；195 天有消息、170 天安静。2025-12-31 的 152 条真人消息并入 2026-01-01 后，热力图上 1 月 1 日为 152 条；全年峰值仍为 12 月 22 日（236 条）。
- **统计年份与跨年并入**：`scripts/curation.json` 的 `year` 指定报告年份（当前为 `2026`）。导出中 2025-12-31 共 157 条记录：152 条真人消息、1 条 Q 群管家、4 条系统消息；152 条真人消息并入 2026 年 1 月（按 2026-01-01 计入每日与月度统计），其余 5 条系统消息 / Q 群管家仍按年份过滤、不计入统计。对应字段为 `stats.mergedYearEndMessages`（152）、`stats.mergedYearEndSourceDate`（`2025-12-31`）、`stats.mergedYearEndTargetDate`（`2026-01-01`）与 `stats.excludedOutOfYear`（5）。数据账本与热力图 1 月 1 日详情均会说明这部分并入消息。页面展示的统计区间仍按上面的固定区间展示；聊天记录视为完整，不补导 2026-12-31。
- **身份识别**：按 UID 识别成员；默认只展示群名片 / 昵称，不显示 QQ 号与 remark 真名。  
  当前别名映射在 `scripts/curation.json` 的 `aliases` 中：
  - `2171780558` → 「湖大电气」
  - `3437855713` → 「WKR」
  - `Jiahe Fu` 的 UID → 「Jiahe Fu」
- **时间**：全部按北京时间（UTC+8）归类。
- **消息口径**：排除系统消息、撤回提示与「Q群管家」；转发按 1 条计；一条消息里的多张图片按图片元素分别计数；词云只使用 `curation.json` 的领域词表，不自动切词。
- **页面不展示**：QQ 号、remark 真名、完整聊天原文（词云例句为人工挑选并经脚本核对确实存在于群聊中的短句；名场面 3 条来自 `curation.json` 指定消息）。头像文件按 UID 哈希命名、`report.json` 不写入成员 `uin`，静态资源路径中也不包含 QQ 号。
- 当前数字：原始导出 5,925 条 = 2026 年记录 5,768 条 + 2025-12-31 并入 1 月的真人消息 152 条 + 未计入 5 条（非 2026 年系统 / Q 群管家）；2026 年记录排除系统消息 / 撤回提示 158 条、Q 群管家 12 条后为 5,598 条，加上并入的 152 条，真人发言共 **5,750** 条；19 人；195 个活跃日 / 365 个自然日（170 天安静）；平均每活跃日 29.5 条、日均 15.8 条；峰值日 12 月 22 日（236 条）；最热月 12 月（1,512 条，占 26.3%）；1 月 493 条（占 8.6%，含并入的 152 条）；回复关系 336 条边（回复消息 377 条）；图片元素 1,187 次（表情包 782 / 照片 405）；词云 87 词；表情包 18 张；书签 10 条；名场面 3 条。
- 2026 各月真人发言：1 月 493、2 月 61、3 月 545、4 月 274、5 月 264、6 月 418、7 月 206、8 月 55、9 月 160、10 月 873、11 月 889、12 月 1,512。

---

## 更新数据

页面、海报、词云、榜单、标题与 OG 描述都会跟随 `report.json` 更新，**不需要改页面代码**：

1. 用 QQChatExporter 重新导出群聊 JSON，把 JSON 与 `resources/` 放到 `C:\Nebula\HChenZ\DoublEE Teahouse\2026\`（或任意目录）。
2. 运行数据脚本：
   ```bash
   npm run data                        # 自动读取工作区根目录最新的 group_DoublEE*.json
   # 或指定文件：
   npm run data -- "D:\exports\group_DoublEE茶馆_xxx.json"
   ```
   脚本会重新生成 `src/data/report.json`、头像与 `public/media/stickers/`，并自动同步 `index.html` 的标题与分享描述。  
   统计区间固定写在 `scripts/build-data.mjs` 顶部，不会随导出文件的起止时间变化；如需修改展示区间，改 `PERIOD_START_DATE` / `PERIOD_END_DATE` 后重跑即可。跨年口径由 `scripts/build-data.mjs` 顶部的 `PREV_YEAR_END_DATE` / `MERGE_TARGET_DATE` 控制：上一年 12-31 的真人消息并入报告年 1 月 1 日统计（系统消息与 Q 群管家仍按年份过滤），当前并入 152 条。
3. 如有新增表情包、名场面、链接或热词，按需更新 `scripts/curation.json`：  
   - `gallery`：相册保留哪些图片（填导出 JSON 中的资源路径；不填则只展示已选 18 张）  
   - `quotes`：名场面消息 id  
   - `bookmarkMatchers`：从分享卡片中挑出的链接标题关键词  
   - `themes` / `examples`：词云词表与例句  
   - `aliases`：需要脱敏或统一的昵称  
   - `year`：参与统计的消息年份
4. 重新生成分享封面（需要本机装有 Chrome 或 Edge；失败不影响页面）：
   ```bash
   npm run og
   ```
5. 重新检查与构建：
   ```bash
   npm run check && npm run build
   npm run preview
   ```

---

## 后续细节调整与待办

- **上线（唯一阻塞项）**：创建公开仓库 `doublee-teahouse-2026` 后执行 `git push -u origin main`，并在仓库 **Settings → Pages** 选择 **GitHub Actions**；上线后验证公网页面、资源加载与 `og:image` 绝对地址。
- **内容微调**：18 张表情包与 3 条名场面为人工审核后的定稿，可继续增减或替换；替换后重跑 `npm run data`、`npm run og`、`npm run build` 即可。
- **分享范围**：当前保持 `noindex, nofollow` 与公开仓库的「仅群内分享」设定；若之后希望被搜索收录，再移除 `index.html` 中的 `robots` 限制。
- **已定口径**：2025-12-31 的 152 条真人消息已并入 2026 年 1 月统计（按 2026-01-01 计入每日与月度数据）；当日 4 条系统消息与 1 条 Q 群管家未计入。如需调整并入日期或口径，修改 `scripts/build-data.mjs` 的 `PREV_YEAR_END_DATE` / `MERGE_TARGET_DATE` 并重新核验所有展示数字。
