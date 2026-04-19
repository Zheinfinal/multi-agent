# AI问答工作台整项目审计报导

审计日期：2026-04-20  
审计口径：按“可部署到共享环境或公网”的上线基线执行，不按作者本机自用放宽。  
审计方式：只读审计，结合代码检查、接口验证、浏览器验收产物复核与运行态取证；不修改业务逻辑，不做破坏性验证。  
项目归类：`1` 个主项目，形态为 `Node 单进程 + 静态前端 + 本地 SQLite + 本地 uploads`。

## 结论

当前仓库仍归类为“可本机运行原型”，不是“可直接公网发布版本”。

上线判定：

- `不能公网发布`：当前状态。
- `可本机演示`：当前可行。
- `修完 P0 后才允许小范围灰度`：可作为下一阶段目标。

## P0 / P1 上线阻断项

### P0-1 整个后端接口匿名开放，且 API 对任意来源开放 CORS

- 风险级别：`P0`
- 影响面：任何能访问服务端口的脚本或网页都可直接读取会话、写入组织、上传文件、触发模型调用和联网搜索。
- 代码证据：
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:113) 对所有 `/api/*` 请求统一加 CORS 并直接进入 API 分发。
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:132) 开放了模型、会话、上传、图片、artifact 等入口。
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:3389) 将 `Access-Control-Allow-Origin` 固定为 `*`，并允许 `GET,POST,PATCH,DELETE,OPTIONS`。
  - 运行态证据：`GET /api/conversations` 返回 `200`，响应头含 `Access-Control-Allow-Origin: *`；`OPTIONS /api/conversations` 返回 `204`，同样开放全部方法。
- 为什么阻碍上线：没有用户身份、会话隔离、成本边界和来源限制，放到共享网络就是可直接滥用的开放后端。
- 修复方向：在 API 分发前引入强制鉴权；收紧 CORS 到受信任 origin；为所有写接口增加身份与权限边界。

### P0-2 静态文件根目录直接指向整个工作树，运行中已可公开读取非前端文件

- 风险级别：`P0`
- 影响面：项目根目录下的清单文件、审计报导、浏览器验收摘要、截图等都可被 HTTP 直接访问。
- 代码证据：
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:26) 把 `ROOT_DIR` 设为仓库根目录。
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:129) 对所有非 `/api/*` 请求进入静态资源服务。
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:3195) 在非 `/uploads/*` 情况下直接以 `ROOT_DIR` 为静态根目录。
- 运行态证据：
  - `GET /package.json` 返回 `200`。
  - `GET /PROJECT_AUDIT_2026-04-19.md` 返回 `200`。
  - `GET /tmp-browser-check/workbench-ui-summary.json` 返回 `200`。
- 为什么阻碍上线：这不是“前端资源目录暴露”，而是“工作树暴露”。任何被放在仓库根的运行产物、日志、报表和辅助文件都成了公开面。
- 修复方向：静态服务根目录改成最小必要的 `public`/构建产物目录；根目录下的调试与报导文件不应被 Web 直接访问。

### P0-3 上传文件与提取文本可通过 `/uploads/*` 公开直读，且带长期公共缓存

- 风险级别：`P0`
- 影响面：上传文档、文本附件、提取出的纯文本都能被公开 URL 直接访问，且会被浏览器/CDN 长时间缓存。
- 代码证据：
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:821) 上传内容统一写入 `data/uploads/staged/...`。
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:863) 文档解析会额外写出 `.extracted.txt`。
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:296) `buildUploadUrl` 直接生成 `/uploads/...` 外链。
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:3230) `/uploads/*` 响应头固定为 `public, max-age=31536000, immutable`。
- 运行态证据：
  - 当前 `data/uploads` 下共有 `32` 个文件、约 `18.5 MB`，`staged` 下残留 `9` 个目录。
  - `GET /uploads/staged/upload-1775719497230-3dc8074e/1775719497231-c147270c-codex-upload-test.txt` 返回 `200`，正文可读。
  - `GET /uploads/staged/upload-1775719573538-4ec7a313/1775719573538-dd353161-codex-upload-test.extracted.txt` 返回 `200`，正文可读，且 `Cache-Control: public, max-age=31536000, immutable`。
- 为什么阻碍上线：这已经不是“理论上的隐私风险”，而是当前运行服务可直接把上传原文和提取文本公开发出去。
- 修复方向：上传与提取文本移出公开静态目录；通过受鉴权保护的下载接口按会话授权访问；默认不对敏感上传内容下发长期公共缓存。

### P1-1 `package.json` 非法，标准 Node 工具链和部署平台无法可信使用仓库入口

- 风险级别：`P1`
- 影响面：包管理器、CI、部署平台、依赖检查和脚本执行链都无法把当前仓库当作正常 Node 项目处理。
- 代码证据：
  - [package.json](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/package.json:5) 的 `description` 行缺少正确结尾引号，当前文件不是合法 JSON。
- 运行态证据：
  - `ConvertFrom-Json` 解析 `package.json` 失败，报错为 `':' or '}' expected`。
