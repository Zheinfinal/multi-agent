# AI问答工作台内部工程审计报导

审计日期：2026-04-19  
审计口径：按“可部署到共享环境或公网”的上线基线执行，不按作者本机自用放宽。  
审计方式：只读审计，不修改代码，不做破坏性验证，不做真实攻击利用。

## 结论

当前仓库应归类为“可本机运行原型”，不是“可直接公网发布版本”。

上线判定分级：

- `不能公网发布`：当前状态下直接暴露公网会带来源码、密钥、数据库、上传文件和会话数据泄露风险，同时缺少最基本的发布工程和质量门禁。
- `可本机演示`：在作者本机、`127.0.0.1`、本地 SQLite 和本地 uploads 条件下可运行，可用于内部演示和交互打磨。
- `修完 P0 后才允许小范围灰度`：必须先收口暴露面、补鉴权和发布基线，再讨论灰度。

## 主项目与审计单元

本仓库只识别出 `1` 个主项目，不存在多个独立可上线项目。

- 主项目：`AI问答工作台`
- 技术形态：`Node 单进程 + 静态前端 + 本地 SQLite + 本地 uploads`

本次审计按以下子系统归类：

1. 前端工作台壳与交互语义：`index.html`、`app.js`、`styles.css`、`assets/`
2. HTTP API、SSE、静态资源与上传入口：`server.js`
3. 模型、联网搜索、图片生成接入层：`backend/ai-service.js`、`backend/models.js`
4. SQLite、文档解析、上传文件生命周期：`backend/database.js`、`backend/document-parser.js`、`data/`
5. 浏览器验收脚本、回归资产、质量门禁：`tmp-browser-check/`
6. 部署基线、依赖管理、仓库卫生、运行边界：根目录工程文件与临时产物

## P0 / P1 上线阻断项

### P0-1 静态资源服务直接暴露整个工作树

- 证据：`server.js:3146-3152`
- 现状：非 `/api/*` 请求直接以 `ROOT_DIR` 为静态根目录，只有 `/uploads/` 切到 `UPLOADS_DIR`，没有 `public/` 隔离，也没有 dotfile / 数据库 / 日志 denylist。
- 影响：
  - `/.env.local`
  - `/data/workbench.sqlite`
  - `/server.js`
  - `/.git/*`
  - 根目录日志、截图、trace、审计文档
  都可能被直接下载。
- 阻碍上线原因：这是公网级别的直接泄露面，不是“配置不优雅”，而是部署后即存在源码、密钥和数据泄露风险。
- 修复方向：改成显式 `public/` 或 allowlist 静态根，只暴露 `index.html`、`app.js`、`styles.css`、`assets/`、`vendor/optional/` 和受控上传访问入口。

### P0-2 API 匿名可调用且 CORS 全开

- 证据：
  - 路由入口：`server.js:113-116`
  - 会话读取：`server.js:213-220`
  - JSON 响应：`server.js:3326-3332`
  - CORS：`server.js:3340-3343`
- 现状：接口没有任何入站鉴权或会话隔离，JSON 和 SSE 默认 `Access-Control-Allow-Origin: *`。
- 影响：
  - 任意客户端可读写会话、组织、标签、上传、图片生成和联网搜索入口
  - 一旦绑定 `0.0.0.0` 或挂到反代，服务端模型额度和业务数据可被外部直接消耗或读取
- 阻碍上线原因：这是安全边界缺失，不是登录功能未完成。
- 修复方向：先做服务端鉴权、会话隔离、来源域 allowlist、速率限制和审计日志，再谈外部部署。

### P0-3 `package.json` 非法，标准 Node 发布入口失效

- 证据：
  - 文件内容：`package.json`
  - 描述字段少了结尾引号，`ConvertFrom-Json` 报 `':' or '}' expected`
- 现状：根 `package.json` 不是合法 JSON，标准的 `npm install` / `npm start` / 平台自动识别流程不可靠。
- 阻碍上线原因：发布链路的基础清单文件已损坏，构建不可复现。
- 修复方向：先修正 JSON，再补 `engines`、lockfile、统一 `check` / `verify:browser` 等脚本入口。

### P1-1 上传内容公开暴露，且允许主动内容挂载到同源

