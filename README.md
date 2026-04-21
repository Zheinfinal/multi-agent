# AI 问答工作台

当前仓库是一个本地优先的 AI 对话工作台，保留了现有对话、题目求解、图片生成和联网核对流程，不引入完整学习平台流程。

## 运行环境

- Node.js `22+`
- Windows / macOS / Linux 都可运行，但当前仓库默认按本地单机模式设计

## 启动

```bash
npm install
npm start
```

默认地址是 `http://127.0.0.1:3000`。

## 可选环境变量

复制 `.env.example` 为 `.env.local` 后再填写：

- `DEEPSEEK_*` / `ZETATECHS_*`：模型调用
- `BAIDU_SEARCH_*` / `TAVILY_*`：联网搜索
- `WORKBENCH_ACCESS_PASSWORD`：给工作台加访问口令
- `WORKBENCH_SESSION_SECRET`：自定义会话签名密钥
- `WORKBENCH_ALLOWED_ORIGINS`：逗号分隔的额外允许来源
- `WORKBENCH_FORCE_SECURE_COOKIES`：在反向代理或公网环境里强制给会话 cookie 加 `Secure`
- `WORKBENCH_LOGIN_*`：控制口令门禁的限流窗口、最大失败次数和封禁时长

## 当前部署边界

- 静态资源只公开 `index.html`、`app.js`、`styles.css`、`assets/` 和 `vendor/`
- 所有 `/api/*` 都走同源或显式允许来源校验
- 额外允许来源会同时回显 `Access-Control-Allow-Credentials: true`，便于受控的跨源部署
- 上传文件不再走公开静态目录，改为受保护的 `/api/attachments/:id`
- 如果设置了 `WORKBENCH_ACCESS_PASSWORD`，前端会先显示访问口令门禁，并对重复失败做基础限流

## 工程检查

```bash
npm run check
```

`npm run check` 现在会做两类检查：

- `check:syntax`：校验服务端、前端、当前生效的后端实现和浏览器 smoke 脚本都能被 Node 正常解析
- `check:runtime-surface`：确认 `server.js` 绑定的是 `backend/backend/*` 这套运行时实现，并验证数据库层包含附件索引和 staged upload 所需的关键方法

## 浏览器 smoke 检查

仓库已经内置了 `tmp-browser-check/` 下的回归脚本，现在统一挂到了 `package.json`：

- `npm run check:smoke:browser`
- `npm run check:smoke:ui`
- `npm run check:smoke:router`
- `npm run check:smoke:problem`
- `npm run check:smoke:targeted`
- `npm run check:smoke`

这些脚本需要：

1. 工作台服务已经启动
2. Chrome 以远程调试模式运行，并暴露给脚本默认使用的 `http://127.0.0.1:9223`
3. 如启用了访问口令，先设置 `WORKBENCH_ACCESS_PASSWORD`

## 当前工程化说明

- 当前运行时以后端实现目录 `backend/backend/` 为准
- 根目录下的旧版 `backend/*.js` 仍在仓库中，后续应继续收敛并清理
- 当前项目更适合本地或有状态宿主机/容器部署，不适合直接按无状态函数方式部署到 Vercel
