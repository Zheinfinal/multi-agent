# AI 问答工作台项目审计

日期：2026-04-16  
审计范围：前端单页、题目模式、标准聊天流、SQLite 持久层、静态资源、运行时验证脚本、发布成熟度

## 1. 这次实际检查了什么

### 运行时验证
- 浏览器端完整跑通了题目模式主链路：
  `题眼卡 -> 问题链卡 -> 指导讲解 -> 查看标准解法 -> 刷新恢复`
- 浏览器验收结果保存在：
  - `tmp-browser-check/summary.json`
  - `tmp-browser-check/student-plan.png`
  - `tmp-browser-check/student-blueprint.png`
  - `tmp-browser-check/student-final-top.png`
  - `tmp-browser-check/student-final.png`
  - `tmp-browser-check/student-solution-sheet.png`
  - `tmp-browser-check/student-reload-top.png`
  - `tmp-browser-check/student-reload.png`
- 普通聊天流做了服务端直连验证：
  - `POST /api/conversations` 正常
  - `POST /api/conversations/:id/messages/stream` 正常返回 `200`
  - 返回消息成功落库，助手消息 `status=done`、`messageKind=standard`
- API 基线：
  - `GET /api/models` 返回 `200`
  - `GET /api/conversations` 返回 `200`

### 静态检查
- 使用 Node 对项目内 18 个 `.js` 文件做了 `--check` 语法检查，全部通过。

### 代码与结构检查
- 重点检查了：
  - `server.js`
  - `backend/database.js`
  - `backend/ai-service.js`
  - `app.js`
  - `styles.css`
  - `index.html`
  - `tmp-browser-check/browser-check.js`

## 2. 当前核心故事

这个项目当前的核心用户故事是：

> 用户从前端工作台输入问题或题目，前端调用 `/api/conversations/:id/messages/stream`，服务端组合历史、附件、提示词与模型调用，结果写入 SQLite，再回流到前端消息区和右侧工作区进行渲染。

题目模式在这个故事里是最复杂的一条支线：

> `problem_plan -> problem_blueprint -> standard`，其中 `standard` 再拆成中央“指导讲解”和右侧“标准完整解法”。

## 3. 已经确认成熟的部分

- 题目模式三阶段链路已经能稳定工作，且刷新后会话恢复正常。
- `problem_blueprint` 和 `solution-sheet` 的内容分离已经落地，视觉层级清晰。
- 标准解法右侧工作区可用，公式渲染正常。
- 数学公式二次打开会话的渲染问题已经解决。
- 浏览器端本轮复验没有发现新的 console error 或 page error。
- 普通聊天流至少已经确认能完成一次完整的服务端请求与落库。

## 4. 严重问题

### [S1] `server.js` 里存在重复定义的核心函数，属于高回归风险点

文件：
- `server.js:689`
- `server.js:762`

问题：
- `prepareMessageAttachments(...)` 被定义了两次。
- 第二个定义会覆盖第一个定义。

影响：
- 这是典型的“改了但没生效”风险点。
- 以后任何人如果只改前一个版本，运行时不会走那份逻辑。
- 这类重复定义已经不是代码风格问题，而是实打实的维护事故隐患。

建议：
- 立即合并成唯一权威实现。
- 给附件准备逻辑单独拆文件，并加最少一层单元测试。

## 5. 主要成熟度问题

### [S2] 项目没有正式质量门槛，当前质量主要靠人工巡检

文件：
- `package.json:7-9`

现状：
- 只有 `start`
- 没有 `dev`
- 没有 `lint`
- 没有 `test`
- 没有浏览器验收脚本入口

影响：
- 当前代码质量依赖人工执行 `node --check` 和临时脚本。
- 没有标准化的验收入口，后续接手者很难判断“改完到底算不算通过”。

建议：
- 至少补齐：
  - `dev`
  - `check`
  - `verify:browser`
- 把 `tmp-browser-check/browser-check.js` 纳入脚本体系，而不是只作为隐性工具存在。

### [S2] 数据层依赖 `node:sqlite` 实验特性，运行时已经出现警告

文件：
- `backend/database.js:5`
- 运行证据：`data/server-stderr.log`