- 为什么阻碍上线：只要 manifest 不合法，任何标准安装、锁定、审计、构建或平台探测都不可信。
- 修复方向：先修复为合法 UTF-8 JSON，再补最小工业脚本面，例如 `start`、`dev`、`check`、验证脚本入口。

### P1-2 仓库没有可复现的安装、运行、部署合同

- 风险级别：`P1`
- 影响面：换机器、交给他人、接入 CI/CD 或迁移到托管平台时，无法确定一致的启动方式和环境要求。
- 证据：
  - 缺失 `README`。
  - 缺失 lockfile：`package-lock.json`、`pnpm-lock.yaml`、`yarn.lock`、`bun.lock*` 均不存在。
  - 缺失 Node 版本文件：`.nvmrc`、`.node-version` 均不存在。
  - 缺失部署描述：`.github/`、`vercel.json`、`Dockerfile`、`docker-compose*.yml` 均不存在。
  - [run-server.ps1](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/run-server.ps1:1) 是本机 Windows 便利脚本，不是可移植合同。
- 为什么阻碍上线：项目现在依赖“作者机器上已经知道怎么跑”，而不是依赖仓库元数据。
- 修复方向：补 README、锁文件、Node 版本约束和明确的部署目标；把 PowerShell 脚本降级为辅助工具，而不是唯一运行入口。

## 重要次级问题

### 安全与数据边界

#### P1-3 暂存上传不会自动提升或过期清理，当前已有长期滞留

- 风险级别：`P1`
- 代码证据：
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:827) 上传统一先写入 `staged/<upload-id>/...`。
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:886) 上传成功后直接返回附件，不做提升。
- 运行态证据：当前 `data/uploads/staged` 下有 `9` 个残留目录。
- 影响：未发送、发送失败或遗忘的上传内容长期滞留，包含原文件与提取文本。
- 修复方向：给 `staged/` 建 TTL 清理；仅在消息真正提交时提升到正式会话存储。

#### P1-4 上游错误被直接回传，且对外文案已有乱码和内部接入提示

- 风险级别：`P1`
- 代码证据：
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:93) `error.expose` 为真时直接把 `error.message` 返回 API。
  - 子系统检查已确认 `backend/ai-service.js`、`backend/document-parser.js`、`backend/database.js` 存在对外错误文案编码漂移。
- 影响：上游供应商报错、内部配置提示和乱码一起暴露给用户，既泄漏实现细节，也损坏可运营性。
- 修复方向：对外只返回稳定错误码与产品级文案；原始 provider 错误只记日志。

#### P2-1 文档解析对压缩流没有解压预算，存在资源消耗型攻击面

- 风险级别：`P2`
- 代码证据：后端专项检查确认 `backend/document-parser.js` 对 DOCX/PDF 压缩流直接解压，缺少输出字节与 CPU 预算。
- 影响：构造型压缩文件可在 30MB 上传上限内制造远高于体积的内存与 CPU 压力。
- 修复方向：增加解压预算、条目预算、超时和隔离 worker，或改用自带 zip-bomb 防护的成熟库。

### 前端成熟度与产品验收

#### P1-5 浏览器验收脚本没有真正覆盖“已联网核对”的来源面板

- 风险级别：`P1`
- 代码证据：
  - [app.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/app.js:10807) 实际类名是 `message__search-panel`。
  - [workbench-ui-check.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/workbench-ui-check.js:502) 验收脚本却查找 `.message-search-panel`。
  - [workbench-ui-summary.json](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/workbench-ui-summary.json:83) 在可见联网核对文本下仍记录 `hasSearchPanel: false`。
- 影响：最关键的“来源面板是否渲染”没有被自动门禁覆盖，相关 UI 回归可能带绿灯通过。
- 修复方向：改成真实选择器，并将“联网核对消息必须出现来源面板或 fallback 标记”设为硬断言。

#### P1-6 自动路由专项截图已明显虚化，但脚本仍判定通过

- 风险级别：`P1`
- 证据：
  - [auto-task-router-check.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/auto-task-router-check.js:596) 与 [auto-task-router-check.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/auto-task-router-check.js:646) 在状态成立后立即截图，没有等待视觉稳定。
  - [auto-task-router-summary.json](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/auto-task-router-summary.json:1) 仍返回成功。
  - 实际截图 [auto-route-hero-template.png](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/auto-route-hero-template.png) 与 [auto-route-tool-menu-research.png](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/auto-route-tool-menu-research.png) 呈现整屏失焦，而常规首页截图 [workbench-home.png](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/workbench-home.png) 清晰。
- 影响：专项回归当前只能证明参数被抓到了，不能证明 UI 真正可用。
- 修复方向：在截图前等待转场结束，并为至少一张关键截图加入视觉稳定断言。

#### P2-2 首页品牌只存在于图片里，首页语义标题不足