- 证据：
  - 上传持久化：`server.js:821-829`
  - 文档类型接受条件：`server.js:854-858`
  - 上传目录公开缓存：`server.js:3181-3184`
- 现状：
  - 上传内容落到 `data/uploads`
  - `/uploads/*` 直接公开
  - 上传目录使用 `public, max-age=31536000, immutable`
  - 当前 `data/uploads` 已有 `32` 个文件，约 `19.4 MB`
  - `staged/` 下已有 `9` 个目录长期滞留
- 风险：
  - 上传内容与文档抽取文本长期落盘
  - 旧 URL 可持续访问
  - 基于扩展名回传内容类型，存在把主动内容挂到同源的风险
- 阻碍上线原因：这是隐私留存、受控下载和同源内容安全的组合问题。
- 修复方向：上传内容改成受控下载或对象存储短时签名 URL，区分 staged 与正式存储，并加 TTL 清理。

### P1-2 主资源 `no-store`、无压缩、默认预加载大体积可选运行时

- 证据：
  - 静态缓存头：`server.js:3181-3189`
  - 可选样式注入：`index.html:658-666`
  - 可选脚本清单：`index.html:692-699`
  - idle 顺序加载：`index.html:918-925`
- 现状：
  - 根静态资源统一 `Cache-Control: no-store, no-cache, must-revalidate`
  - 服务端未见压缩协商
  - `app.js` 约 `598,961 B`
  - `styles.css` 约 `225,927 B`
  - `vendor/optional/` 总量约 `6,327,162 B`
  - 其中 `vendor/optional/mermaid/mermaid.min.js` 单文件约 `3,164,970 B`
- 阻碍上线原因：这会把每次访问都打成近似冷启动，正式上线后的首屏、热启动和弱网体验都不成立。
- 修复方向：给主资源做缓存策略和压缩，按能力触发懒加载 optional runtime，而不是默认空闲时全量拉起。

## 子系统审计结果

### 1. 安全与数据边界

- `server.js:3146-3152`：静态根目录错误，暴露整个工作树。
- `server.js:213-220`、`server.js:3326-3343`：会话与其他 API 匿名可调用，且跨源可读。
- `backend/document-parser.js:176-180`、`backend/document-parser.js:319-322`：对攻击者可控压缩流直接 `inflateRawSync` / `inflateSync`，没有解压后大小上限，也没有 worker 隔离。
- `backend/ai-service.js:1919-1927`：上游错误信息会被转成前端可见消息，并进入数据库和日志。
- `backend/database.js:1158-1166`、`backend/database.js:1206-1214`、`backend/database.js:2035-2037`：数据库记录删除与文件清理不是原子操作，用户已删除文件可能继续留在磁盘并可被旧 URL 访问。

结论：当前安全与数据边界不足以支持任何公网场景。

### 2. 部署与依赖基线

- `package.json` 非法 JSON。
- 缺失：
  - `README.md`
  - `.github/`
  - `vercel.json`
  - `Dockerfile`
  - `.nvmrc`
  - `.node-version`
  - `package-lock.json`
  - `pnpm-lock.yaml`
  - `yarn.lock`
- `git log --oneline -1` 返回 `fatal: your current branch 'master' does not have any commits yet`
- `git status --short --ignored` 显示源码和大量产物均为未纳入版本控制状态
- `server.js:110` 使用 `HOST` / `PORT` 组合 URL；审计中确认默认运行依赖本地回环地址、SQLite 和本地 uploads
- `backend/database.js:6` 使用 `node:sqlite`
- `backend/database.js:27` 开启 WAL

结论：当前不是一个可复现、可交接、可标准部署的工程形态。

### 3. 性能与前端成熟度

- `index.html:692-699`、`index.html:918-925`：高亮、Markdown、数学、几何、KaTeX、Mermaid 等可选能力默认会被空闲加载。
- `app.js:11379-11387`、`app.js:11616-11624`：消息签名和 patch 流程仍随会话体量增长而扩大开销。
- `app.js:9037-9045`：几何卡刷新采用整板重建。
- `styles.css` 统计：
  - `@keyframes`: `56`
  - `infinite`: `50`
  - `backdrop-filter`: `41`
  - `box-shadow`: `247`
