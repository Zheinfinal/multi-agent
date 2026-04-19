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

把 [`.env.example`](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/.env.example) 复制成 `.env.local` 后再填写：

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

## 本地检查

```bash
npm run check
```

浏览器回归脚本在 [`tmp-browser-check`](/E:/agent%20enhancing/agent%20enhancing/ai问答工作台/tmp-browser-check)。