现状：
- 使用 `const { DatabaseSync } = require("node:sqlite");`
- 启动日志里出现：
  `ExperimentalWarning: SQLite is an experimental feature`

影响：
- 这意味着当前数据层稳定性强依赖 Node 具体版本。
- 如果部署环境变化，数据库行为和兼容性存在不确定性。

建议：
- 如果这是长期项目，尽快评估改为更稳定的 SQLite 驱动或固定 Node 版本策略。

### [S2] 前端已经进入“大文件维护区”，回归风险持续走高

文件：
- `app.js`：约 14,270 行
- `styles.css`：约 8,808 行
- `server.js`：约 3,018 行

问题：
- 前端主逻辑、消息渲染、题目模式、工作区、组织管理、历史页、动效、复制交互都挤在单文件里。
- 样式同样是长文件叠加式演进。

影响：
- 小改动极易产生“牵一发而动全身”的副作用。
- 回归定位成本很高。
- 代码审查效率被明显拖慢。

建议：
- 前端至少先按职责拆为：
  - 会话与消息渲染
  - 题目模式
  - 工作区
  - 历史/组织
  - 公共 UI 与状态工具
- 样式拆为：
  - layout
  - message
  - problem-mode
  - artifact-workspace
  - history

### [S2] 存在明确的“未完成功能入口”，当前不适合称为完整产品

文件：
- `app.js:14933`
- `app.js:15379`
- `app.js:15384`
- `app.js:15408`
- `app.js:15412`
- `app.js:15416`

现状：
- 设置页、退出登录、账户页仍然只是 toast 占位：
  - “设置页将在后续版本接入”
  - “退出登录将在后续版本接入”
  - “账户页将在后续版本接入”

影响：
- 用户看得到入口，但点进去没有真实能力。
- 这会直接拉低产品成熟度感知。

建议：
- 两种做法二选一：
  1. 真的做完
  2. 先把入口完全隐藏，不要半成品暴露在正式界面里

### [S2] 仍有遗留入口和禁用逻辑并存，增加理解成本

文件：
- `app.js:15286`
- `app.js:15290`
- `app.js:15293-15308`

现状：
- `composerAttachmentButton`、`composerImageGenButton` 上还保留了“Legacy ... intentionally disabled”注释和旧路径痕迹。
- 但同一批控件下面又接了现行逻辑。

影响：
- 这会让后续维护者误判真实入口。
- 很容易在继续改功能时重新踩进旧分支。

建议：
- 清掉遗留禁用分支。
- 只保留当前正式路径。

## 6. 可见的产品与可用性问题

### [S2] Toast 对屏幕阅读器不友好

文件：
- `index.html:612`
- `app.js:11676-11685`

问题：
- toast 容器只是普通 `<div>`
- 没有 `role="status"` 或 `aria-live`

影响：
- 键盘和读屏用户收不到系统反馈。
- 当前项目大量关键反馈都依赖 toast，这个缺口不是边角问题。

建议：
- 至少改成：
  - `role="status"`
  - `aria-live="polite"`
  - 必要时加 `aria-atomic="true"`

### [S2] 历史页筛选下拉移除了原生 outline，但没有补回同等级焦点态

文件：
- `styles.css:2035-2043`
- `styles.css:2017-2026`

问题：
- `.history-page__select` 直接 `outline: none;`
- 包裹层没有 `:focus-within` 补偿

影响：
- 键盘用户焦点不清楚。
- 这类控件在历史页操作密度很高，缺少焦点态会明显影响使用。

建议：
- 给 `.history-page__select-wrap:focus-within` 增加清晰边框和外圈。

### [S2] 页面缺少跳转到主内容的 skip link

文件：
- `index.html:13-21`
- `index.html:197`

问题：
- 页面一进来先是整列侧边栏和顶部控件，没有“跳到主内容”的快捷入口。

影响：
- 键盘用户每次都要先穿过导航区。
- 这在工作台类型产品里会很烦。

建议：
- 在 `body` 开头补一个隐藏的 skip link，聚焦时显示，目标指向 `#workspaceMain`。

## 7. 工程与交付成熟度问题

### [S2] 当前项目没有 Vercel 工程链接，也没有部署配置