- `styles.css:155-163`、`styles.css:8810-8818` 说明已有 Quark 兼容和 reduced-motion 兜底，但默认视觉路径合成成本仍偏高。

结论：基础聊天链路可继续打磨，但当前性能策略不足以支撑正式上线后的冷启动、弱网和长会话场景。

### 4. 质量门禁与回归能力

- `tmp-browser-check/browser-check.js:5-8`、`tmp-browser-check/workbench-ui-check.js:4-7`：依赖本地 `127.0.0.1:3000`、`127.0.0.1:9223` 和手工开启的 CDP Chrome。
- `tmp-browser-check/browser-check.js:1085-1093`、`tmp-browser-check/workbench-ui-check.js:266-274`：脚本会收集 `consoleEntries`、`pageErrors` 和截图，但不是严格失败门禁。
- `tmp-browser-check/problem-state-verify.js:452-460`：新链路验证需要额外环境变量显式开启。
- `tmp-browser-check/targeted-verify.js:6`：脚本硬编码单个 `targetConversationId`。
- 现有 `tmp-browser-check/workbench-ui-summary.json` 表明最近一次 UI 检查没有新的 `consoleEntries` 和 `pageErrors`，但它仍是本地冒烟资产，不是发布门禁。

结论：现有验证资产有价值，但仍属于作者本地驱动的专项回归，不是标准化上线质量体系。

### 5. 仓库卫生与运行边界

- 根目录可见运行产物数量约 `76` 个，总体积约 `22.6 MB`
- 典型产物包括：
  - `*.log`
  - `*.png`
  - `startup-trace.json`
  - `chrome-dom.html` / `current-dom.html`
  - `.codex-browser-profile/`
  - `.tmp-*` 目录
- `.gitignore` 仅覆盖 `data/`、`.env*`、`*.sqlite` / `*.db` 等少量条目，未覆盖绝大多数调试和验收产物。

结论：仓库当前混杂源码、运行数据、验收截图、trace 和浏览器 profile，不适合多人协作或标准发布。

## 浏览器与 UI 壳层结论

前端专项结论本次以静态结构检查和现有浏览器验收产物补足，不把无证据的主观 UI 意见升级为 blocker。

已确认的正向事实：

- `index.html` 已具备基本语义结构：`aside`、`nav`、`header`、`main`、按钮和若干 `aria-*`
- 最近一次 `tmp-browser-check/workbench-ui-summary.json` 没有新的 `consoleEntries` 和 `pageErrors`
- 工作台首页、侧栏、会话壳层和说明面板最近一次冒烟验收可通过

已确认的上线不足：

- 前端主包过大且默认预加载过多 optional runtime
- 长会话 patch、图形与几何刷新策略仍偏重
- 现有 UI 验收偏功能冒烟，不覆盖性能和发布基线

## 最终上线结论

当前版本不适合公网发布。最硬的阻断点不是“还没美化完”，而是以下五项：

1. 静态根目录暴露整个工作树
2. API 匿名可调用且 CORS 全开
3. `package.json` 非法，发布入口损坏
4. 上传内容公开暴露且留存语义失控
5. 主资源传输策略过差，默认预加载大体积可选运行时

在这些问题修复前，建议只保留为作者本机或受控内网演示环境。

## 修复顺序

固定建议顺序如下，不建议颠倒：

1. 先收口暴露面和鉴权
   - 改静态根目录
   - 收敛 CORS
   - 增加入站鉴权、速率限制、审计日志
2. 再补标准部署入口与环境边界
   - 修复 `package.json`
   - 增加 lockfile、Node 版本文件、README、统一检查脚本
   - 明确单机版与正式版运行边界
3. 再治理上传与留存语义
   - staged 生命周期
   - 正式存储位置
   - 受控下载
   - 删除与清理原子性
4. 最后补性能和质量门禁
   - 静态资源缓存与压缩
   - optional runtime 真正按需加载
   - 浏览器回归改成可无人值守、可失败退出的统一门禁

## 审计备注

- 本次审计不包含代码修复，也不代表问题已被利用，只代表这些问题已经达到阻碍公网发布的程度。
- 该仓库目前最合适的定位是：继续作为工作台产品原型打磨，而不是直接作为正式线上版本交付。