- 风险级别：`P2`
- 代码证据：
  - [index.html](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/index.html:309) hero 主字标 `alt=""`。
  - [index.html](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/index.html:413) 输入区字标同样 `alt=""`。
  - [workbench-ui-summary.json](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/workbench-ui-summary.json:16) 首页 `heroBrand` 为空。
- 影响：视觉品牌很强，但辅助技术用户在首页拿不到等价的主识别文本。
- 修复方向：补真正的文本标题或为主字标提供非装饰性替代文本。

#### P2-3 历史页筛选控件焦点反馈偏弱，键盘体验不稳

- 风险级别：`P2`
- 代码证据：
  - [styles.css](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/styles.css:1916) 搜索框移除了默认 `outline`。
  - [styles.css](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/styles.css:1925) 只提供很弱的 `:focus` 阴影。
  - [styles.css](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/styles.css:2072) 下拉选择器同样 `outline: none`，未见等价 `:focus-visible`。
- 影响：历史管理场景下，键盘用户更容易丢失焦点位置。
- 修复方向：补齐明确的 `:focus-visible` 样式。

#### P2-4 用户可见文案仍有乱码

- 风险级别：`P2`
- 代码证据：
  - [index.html](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/index.html:594) 提示词库关闭按钮 `aria-label` 乱码。
  - [index.html](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/index.html:596) 与 [index.html](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/index.html:622) 可见关闭 glyph 显示为 `脳`。
  - [workbench-ui-summary.json](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check/workbench-ui-summary.json:12) 等多处验收摘要内容出现大面积乱码。
- 影响：这是直接伤信任的表层回归，也会影响读屏和自动验收可读性。
- 修复方向：统一回到 UTF-8 文本源，并把关键文案无乱码纳入验收。

### 性能与交付面

#### P1-7 主资源默认 `no-store`，且可选运行时在空闲时整体预加载

- 风险级别：`P1`
- 代码证据：
  - [server.js](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/server.js:3233) 对非上传静态资源统一设置 `no-store, no-cache, must-revalidate`。
  - [index.html](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/index.html:661) 页面空闲后就开始加载 Highlight、KaTeX、JSXGraph 等可选样式。
  - [index.html](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/index.html:693) 页面空闲后继续加载 Highlight、Marked、MathJS、JSXGraph、KaTeX 等可选脚本。
  - 当前主文件体积：`app.js` 约 `612,938` 字节，`styles.css` 约 `226,286` 字节，`server.js` 约 `117,224` 字节。
- 影响：浏览器和中间层无法有效复用主资源缓存，而页面又会在空闲时拉起一批重型可选运行时，首轮和回访成本都偏高。
- 修复方向：将静态主资源改为版本化强缓存；只按需加载数学、代码高亮、图形相关运行时，不要默认整批预热。

#### P2-5 仓库根目录沉积大量调试产物，当前没有干净基线

- 风险级别：`P2`
- 证据：
  - 当前仓库没有任何 commit，`git log` 报 `master does not have any commits yet`。
  - `git status` 显示整个仓库基本处于未跟踪状态。
  - 仓库根目录当前有 `91` 个文件，约 `22.55 MB`；其中 `startup-trace.json` 单文件约 `15.76 MB`。
  - `.gitignore` 尚未覆盖大量根目录截图、日志、临时 HTML/JSON 产物。
- 影响：审计、协作、打包和发布差异面都被临时文件噪声放大。
- 修复方向：先建立干净基线提交，把调试/验收产物收口到明确忽略目录。

## 合并去重说明

- “编码乱码”在顶层、前端、后端三个边界都被重复命中，已合并为一个跨层问题：仓库文本源、错误文案和验收产物编码链不稳定。
- “浏览器回归不可靠”在前端和顶层同时命中，已拆成两个明确问题：
  - 来源面板选择器错误，属于功能覆盖缺口。
  - 自动路由截图虚化仍通过，属于视觉稳定性缺口。
- “上传暴露”与“内部文本路径返回”没有合并成更重结论，因为本次运行态已经证明 `/uploads/*` 可直接公开读取；而 `textStoragePath` 回传在当前数据库样本中未命中，保留为代码路径风险，不上升为单独已利用事实。

## 未证实但需要继续核验的点

- 当前是否还有外层网关、私网或反向代理做认证/限流兜底；在仓库代码内看不到。
- 文档解析压缩流的资源消耗问题还未做受控压测，只能认定为高概率攻击面，暂未量化。
- 当前数据库样本里没有命中已持久化消息携带 `textStoragePath` 的记录，因此这一条以代码路径风险计，不作为本次已现场利用结论。

## 修复顺序

1. 先收口暴露面和鉴权：API 鉴权、CORS、静态根目录、`/uploads/*` 访问控制。
2. 再补标准部署入口与环境边界：修 manifest、加 README、锁文件、Node 版本、部署描述。
3. 然后治理上传与留存语义：`staged` TTL、正式提升、抽取文本存储与下载授权。
4. 最后补性能与质量门禁：修浏览器验收选择器和视觉稳定条件，修缓存策略，改为按需加载可选运行时，清理仓库噪声。
