"use strict";

const MODELS = [
  {
    id: "gpt-4.1",
    label: "GPT-4.1",
    description: "平衡质量、速度和多轮工作台体验",
  },
  {
    id: "gemini-2.0",
    label: "Gemini 2.0",
    description: "回答轻快，适合灵感发散与方案起草",
  },
  {
    id: "claude-3.7",
    label: "Claude 3.7",
    description: "更擅长长文组织、总结和润色",
  },
];

function getModelLabel(modelId) {
  return MODELS.find((item) => item.id === modelId)?.label || MODELS[0].label;
}

function buildPreviewTitle(input) {
  const clean = String(input || "").replace(/\s+/g, " ").trim();
  if (!clean) return "新对话";
  return clean.length > 18 ? `${clean.slice(0, 18)}…` : clean;
}

function daysAgo(days, hour) {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function createSeedMessage(role, content, options = {}) {
  return {
    id: options.id,
    role,
    content,
    modelId: options.modelId || "",
    status: options.status || "done",
    error: options.error || "",
    stopped: Boolean(options.stopped),
    createdAt: options.createdAt || new Date().toISOString(),
  };
}

const SEED_CONVERSATIONS = [
  {
    id: "conv-react",
    title: "React 状态管理对比",
    updatedAt: daysAgo(0, 9),
    createdAt: daysAgo(0, 8),
    modelId: "gpt-4.1",
    isFavorited: true,
    messages: [
      createSeedMessage("user", "帮我对比一下 React 里 context、zustand 和 redux 的区别。", {
        id: "msg-react-user-1",
        createdAt: daysAgo(0, 8),
      }),
      createSeedMessage(
        "assistant",
        [
          "## 快速结论",
          "",
          "如果你正在做一个需要聊天、侧边栏、消息状态和模型切换的工作台，可以这样理解：",
          "",
          "- **Context**：适合轻量共享状态",
          "- **Zustand**：适合中型前端工作台，心智负担低",
          "- **Redux Toolkit**：适合复杂流程和团队协作",
          "",
          "| 方案 | 心智负担 | 适合场景 |",
          "| --- | --- | --- |",
          "| Context | 低 | 局部共享与简单状态 |",
          "| Zustand | 中 | 中型业务工作台 |",
          "| Redux Toolkit | 高 | 大型复杂流程与团队协作 |",
          "",
          "```ts",
          "import { create } from 'zustand';",
          "",
          "type WorkspaceState = {",
          "  activeConversationId: string | null;",
          "  activeModelId: string;",
          "  sidebarOpen: boolean;",
          "};",
          "```",
          "",
          "如果你愿意，我下一步可以继续帮你拆成“这类 AI 工作台更适合哪种状态管理”。",
        ].join("\n"),
        {
          id: "msg-react-assistant-1",
          modelId: "gpt-4.1",
          createdAt: daysAgo(0, 8),
        }
      ),
    ],
  },
  {
    id: "conv-plan",
    title: "课程复习计划",
    updatedAt: daysAgo(1, 20),
    createdAt: daysAgo(1, 19),
    modelId: "gemini-2.0",
    isFavorited: false,
    messages: [
      createSeedMessage("user", "请帮我给线性代数做一份四周复习计划。", {
        id: "msg-plan-user-1",
        createdAt: daysAgo(1, 19),
      }),
      createSeedMessage(
        "assistant",
        [
          "## 四周节奏建议",
          "",
          "### 第 1 周：框架建立",
          "- 重新梳理矩阵、向量、线性方程组的定义",
          "- 每天安排 45 分钟基础题",
          "",
          "### 第 2 周：重点突破",
          "- 聚焦特征值、特征向量、对角化",
          "- 每两天做一次限时练习",
          "",
          "### 第 3 周：综合训练",
          "- 把知识点混合到完整套题里",
          "- 建立错题记录，按概念归类",
          "",
          "### 第 4 周：冲刺复盘",
          "- 回看高频错误",
          "- 重点复习定义、判定条件和解题顺序",
          "",
          "> 如果你告诉我每天能投入多少时间，我可以把它再细化到每日任务。",
        ].join("\n"),
        {
          id: "msg-plan-assistant-1",
          modelId: "gemini-2.0",
          createdAt: daysAgo(1, 19),
        }
      ),
    ],
  },
  {
    id: "conv-polish",
    title: "给这段文案做润色",
    updatedAt: daysAgo(4, 14),
    createdAt: daysAgo(4, 13),
    modelId: "claude-3.7",
    isFavorited: false,
    messages: [
      createSeedMessage("user", "把“我们后续将继续优化体验”这句话写得更自然一点。", {
        id: "msg-polish-user-1",
        createdAt: daysAgo(4, 13),
      }),
      createSeedMessage(
        "assistant",
        [
          "## 可直接使用的版本",
          "",
          "你可以考虑下面几种表达：",
          "",
          "- 我们会持续打磨使用体验，让整体流程更加顺手。",
          "- 后续我们会继续优化整体体验，让使用过程更自然高效。",
          "- 接下来我们会围绕关键环节持续优化，进一步提升体验。",
          "",
          "如果你告诉我是官网文案、产品更新说明还是汇报材料，我可以再帮你收紧语气。",
        ].join("\n"),
        {
          id: "msg-polish-assistant-1",
          modelId: "claude-3.7",
          createdAt: daysAgo(4, 13),
        }
      ),
    ],
  },
  {
    id: "conv-error",
    title: "调试网络请求错误",
    updatedAt: daysAgo(7, 11),
    createdAt: daysAgo(7, 10),
    modelId: "gpt-4.1",
    isFavorited: false,
    messages: [
      createSeedMessage(
        "user",
        "为什么我的 fetch 请求偶尔会 401，但是 token 明明已经带上了？",
        {
          id: "msg-error-user-1",
          createdAt: daysAgo(7, 10),
        }
      ),
      createSeedMessage("assistant", "", {
        id: "msg-error-assistant-1",
        modelId: "gpt-4.1",
        status: "error",
        error: "当前回复未能完成生成，请重试。",
        createdAt: daysAgo(7, 10),
      }),
    ],
  },
];

function generateMockReply(promptText, modelId) {
  const prompt = String(promptText || "").trim();
  const lowerPrompt = prompt.toLowerCase();

  if (/react|zustand|redux|state|状态/.test(lowerPrompt)) {
    return [
      "## 回答思路",
      "",
      "如果你的目标是做一个像主流 AI 产品那样的工作台，建议优先考虑 **Zustand + 组件内局部状态**。",
      "",
      "- 全局只放真正跨区域共享的数据",
      "- 输入框、本地悬浮菜单、焦点状态保留在组件内部",
      "- 流式消息状态要有明确的 `streaming / done / error` 三态",
      "",
      "### 推荐拆法",
      "",
      "1. 用一个工作台 store 管理当前会话、模型和侧栏状态",
      "2. 消息列表只接收渲染后的结构化数据",
      "3. 输入区自己维护聚焦、自增高和发送节奏",
      "",
      "```ts",
      "type WorkspaceState = {",
      "  activeConversationId: string | null;",
      "  activeModelId: string;",
      "  sidebarOpen: boolean;",
      "};",
      "```",
      "",
      `当前如果你用的是 **${getModelLabel(modelId)}**，这个拆法会比较稳，后面加收藏、提示词库和多模型也不容易乱。`,
    ].join("\n");
  }

  if (/复习|学习计划|计划|安排/.test(prompt)) {
    return [
      "## 一个可执行的回答框架",
      "",
      "先把目标拆成三层：",
      "",
      "- **目标层**：最终想达到什么结果",
      "- **节奏层**：按周或按天怎么推进",
      "- **复盘层**：如何检查有没有真的吸收",
      "",
      "### 建议你先这样开始",
      "",
      "| 模块 | 建议做法 |",
      "| --- | --- |",
      "| 目标 | 明确考试范围或最终产出 |",
      "| 执行 | 把任务缩到每天能完成的粒度 |",
      "| 复盘 | 每周回看 1 次高频错误与薄弱点 |",
      "",
      `如果你愿意，我可以继续把“${prompt.slice(0, 16)}”细化成按天执行的清单。`,
    ].join("\n");
  }

  if (/润色|文案|写作|改写/.test(prompt)) {
    return [
      "## 可直接使用的版本",
      "",
      "我会优先保留原意，再把语气收得更顺一点：",
      "",
      "> 我们会继续围绕关键体验进行优化，让整体使用过程更流畅、更自然。",
      "",
      "### 如果你还想继续优化，可以再告诉我：",
      "",
      "- 是更正式还是更口语",
      "- 面向官网、汇报还是产品内文案",
      "- 是否希望更短、更有力量",
    ].join("\n");
  }

  if (/代码|函数|接口|api|实现/.test(lowerPrompt)) {
    return [
      "## 先给你一个拆解方式",
      "",
      "- 明确输入输出",
      "- 再分离数据处理和界面渲染",
      "- 最后补错误态和空状态",
      "",
      "```ts",
      "async function sendMessage(input: string) {",
      "  const response = await fetch('/api/chat', {",
      "    method: 'POST',",
      "    body: JSON.stringify({ input }),",
      "  });",
      "  return response.json();",
      "}",
      "```",
      "",
      "如果你把具体代码贴出来，我可以继续按“逐段解释 + 可优化点”的方式往下走。",
    ].join("\n");
  }

  if (/401|网络|请求|错误|调试|token/.test(lowerPrompt)) {
    return [
      "## 可以先从这几步排查",
      "",
      "1. 确认 token 在请求真正发出时是否还是最新值",
      "2. 检查接口网关是否存在刷新延迟或缓存",
      "3. 对照失败请求和成功请求，比较请求头是否完全一致",
      "",
      "### 常见原因",
      "",
      "- 登录态刚刷新，但旧 token 还被闭包引用",
      "- 请求重试时丢失了授权头",
      "- 某些接口需要额外的 session 或 cookie",
      "",
      "如果你愿意，我可以继续把排查顺序整理成一份更细的 Debug 清单。",
    ].join("\n");
  }

  return [
    "## 我建议这样处理",
    "",
    "先把问题拆成三部分：",
    "",
    "- 你真正想得到的结果是什么",
    "- 现在卡住的点在哪里",
    "- 接下来最值得先做的一步是什么",
    "",
    "### 一个更稳的执行顺序",
    "",
    "1. 先把目标写成一句清晰的话",
    "2. 再列出 2 到 3 个约束条件",
    "3. 最后只挑一件最小可执行动作开始",
    "",
    `如果你愿意，我可以直接基于“${prompt.slice(0, 18)}”继续往下展开成更具体的方案。`,
  ].join("\n");
}

function chunkReplyText(text) {
  const characters = Array.from(String(text || ""));
  const chunks = [];
  let cursor = 0;

  while (cursor < characters.length) {
    const step = Math.min(
      characters.length - cursor,
      10 + Math.floor(Math.random() * 12)
    );
    chunks.push(characters.slice(cursor, cursor + step).join(""));
    cursor += step;
  }

  return chunks;
}

module.exports = {
  MODELS,
  SEED_CONVERSATIONS,
  buildPreviewTitle,
  generateMockReply,
  chunkReplyText,
  getModelLabel,
};