现状：
- 没有 `.vercel/project.json`
- 没有 `vercel.json`

影响：
- 当前还没有形成明确的部署基线。
- 对“本地可跑”和“可发布”之间的差距没有制度化约束。

建议：
- 如果后续要走 Vercel：
  - 链接项目
  - 固化环境变量策略
  - 明确构建/启动方式
  - 明确哪些资源只在本地存在

### [S2] 运行时与验收工具对 Windows 中文编码不够稳

证据：
- PowerShell 直读日志/源码时出现明显乱码
- 直接用 shell 发中文 API 请求时，服务端收到的内容在 shell 链路里被污染
- 浏览器内实际 UI 渲染正常，说明主要是终端/脚本链路的编码一致性问题

影响：
- 本地排查、日志审计、脚本验收都会变得不可靠。
- 这不是 UI 问题，但会明显拖慢后续开发。

建议：
- 明确统一：
  - UTF-8 文件编码
  - PowerShell 输出编码
  - Node 子进程编码
- 给验收脚本和 PowerShell 启动脚本补编码设置说明。

### [S3] 仓库根目录堆积了大量临时截图、日志和调试文件

现状：
- 根目录存在大量：
  - `tmp-*.log`
  - `*.png`
  - `chrome-dom.html`
  - `edge-dom.html`
  - `startup-trace.json`
  - 多组历史调试产物

影响：
- 项目边界不清晰。
- 新人接手时很难分辨哪些是正式资源、哪些是临时产物。

建议：
- 调试资料统一收进：
  - `tmp/`
  - `artifacts/`
  - `debug/`
- 根目录只保留正式入口文件。

## 8. 验证脚本层面的观察

### [S3] 浏览器验收脚本已经有价值，但还没有项目级入口

文件：
- `tmp-browser-check/browser-check.js`

现状：
- 这份脚本已经能做比较完整的题目模式验收。
- 我这轮还把“正式解答顶部”和“刷新后顶部”截图补进去了。

问题：
- 它现在是“知道的人才会用”的隐藏资产。

建议：
- 把它接进 `package.json`
- 补一份 README 用法说明
- 后续按“普通聊天 / 题目模式 / 历史页 / 组织管理”拆成多个可复用场景脚本

### [S3] 刷新后顶部截图偶发抓到过渡期模糊帧

证据：
- `tmp-browser-check/student-reload-top.png`

判断：
- 当前更像是“验收脚本截到了动效未完全收稳的时刻”，不一定是最终用户稳定可见的问题。
- 但这也说明页面在“内容已可见”和“动效已完全结束”之间还存在时间差。

建议：
- 浏览器脚本继续补“动效结束”判定，而不是只判“内容存在”。

## 9. 当前没有发现的风险

- 本轮没有发现新的 JS 语法错误。
- 本轮没有发现新的浏览器控制台错误。
- 本轮没有发现题目模式刷新后公式渲染回退。
- 本轮没有发现右侧标准解法公式失效。

## 10. 这份项目现在最该优先做什么

### 第一优先级：先把“工程风险点”收掉
1. 合并 `prepareMessageAttachments` 的重复定义
2. 补 `package.json` 的质量脚本
3. 固化编码策略
4. 明确 SQLite/Node 版本策略

### 第二优先级：把“半成品入口”处理干净
1. 设置/账户/退出登录 要么做完，要么隐藏
2. 清理 legacy 分支和禁用逻辑
3. 整理仓库根目录临时文件

### 第三优先级：开始做结构拆分
1. 拆 `app.js`
2. 拆 `styles.css`
3. 把题目模式单独抽模块

## 11. 我对当前状态的结论

这个项目现在已经不是“跑不起来”的阶段，核心功能链路已经能工作，尤其题目模式已经形成了比较完整的产品形态。  
但它还明显处在“高能力原型 / 强功能实验版”，而不是“工程上收口过的成熟版本”。

真正不成熟的地方不在界面表面，而在这几类问题：
- 核心函数重复定义
- 没有自动化质量门槛
- 单文件过大
- 占位入口仍暴露给用户
- 可访问性和工程卫生还没收尾

如果要把它往“可长期迭代、可稳定交付”的方向推，这些问题现在就该开始收。
