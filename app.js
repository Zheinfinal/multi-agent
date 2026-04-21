let models = [
  {
    id: "gpt-5.4-2026-03-05",
    label: "GPT-5.4",
    description: "High-quality reasoning and structured answers.",
    capabilities: {
      imageInput: true,
      videoInput: false,
    },
  },
  {
    id: "gemini-3.1-pro-preview",
    label: "Gemini 3.1 Pro",
    description: "Long-context understanding and multi-step reasoning.",
    capabilities: {
      imageInput: true,
      videoInput: false,
    },
  },
  {
    id: "deepseek-chat",
    label: "DeepSeek Chat",
    description: "General-purpose chat model with stable responses.",
    capabilities: {
      imageInput: false,
      videoInput: false,
    },
  },
  {
    id: "deepseek-reasoner",
    label: "DeepSeek Reasoner",
    description: "Reasoning-first model for complex analysis.",
    capabilities: {
      imageInput: false,
      videoInput: false,
    },
  },
];

models = models.map((model) => {
  if (model.id === "gpt-5.4-2026-03-05") {
    return {
      ...model,
      description: "High-quality reasoning and structured answers.",
    };
  }

  if (model.id === "gemini-3.1-pro-preview") {
    return {
      ...model,
      description: "Long-context understanding and multi-step reasoning.",
    };
  }

  if (model.id === "deepseek-chat") {
    return {
      ...model,
      description: "General-purpose chat model with stable responses.",
    };
  }

  if (model.id === "deepseek-reasoner") {
    return {
      ...model,
      description: "Reasoning-first model for complex analysis.",
    };
  }

  return model;
});

function normalizeSlashSearchValue(value) {
  return String(value || "").trim().toLowerCase();
}

const promptLibrary = [
  {
    id: "explain-concept",
    title: "讲清一个概念",
    slashLabel: "解释概念",
    description: "先解释核心意思，再补一个简单例子和易错点。",
    aliases: ["explain", "concept"],
    keywords: ["解释", "概念", "说明", "讲解"],
    prompt: "请把这个概念讲清楚：先用通俗语言解释，再给一个简单例子，最后补充易错点。主题：",
  },
  {
    id: "polish-writing",
    title: "润色一段表达",
    slashLabel: "润色写作",
    description: "保留原意，优化语气、逻辑和阅读顺序。",
    aliases: ["polish", "rewrite", "writing"],
    keywords: ["润色", "改写", "写作", "文案"],
    prompt: "请在保留原意的前提下润色下面这段内容，让表达更自然、清楚、专业：",
  },
  {
    id: "summarize-content",
    title: "总结一份内容",
    slashLabel: "总结内容",
    description: "把材料整理成重点、结论和后续动作。",
    aliases: ["summarize", "summary"],
    keywords: ["总结", "摘要", "提炼", "要点"],
    prompt: "请把下面内容整理成重点、结论和下一步建议：",
  },
  {
    id: "action-plan",
    title: "制定行动计划",
    slashLabel: "行动计划",
    description: "把目标拆成阶段、步骤、风险和应对。",
    aliases: ["plan", "action-plan"],
    keywords: ["计划", "行动", "步骤", "执行"],
    prompt: "请把这个目标拆成可执行的行动计划，包含阶段、关键步骤、风险和应对：",
  },
  {
    id: "generate-exercises",
    title: "生成练习题",
    slashLabel: "生成练习",
    description: "围绕主题生成循序渐进的练习和简短提示。",
    aliases: ["exercise", "practice", "questions"],
    keywords: ["练习", "题目", "测试", "问答"],
    prompt: "请围绕这个主题生成一组由浅入深的练习题，并给出简短答案或提示：",
  },
  {
    id: "structured-analysis",
    title: "结构化分析",
    slashLabel: "结构化分析",
    description: "按关键维度拆解问题，再给结论和建议。",
    aliases: ["analysis", "structured"],
    keywords: ["分析", "结构化", "拆解", "维度"],
    prompt: "请按关键维度拆解这个问题，分别分析后再给出结论和建议：",
  },
];

const slashMenuItems = [
  ...promptLibrary.map((item) => ({
    kind: "template",
    id: item.id,
    label: item.slashLabel || item.title,
    description: item.description,
    aliases: Array.isArray(item.aliases) ? item.aliases : [],
    keywords: Array.isArray(item.keywords) ? item.keywords : [],
    prompt: item.prompt,
    searchText: normalizeSlashSearchValue(
      [item.slashLabel, item.title, item.description, ...(item.aliases || []), ...(item.keywords || [])]
        .filter(Boolean)
        .join(" ")
    ),
  })),
  {
    kind: "action",
    id: "attach-image",
    label: "导入图片",
    description: "选择图片并添加到当前输入",
    aliases: ["image", "photo", "upload-image"],
    keywords: ["图片", "照片", "上传"],
    action: "image",
    searchText: normalizeSlashSearchValue("导入图片 选择图片并添加到当前输入 image photo upload-image 图片 照片 上传"),
  },
  {
    kind: "action",
    id: "attach-video",
    label: "导入视频",
    description: "选择视频并预览到当前输入",
    aliases: ["video", "upload-video"],
    keywords: ["视频", "上传", "预览"],
    action: "video",
    searchText: normalizeSlashSearchValue("导入视频 选择视频并预览到当前输入 video upload-video 视频 上传 预览"),
  },
  {
    kind: "action",
    id: "open-prompt-library",
    label: "打开提示词库",
    description: "查看完整提示模板面板",
    aliases: ["prompt-library", "prompts"],
    keywords: ["提示词", "模板", "面板", "prompt"],
    action: "open-prompt-panel",
    searchText: normalizeSlashSearchValue("打开提示词库 查看完整提示模板面板 prompt-library prompts 提示词 模板 面板 prompt"),
  },
];

const VISUALIZATION_KINDS = new Set(["graph", "geometry"]);
const VISUALIZATION_ACTIONS = {
  graph: {
    action: "generate-graph",
    label: "生成函数图",
    icon: "graph",
  },
  geometry: {
    action: "generate-geometry",
    label: "生成动态几何",
    icon: "geometry",
  },
};

const DOCKED_ARTIFACT_BREAKPOINT = 1024;
const DATA_ARTIFACT_KINDS = new Set(["json", "csv", "tsv"]);
const STRUCTURED_ARTIFACT_KINDS = new Set(["json", "csv", "tsv", "table"]);
const ARTIFACT_KIND_LABELS = {
  code: "代码",
  json: "JSON",
  csv: "CSV",
  tsv: "TSV",
  table: "表格",
  mermaid: "Mermaid",
  "solution-sheet": "标准解法",
  graph: "函数图",
  geometry: "几何图",
};

const ARTIFACT_PALETTES = [
  "ice-blue",
  "mist-cyan",
  "frost-slate",
  "glacier-teal",
  "silver-lilac",
];
const IMAGE_GENERATION_MODEL_ID = "gemini-3.1-flash-image-preview";
const IMAGE_GENERATION_MODEL_LABEL = "Nano Banana 2";
const USER_AGENT = window.navigator.userAgent || "";
const IS_QUARK_BROWSER = /QuarkPC/i.test(USER_AGENT);
const AUTO_ROUTE_IMAGE_PROMPT_PATTERN =
  /(生成(一张|张|个)?图|生成图片|做一张图|画(一张|个|一幅)?|绘制|设计(一张|一个)?|海报|封面|banner|poster|illustration|插画|配图|壁纸|logo|图标|表情包|render|效果图)/i;
const AUTO_ROUTE_IMAGE_EDIT_PATTERN =
  /(参考图|按这张图|基于这张图|根据这张图|把这张图|编辑图片|修改图片|修图|抠图|去背景|换背景|扩图|retouch|edit this image|reference image)/i;
const AUTO_ROUTE_PROBLEM_PATTERN =
  /(题目|解题|求解|证明|已知|设|若|则|问|选择题|填空题|简答题|函数|几何|坐标|导数|极值|抛物线|圆|三角形|方程|物理|化学|数学|求证|计算|解方程|题眼)/i;
const AUTO_ROUTE_PROBLEM_SYMBOL_PATTERN =
  /(?:[0-9xyzabcπ√∠△Δ∑∫∞≤≥≈≠=+\-*/^%]){2,}|(?:sin|cos|tan|log|ln)\b/i;
const AUTO_ROUTE_WEB_SEARCH_PATTERN =
  /(联网|搜索|查一下|查一查|查找|查官网|官网|官方|文档|来源|引用|verify|source|citation|look it up|latest|today|recent|breaking|news|release notes?|changelog|pricing|price|spec|ceo|president|总统|天气|版本更新|研究|调研|对比一下|比较一下|盘点|综述|research|investigate|compare)/i;
const AUTO_ROUTE_WEB_CURRENT_PATTERN =
  /(最新|今天|最近|截至|现任|当前|现在|current|now|版本|参数|规格|定价|配额|路线图|迁移|弃用|breaking changes?|rate limits?|quota)/i;
const AUTO_ROUTE_FACT_CHECK_PATTERN =
  /(事实|核查|真假|是否准确|verify|citation|source|来源|引用|官方|官网|文档)/i;
const AUTO_ROUTE_GREETING_PATTERN =
  /^(?:你好|您好|hello|hi|hey|早上好|晚上好|谢谢|thanks|thank you)[!！?.。，、 ]*$/i;

let uniqueIdCounter = 0;

function createId(prefix) {
  uniqueIdCounter += 1;
  return `${prefix}-${Date.now()}-${uniqueIdCounter}`;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeComposerModeValue(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "image" || normalized === "problem") {
    return normalized;
  }
  return "chat";
}

function buildComposerAutoRouteSignature({ input, attachments = [], selectedTemplateId = "" }) {
  const normalizedInput = String(input || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .slice(0, 320);
  const attachmentSignature = (attachments || [])
    .filter(Boolean)
    .map((attachment) => {
      const kind = String(attachment?.kind || "").trim().toLowerCase() || "unknown";
      const name = String(attachment?.name || "").trim().toLowerCase().slice(0, 80);
      return `${kind}:${name}`;
    })
    .join("|");
  return [String(selectedTemplateId || "").trim(), attachmentSignature, normalizedInput].join("::");
}

function createInactiveComposerAutoRoute(draftSignature = "") {
  return {
    active: false,
    mode: "chat",
    intent: "default",
    explicit: false,
    pillLabel: "",
    statusText: "",
    hintText: "",
    forceWebSearch: false,
    draftSignature,
  };
}

function inferComposerAutoTaskRoute({
  input,
  attachments = [],
  composerMode = "chat",
  selectedTemplate = null,
  dismissedSignature = "",
}) {
  const normalizedComposerMode = normalizeComposerModeValue(composerMode);
  const safeAttachments = Array.isArray(attachments) ? attachments.filter(Boolean) : [];
  const normalizedInput = String(input || "").trim();
  const draftSignature = buildComposerAutoRouteSignature({
    input: normalizedInput,
    attachments: safeAttachments,
    selectedTemplateId: selectedTemplate?.id || "",
  });
  const selectedTemplateSearchIntent = getComposerTemplateSearchIntent(selectedTemplate);

  if (
    (!normalizedInput && !safeAttachments.length) ||
    normalizedComposerMode !== "chat" ||
    (selectedTemplate?.id && !selectedTemplateSearchIntent) ||
    (dismissedSignature && dismissedSignature === draftSignature)
  ) {
    return createInactiveComposerAutoRoute(draftSignature);
  }

  if (selectedTemplateSearchIntent) {
    const isFactCheck = selectedTemplateSearchIntent === "fact-check";
    return {
      active: true,
      mode: "chat",
      intent: selectedTemplateSearchIntent,
      explicit: true,
      pillLabel: isFactCheck ? "联网核对" : "联网研究",
      statusText: isFactCheck ? "显式意图：联网核对" : "显式意图：联网研究",
      hintText: isFactCheck
        ? "Enter 发送并联网核对，Shift + Enter 换行"
        : "Enter 发送并联网研究，Shift + Enter 换行",
      forceWebSearch: true,
      draftSignature,
    };
  }

  const hasImages = safeAttachments.some((attachment) => attachment?.kind === "image");
  const hasDocuments = safeAttachments.some((attachment) => attachment?.kind === "document");
  const looksLikeProblem =
    AUTO_ROUTE_PROBLEM_PATTERN.test(normalizedInput) ||
    (/[?？]$/.test(normalizedInput) && AUTO_ROUTE_PROBLEM_SYMBOL_PATTERN.test(normalizedInput)) ||
    ((hasImages || hasDocuments) &&
      /(这道题|题目|解一下|求解|讲解|分析一下|求证|证明|计算)/i.test(normalizedInput));
  const looksLikeImageRequest =
    !looksLikeProblem &&
    !hasDocuments &&
    (AUTO_ROUTE_IMAGE_EDIT_PATTERN.test(normalizedInput) ||
      AUTO_ROUTE_IMAGE_PROMPT_PATTERN.test(normalizedInput) ||
      (hasImages &&
        /(参考图|基于这张图|按这张图|改成|改一下|修图|换背景|生成|海报|封面|插画|logo|poster|illustration|image)/i.test(
          normalizedInput
        )));

  if (looksLikeProblem) {
    return {
      active: true,
      mode: "problem",
      intent: "problem",
      explicit: false,
      pillLabel: "自动题目求解",
      statusText: "自动路由：题目求解",
      hintText: "Enter 按题目求解发送，Shift + Enter 换行",
      forceWebSearch: false,
      draftSignature,
    };
  }

  if (looksLikeImageRequest) {
    return {
      active: true,
      mode: "image",
      intent: "image",
      explicit: false,
      pillLabel: "自动图片生成",
      statusText: `自动路由：图片生成 · ${IMAGE_GENERATION_MODEL_LABEL}`,
      hintText: "Enter 生成图片，Shift + Enter 换行",
      forceWebSearch: false,
      draftSignature,
    };
  }

  const looksLikeWebSearchTask =
    !hasImages &&
    !hasDocuments &&
    !AUTO_ROUTE_GREETING_PATTERN.test(normalizedInput) &&
    (AUTO_ROUTE_WEB_SEARCH_PATTERN.test(normalizedInput) ||
      AUTO_ROUTE_WEB_CURRENT_PATTERN.test(normalizedInput));

  if (looksLikeWebSearchTask) {
    const isFactCheck = AUTO_ROUTE_FACT_CHECK_PATTERN.test(normalizedInput);
    return {
      active: true,
      mode: "chat",
      intent: isFactCheck ? "fact-check" : "research",
      explicit: false,
      pillLabel: isFactCheck ? "自动联网核对" : "自动联网研究",
      statusText: isFactCheck ? "自动路由：联网核对" : "自动路由：联网研究",
      hintText: isFactCheck
        ? "Enter 发送并优先联网核对，Shift + Enter 换行"
        : "Enter 发送并优先联网研究，Shift + Enter 换行",
      forceWebSearch: true,
      draftSignature,
    };
  }

  return createInactiveComposerAutoRoute(draftSignature);
}

function normalizeMessageKind(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "problem_plan" || normalized === "problem_blueprint") {
    return normalized;
  }
  return "standard";
}

function createMessage(role, content, options = {}) {
  return {
    id: options.id || createId(`msg-${role}`),
    role,
    content,
    modelId: options.modelId || "",
    composerMode: normalizeComposerModeValue(options.composerMode),
    messageKind: normalizeMessageKind(options.messageKind),
    thinkingSummary: options.thinkingSummary || "",
    thinkingMode: options.thinkingMode || "none",
    thinkingActive: Boolean(options.thinkingActive),
    attachments: normalizeMessageAttachments(options.attachments),
    sources: normalizeMessageSources(options.sources),
    searchStatus: normalizeMessageSearchStatus(options.searchStatus),
    status: options.status || "done",
    error: options.error || "",
    stopped: Boolean(options.stopped),
    createdAt: options.createdAt || new Date().toISOString(),
  };
}

const defaultState = {
  conversations: [],
  organization: {
    folders: [],
    tags: [],
  },
  session: {
    authRequired: false,
    authenticated: true,
    checked: false,
    pending: false,
    password: "",
    error: "",
  },
  activeConversationId: null,
  activeModelId: "gpt-5.4-2026-03-05",
  workspaceView: "chat",
  sidebarFilter: "all",
  sidebarFolderId: "all",
  sidebarTagId: null,
  historyQuery: "",
  historySort: "updated-desc",
  historyFolderId: "all",
  historyTagId: null,
  historyScope: "all",
  historyFolderMenuOpen: false,
  sidebarMoreMenuOpen: false,
  promptPanelOpen: false,
  workbenchPanelOpen: false,
  organizationPanel: {
    open: false,
    mode: "manage",
    conversationId: null,
  },
  mobileSidebarOpen: false,
  artifactWorkspace: {
    open: false,
    active: null,
  },
  artifactJobs: {},
  editingMessageId: null,
  insightPanels: {},
  thinkingPanels: {},
  composerText: "",
  composerMode: "chat",
  composerAutoRouteDismissedSignature: "",
  selectedComposerTemplate: null,
  composerToolMenuOpen: false,
  slashMenu: {
    open: false,
    query: "",
    rangeStart: 0,
    rangeEnd: 0,
    activeIndex: 0,
    items: [],
  },
  composerAttachments: [],
  composerFocused: false,
  modelMenuOpen: false,
  userMenuOpen: false,
  contextMenu: {
    open: false,
    conversationId: null,
    top: 0,
    left: 0,
  },
  draggingConversationId: null,
  dragOverFolderId: null,
  bootstrapPending: false,
  threadLoadingConversationId: null,
  streamingTask: null,
  toastTimer: null,
};

const WORKSPACE_STATE_STORAGE_KEY = "ai-workbench:workspace-state:v1";
const VALID_HISTORY_SORTS = new Set(["updated-desc", "updated-asc"]);
const VALID_HISTORY_SCOPES = new Set(["all", "favorites"]);
const VALID_SIDEBAR_FILTERS = new Set(["all", "favorites"]);
const VALID_WORKSPACE_VIEWS = new Set(["chat", "history"]);

function normalizePersistedWorkspaceValue(value, fallback = null) {
  const normalized = typeof value === "string" ? value.trim() : "";
  return normalized || fallback;
}

function readPersistedWorkspaceState() {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(WORKSPACE_STATE_STORAGE_KEY);
    if (!rawValue) {
      return null;
    }

    const parsed = JSON.parse(rawValue);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const nextState = {};
    const activeConversationId = normalizePersistedWorkspaceValue(parsed.activeConversationId, null);
    const activeModelId = normalizePersistedWorkspaceValue(
      parsed.activeModelId,
      defaultState.activeModelId
    );
    const workspaceView = normalizePersistedWorkspaceValue(
      parsed.workspaceView,
      defaultState.workspaceView
    );
    const sidebarFilter = normalizePersistedWorkspaceValue(
      parsed.sidebarFilter,
      defaultState.sidebarFilter
    );
    const sidebarFolderId = normalizePersistedWorkspaceValue(
      parsed.sidebarFolderId,
      defaultState.sidebarFolderId
    );
    const sidebarTagId = normalizePersistedWorkspaceValue(parsed.sidebarTagId, null);
    const historyQuery =
      typeof parsed.historyQuery === "string" ? parsed.historyQuery.slice(0, 200) : "";
    const historySort = normalizePersistedWorkspaceValue(
      parsed.historySort,
      defaultState.historySort
    );
    const historyFolderId = normalizePersistedWorkspaceValue(
      parsed.historyFolderId,
      defaultState.historyFolderId
    );
    const historyTagId = normalizePersistedWorkspaceValue(parsed.historyTagId, null);
    const historyScope = normalizePersistedWorkspaceValue(
      parsed.historyScope,
      defaultState.historyScope
    );

    nextState.activeConversationId = activeConversationId;
    nextState.activeModelId = activeModelId;
    nextState.workspaceView = VALID_WORKSPACE_VIEWS.has(workspaceView)
      ? workspaceView
      : defaultState.workspaceView;
    nextState.sidebarFilter = VALID_SIDEBAR_FILTERS.has(sidebarFilter)
      ? sidebarFilter
      : defaultState.sidebarFilter;
    nextState.sidebarFolderId = sidebarFolderId || defaultState.sidebarFolderId;
    nextState.sidebarTagId = sidebarTagId;
    nextState.historyQuery = historyQuery;
    nextState.historySort = VALID_HISTORY_SORTS.has(historySort)
      ? historySort
      : defaultState.historySort;
    nextState.historyFolderId = historyFolderId || defaultState.historyFolderId;
    nextState.historyTagId = historyTagId;
    nextState.historyScope = VALID_HISTORY_SCOPES.has(historyScope)
      ? historyScope
      : defaultState.historyScope;

    if (!nextState.activeConversationId && nextState.workspaceView !== "history") {
      nextState.workspaceView = "chat";
    }

    return nextState;
  } catch (error) {
    return null;
  }
}

function loadState() {
  const nextState = clone(defaultState);
  const persisted = readPersistedWorkspaceState();
  if (!persisted) {
    return nextState;
  }

  return {
    ...nextState,
    ...persisted,
  };
}

const state = loadState();
const HERO_TOOL_TEMPLATE_META = Object.freeze({
  "fact-check": Object.freeze({
    id: "fact-check",
    label: "事实核查",
    iconKey: "fact-check",
    source: "hero-toolbelt",
    prompt: "请核查下面这条信息是否准确，并给出结论和依据来源：",
    searchIntent: "fact-check",
  }),
  "deep-research": Object.freeze({
    id: "deep-research",
    label: "深度研究",
    iconKey: "deep-research",
    source: "hero-toolbelt",
    prompt: "请围绕这个主题做一份简洁研究，优先引用最新来源，并按要点整理：",
    searchIntent: "research",
  }),
  planning: Object.freeze({
    id: "planning",
    label: "规划",
    iconKey: "planning",
    source: "hero-toolbelt",
  }),
  summary: Object.freeze({
    id: "summary",
    label: "总结",
    iconKey: "summary",
    source: "hero-toolbelt",
  }),
  writing: Object.freeze({
    id: "writing",
    label: "写作",
    iconKey: "writing",
    source: "hero-toolbelt",
  }),
});
const HERO_START_FLOW_META = Object.freeze({
  default: Object.freeze({
    modeLabel: "通用对话",
    detail: "先写清目标，再补上下文和输出要求。",
    summary: "适合大多数学习、研究、写作和整理任务。右侧模板适合起步，但最好改成你自己的场景。",
    signals: Object.freeze(["明确目标", "补足上下文", "说明交付形式"]),
    starterLabel: "Starter Templates",
  }),
  "fact-check": Object.freeze({
    modeLabel: "事实核查",
    detail: "优先给结论，再附依据来源。",
    summary: "适合真假判断、时间线核对和来源比对。把原文、截图或具体说法贴进来会更快。",
    signals: Object.freeze(["贴出待核查内容", "给出判断标准", "需要来源链接"]),
    starterLabel: "Check Starters",
  }),
  "deep-research": Object.freeze({
    modeLabel: "深度研究",
    detail: "优先整理公开资料，再结构化输出。",
    summary: "适合主题调研、资料搜集和公开来源梳理。范围越清楚，结果越像成熟研究工作台。",
    signals: Object.freeze(["限定研究范围", "说明要交付什么", "优先最新来源"]),
    starterLabel: "Research Starters",
  }),
  planning: Object.freeze({
    modeLabel: "任务规划",
    detail: "把目标拆成步骤、资源和风险。",
    summary: "适合项目推进、学习计划和执行清单。说明期限、约束和优先级会更稳。",
    signals: Object.freeze(["写清目标", "补充限制条件", "需要时间表或优先级"]),
    starterLabel: "Plan Starters",
  }),
  summary: Object.freeze({
    modeLabel: "信息总结",
    detail: "先压缩重点，再落到结论和下一步。",
    summary: "适合会议纪要、长文整理和资料消化。最好说明你最关心哪部分信息。",
    signals: Object.freeze(["提供材料", "圈定关注点", "保留结论或待办"]),
    starterLabel: "Digest Starters",
  }),
  writing: Object.freeze({
    modeLabel: "写作润色",
    detail: "先统一语气，再重组表达结构。",
    summary: "适合草稿起步、润色改写和学习输出。给出受众、语气和长度要求会更像成品。",
    signals: Object.freeze(["贴出原文", "说明受众", "指定语气或长度"]),
    starterLabel: "Writing Starters",
  }),
  image: Object.freeze({
    modeLabel: "生成图片",
    detail: "先描述画面，再补风格和构图。",
    summary: "适合概念图、视觉参考和成图提示。把主体、氛围和比例说清楚，结果会稳定很多。",
    signals: Object.freeze(["描述主体", "说明风格", "给出比例或用途"]),
    starterLabel: "Image Starters",
  }),
  problem: Object.freeze({
    modeLabel: "题目求解",
    detail: "先识别题型，再展开步骤和结论。",
    summary: "适合数学、逻辑和题目拆解。题干越完整，越容易给出清晰过程和最终答案。",
    signals: Object.freeze(["贴完整题干", "说明年级/难度", "要思路还是完整解"]),
    starterLabel: "Problem Starters",
  }),
});
const HERO_STARTER_TEMPLATES = Object.freeze([
  Object.freeze({
    id: "starter-concept",
    eyebrow: "Learning",
    title: "把一个概念讲透",
    description: "先解释，再举例，最后补易错点，适合快速进入学习状态。",
    hint: "通俗解释 + 例子 + 易错点",
    prompt: "请把这个概念讲清楚：先用通俗语言解释，再给一个简单例子，最后补充易错点。主题：",
  }),
  Object.freeze({
    id: "starter-problem",
    eyebrow: "Problem Solving",
    title: "拆一道题并给方法",
    description: "适合题目求解，先判断题型，再给思路、步骤和结论。",
    hint: "题型判断 + 解法步骤 + 结论",
    prompt: "请帮我拆解这道题：先判断题型，再给解题思路、关键步骤和最终结论。题目：",
  }),
  Object.freeze({
    id: "starter-summary",
    eyebrow: "Digest",
    title: "把材料整理成要点",
    description: "适合长文、笔记和资料消化，直接沉淀出结论与下一步。",
    hint: "重点提炼 + 结论 + 后续行动",
    prompt: "请把下面材料整理成重点、结论和下一步建议：",
  }),
  Object.freeze({
    id: "starter-writing",
    eyebrow: "Writing",
    title: "把表达改得更清楚",
    description: "适合润色、改写和学习输出，保留原意但提升完成度。",
    hint: "语气统一 + 表达重组 + 完成度提升",
    prompt: "请在保留原意的前提下润色下面这段内容，让表达更自然、清楚、专业：",
  }),
]);
const HERO_STARTER_TEMPLATE_SETS = Object.freeze({
  default: HERO_STARTER_TEMPLATES,
  "fact-check": Object.freeze([
    Object.freeze({
      id: "starter-check-claim",
      eyebrow: "Claim Check",
      title: "核查一句具体说法",
      description: "把原句、来源和你关心的判断标准放进来，优先得到结论。",
      hint: "结论 + 证据 + 不确定点",
      prompt: "请核查下面这句话是否准确，先给结论，再列依据来源和不确定点：",
    }),
    Object.freeze({
      id: "starter-check-timeline",
      eyebrow: "Timeline",
      title: "梳理事件时间线",
      description: "适合新闻、政策或产品变动，先按日期排清楚再判断。",
      hint: "时间线 + 来源 + 变化点",
      prompt: "请核对并整理下面事件的时间线，按日期列出关键节点、来源和变化点：",
    }),
    Object.freeze({
      id: "starter-check-source",
      eyebrow: "Sources",
      title: "比较多个来源说法",
      description: "把不同链接或摘录贴进来，帮你看冲突点和可信度。",
      hint: "来源对比 + 冲突说明",
      prompt: "请比较下面几个来源的说法，指出一致点、冲突点和更可信的依据：",
    }),
  ]),
  "deep-research": Object.freeze([
    Object.freeze({
      id: "starter-research-brief",
      eyebrow: "Brief",
      title: "做一份主题简报",
      description: "先限定范围，再整理最新公开来源和核心结论。",
      hint: "背景 + 现状 + 结论",
      prompt: "请围绕这个主题做一份简洁研究简报，优先引用最新公开来源，并按背景、现状、结论整理：",
    }),
    Object.freeze({
      id: "starter-research-compare",
      eyebrow: "Compare",
      title: "比较两个方案或产品",
      description: "适合选型、购买或路线判断，直接按维度拉开差异。",
      hint: "维度表 + 适用场景",
      prompt: "请比较下面两个对象，按关键维度、优缺点、适用场景和建议选择整理：",
    }),
    Object.freeze({
      id: "starter-research-outline",
      eyebrow: "Outline",
      title: "生成研究提纲",
      description: "先搭框架，再决定要补哪些资料，适合开题或写报告。",
      hint: "问题树 + 资料清单",
      prompt: "请为下面主题生成研究提纲，包含核心问题、资料清单、检索关键词和输出结构：",
    }),
  ]),
  planning: Object.freeze([
    Object.freeze({
      id: "starter-plan-project",
      eyebrow: "Project",
      title: "拆一个项目计划",
      description: "把目标拆成阶段、任务、风险和交付物，适合推进复杂事项。",
      hint: "阶段 + 任务 + 风险",
      prompt: "请把下面目标拆成可执行项目计划，包含阶段、任务、交付物、风险和检查点：",
    }),
    Object.freeze({
      id: "starter-plan-study",
      eyebrow: "Study",
      title: "安排学习节奏",
      description: "说明时间、基础和目标后，生成更现实的复习安排。",
      hint: "周计划 + 每日动作",
      prompt: "请根据我的时间、基础和目标，制定一份学习计划，包含每周重点、每日动作和复盘方式：",
    }),
    Object.freeze({
      id: "starter-plan-decision",
      eyebrow: "Decision",
      title: "做一个决策清单",
      description: "适合在多个选项之间做权衡，先把判断标准拉齐。",
      hint: "标准 + 权衡 + 建议",
      prompt: "请帮我做一个决策清单，列出判断标准、各选项权衡、风险和最终建议：",
    }),
  ]),
  summary: Object.freeze([
    Object.freeze({
      id: "starter-summary-notes",
      eyebrow: "Notes",
      title: "整理一段笔记",
      description: "把松散材料整理成重点、结论和后续行动。",
      hint: "重点 + 结论 + 待办",
      prompt: "请把下面笔记整理成重点、结论和后续行动，保留关键细节：",
    }),
    Object.freeze({
      id: "starter-summary-meeting",
      eyebrow: "Meeting",
      title: "生成会议纪要",
      description: "适合录音转写或会议记录，提炼决议、责任人和时间点。",
      hint: "决议 + 责任 + 时间",
      prompt: "请把下面会议内容整理成纪要，包含讨论重点、决议、责任人和截止时间：",
    }),
    Object.freeze({
      id: "starter-summary-longform",
      eyebrow: "Longform",
      title: "压缩一篇长文",
      description: "先保留观点和证据，再给一版适合复述的摘要。",
      hint: "摘要 + 观点 + 证据",
      prompt: "请压缩下面长文，输出摘要、核心观点、关键证据和可以继续追问的问题：",
    }),
  ]),
  writing: Object.freeze([
    Object.freeze({
      id: "starter-writing-polish",
      eyebrow: "Polish",
      title: "润色一段草稿",
      description: "保留原意，统一语气，让表达更清楚自然。",
      hint: "保留原意 + 更顺",
      prompt: "请在保留原意的前提下润色下面草稿，让表达更自然、清楚、专业：",
    }),
    Object.freeze({
      id: "starter-writing-email",
      eyebrow: "Email",
      title: "改写成邮件",
      description: "把零散想法整理成有礼貌、有结构、可直接发送的邮件。",
      hint: "主题 + 正文 + 语气",
      prompt: "请把下面内容改写成一封清楚、礼貌、可直接发送的邮件：",
    }),
    Object.freeze({
      id: "starter-writing-outline",
      eyebrow: "Draft",
      title: "先搭一版提纲",
      description: "适合从零开始写，把目标、受众和结构先定下来。",
      hint: "受众 + 结构 + 要点",
      prompt: "请根据下面主题先搭一版写作提纲，包含目标读者、结构和每部分要点：",
    }),
  ]),
  image: Object.freeze([
    Object.freeze({
      id: "starter-image-product",
      eyebrow: "Product",
      title: "生成产品图提示",
      description: "先确定主体、光线、背景和比例，适合干净成图。",
      hint: "主体 + 光线 + 比例",
      prompt: "请帮我写一段图片生成提示词，主体是：",
    }),
    Object.freeze({
      id: "starter-image-style",
      eyebrow: "Style",
      title: "改写成视觉风格",
      description: "把模糊想法改成更稳定的构图、材质和氛围描述。",
      hint: "构图 + 材质 + 氛围",
      prompt: "请把下面想法改写成清晰的图片生成提示词，补充构图、材质、光线和氛围：",
    }),
    Object.freeze({
      id: "starter-image-iterate",
      eyebrow: "Iterate",
      title: "优化一张参考图",
      description: "适合基于现有图继续调整，说明保留什么、改什么。",
      hint: "保留 + 修改 + 用途",
      prompt: "请基于参考图继续优化：保留主要主体，调整这些部分：",
    }),
  ]),
  problem: Object.freeze([
    Object.freeze({
      id: "starter-problem-solve",
      eyebrow: "Solve",
      title: "完整拆一道题",
      description: "先识别题型，再给思路、步骤、结论和易错点。",
      hint: "题型 + 步骤 + 易错点",
      prompt: "请完整拆解这道题，先判断题型，再给思路、关键步骤、最终答案和易错点。题目：",
    }),
    Object.freeze({
      id: "starter-problem-hint",
      eyebrow: "Hint",
      title: "只要解题提示",
      description: "不直接给答案，先给突破口和关键公式。",
      hint: "提示 + 关键公式",
      prompt: "请不要直接给最终答案，先给这道题的解题提示、关键公式和下一步思路。题目：",
    }),
    Object.freeze({
      id: "starter-problem-check",
      eyebrow: "Check",
      title: "检查我的解法",
      description: "把你的步骤贴进来，重点看哪里错、如何修。",
      hint: "找错 + 修正 + 总结",
      prompt: "请检查我的解法是否正确，指出错误位置、修正方法和这类题的总结。题目和我的解法：",
    }),
  ]),
});

const elements = {
  appShell: document.getElementById("appShell"),
  workspaceShell: document.getElementById("workspaceShell"),
  sidebar: document.getElementById("sidebar"),
  mobileBackdrop: document.getElementById("mobileBackdrop"),
  panelBackdrop: document.getElementById("panelBackdrop"),
  topbarTitleGroup: document.querySelector(".topbar__title-group"),
  topbarEyebrow: document.getElementById("topbarEyebrow"),
  historySectionTitle: document.getElementById("historySectionTitle"),
  conversationCount: document.getElementById("conversationCount"),
  conversationTitle: document.getElementById("conversationTitle"),
  activeModelLabel: document.getElementById("activeModelLabel"),
  composerActiveModelLabel: document.getElementById("composerActiveModelLabel"),
  composerStatus: document.getElementById("composerStatus"),
  modelMenuContainer: document.getElementById("modelMenuContainer"),
  modelMenuButton: document.getElementById("modelMenuButton"),
  modelMenu: document.getElementById("modelMenu"),
  sessionBadge: document.getElementById("sessionBadge"),
  composerModelMenuContainer: document.getElementById("composerModelMenuContainer"),
  composerModelButton: document.getElementById("composerModelButton"),
  composerModelMenu: document.getElementById("composerModelMenu"),
  userMenuContainer: document.getElementById("userMenuContainer"),
  userMenuButton: document.getElementById("userMenuButton"),
  userMenu: document.getElementById("userMenu"),
  newConversationButton: document.getElementById("newConversationButton"),
  historyButton: document.getElementById("historyButton"),
  promptLibraryButton: document.getElementById("promptLibraryButton"),
  favoritesButton: document.getElementById("favoritesButton"),
  sidebarMoreButton: document.getElementById("sidebarMoreButton"),
  sidebarMoreMenu: document.getElementById("sidebarMoreMenu"),
  sidebarHistoryFilters: document.getElementById("sidebarHistoryFilters"),
  sidebarFolderTree: document.getElementById("sidebarFolderTree"),
  sidebarTagFilters: document.getElementById("sidebarTagFilters"),
  settingsButton: document.getElementById("settingsButton"),
  sidebarToggle: document.getElementById("sidebarToggle"),
  conversationGroups: document.getElementById("conversationGroups"),
  promptPanel: document.getElementById("promptPanel"),
  promptLibraryList: document.getElementById("promptLibraryList"),
  closePromptPanelButton: document.getElementById("closePromptPanelButton"),
  workbenchPanel: document.getElementById("workbenchPanel"),
  workbenchPanelBody: document.getElementById("workbenchPanelBody"),
  closeWorkbenchPanelButton: document.getElementById("closeWorkbenchPanelButton"),
  organizationPanel: document.getElementById("organizationPanel"),
  organizationPanelTitle: document.getElementById("organizationPanelTitle"),
  organizationPanelEyebrow: document.getElementById("organizationPanelEyebrow"),
  organizationPanelBody: document.getElementById("organizationPanelBody"),
  closeOrganizationPanelButton: document.getElementById("closeOrganizationPanelButton"),
  artifactWorkspace: document.getElementById("artifactWorkspace"),
  artifactWorkspaceTitle: document.getElementById("artifactWorkspaceTitle"),
  artifactWorkspaceSubtitle: document.getElementById("artifactWorkspaceSubtitle"),
  artifactWorkspaceEyebrow: document.querySelector("#artifactWorkspace .artifact-workspace__eyebrow"),
  artifactWorkspaceClose: document.getElementById("artifactWorkspaceClose"),
  artifactWorkspaceReset: document.getElementById("artifactWorkspaceReset"),
  artifactWorkspaceCopy: document.getElementById("artifactWorkspaceCopy"),
  artifactWorkspaceTabs: document.getElementById("artifactWorkspaceTabs"),
  artifactWorkspaceBody: document.getElementById("artifactWorkspaceBody"),
  workspaceMain: document.getElementById("workspaceMain"),
  workspaceContent: document.getElementById("workspaceContent"),
  historyPage: document.getElementById("historyPage"),
  historyPageSummary: document.getElementById("historyPageSummary"),
  historyPageList: document.getElementById("historyPageList"),
  historySearchInput: document.getElementById("historySearchInput"),
  historyScopeButtons: document.getElementById("historyScopeButtons"),
  historyFolderMenuContainer: document.getElementById("historyFolderMenuContainer"),
  historyFolderMenuButton: document.getElementById("historyFolderMenuButton"),
  historyFolderMenuLabel: document.getElementById("historyFolderMenuLabel"),
  historyFolderMenu: document.getElementById("historyFolderMenu"),
  historyFolderSelect: document.getElementById("historyFolderSelect"),
  historyTagSelect: document.getElementById("historyTagSelect"),
  historySortSelect: document.getElementById("historySortSelect"),
  thread: document.getElementById("thread"),
  transitionOverlay: document.getElementById("transitionOverlay"),
  transitionBubble: document.getElementById("transitionBubble"),
  suggestionGrid: document.getElementById("suggestionGrid"),
  heroQuestionList: document.getElementById("heroQuestionList"),
  heroSection: document.getElementById("heroSection"),
  heroComposerSlot: document.getElementById("heroComposerSlot"),
  heroFlowMode: document.getElementById("heroFlowMode"),
  heroFlowDetail: document.getElementById("heroFlowDetail"),
  heroFlowCopy: document.getElementById("heroFlowCopy"),
  heroFlowSignals: document.getElementById("heroFlowSignals"),
  composerDock: document.getElementById("composerDock"),
  composerShell: document.getElementById("composerShell"),
  composerForm: document.getElementById("composerForm"),
  composerFrame: document.getElementById("composerFrame"),
  composerContextLabel: document.getElementById("composerContextLabel"),
  composerEditing: document.getElementById("composerEditing"),
  composerEditingText: document.getElementById("composerEditingText"),
  composerEditingCancel: document.getElementById("composerEditingCancel"),
  composerSlashMenu: document.getElementById("composerSlashMenu"),
  composerAttachments: document.getElementById("composerAttachments"),
  composerImageGenButton: document.getElementById("composerImageGenButton"),
  composerImageGenLabel: document.querySelector("#composerImageGenButton span:last-child"),
  composerAttachmentButton: document.getElementById("composerAttachmentButton"),
  composerToolMenu: document.getElementById("composerToolMenu"),
  composerTemplatePill: document.getElementById("composerTemplatePill"),
  composerModePill: document.getElementById("composerModePill"),
  composerAttachmentInput: document.getElementById("composerAttachmentInput"),
  composerInput: document.getElementById("composerInput"),
  composerImageInput: document.getElementById("composerImageInput"),
  composerVideoInput: document.getElementById("composerVideoInput"),
  composerSubmit: document.getElementById("composerSubmit"),
  composerInputGhost: document.getElementById("composerInputGhost"),
  composerHint: document.getElementById("composerHint"),
  authGate: document.getElementById("authGate"),
  authGateDescription: document.getElementById("authGateDescription"),
  authGateForm: document.getElementById("authGateForm"),
  authPasswordInput: document.getElementById("authPasswordInput"),
  authGateError: document.getElementById("authGateError"),
  authSubmitButton: document.getElementById("authSubmitButton"),
  toast: document.getElementById("toast"),
  conversationMenu: document.getElementById("conversationMenu"),
};

if (elements.composerInput && !elements.composerInputGhost) {
  const inputGhost = document.createElement("div");
  inputGhost.className = "composer__input-ghost";
  inputGhost.id = "composerInputGhost";
  inputGhost.setAttribute("aria-hidden", "true");
  elements.composerInput.insertAdjacentElement("afterend", inputGhost);
  elements.composerInputGhost = inputGhost;
}

if (elements.composerSubmit) {
  elements.composerSubmit.innerHTML = `
    <span class="composer__submit-icon composer__submit-icon--send" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
        <path d="M5.5 12h12.5"></path>
        <path d="m13 7 5 5-5 5"></path>
      </svg>
    </span>
    <span class="composer__submit-icon composer__submit-icon--stop" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
        <rect x="7.5" y="7.5" width="9" height="9" rx="2"></rect>
      </svg>
    </span>
    <span class="sr-only" id="composerSubmitLabel">发送</span>
  `;
  elements.composerSubmit.setAttribute("aria-label", "发送");
  elements.composerSubmit.setAttribute("title", "发送");
}

elements.composerSubmitLabel = document.getElementById("composerSubmitLabel");

if (elements.composerImageGenLabel) {
  elements.composerImageGenLabel.textContent = "生成图片";
}

if (elements.composerAttachmentButton) {
  elements.composerAttachmentButton.setAttribute("aria-label", "打开工具菜单");
  elements.composerAttachmentButton.setAttribute("title", "打开工具菜单");
}

const COMPOSER_SEND_ANIMATION_MS = 220;
const MAX_COMPOSER_IMAGE_ATTACHMENTS = 4;
const MAX_COMPOSER_IMAGE_BYTES = 8 * 1024 * 1024;
const ACCEPTED_IMAGE_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const ACCEPTED_DOCUMENT_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
]);
const ACCEPTED_VIDEO_MIME_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const IMAGE_DOWNLOAD_EXTENSION_BY_MIME_TYPE = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const runtime = {
  prefersReducedMotion:
    (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false) ||
    IS_QUARK_BROWSER,
  isQuarkBrowser: IS_QUARK_BROWSER,
  animatedMessageIds: new Set(),
  lastConversationId: null,
  scrollFrameId: null,
  pendingScrollSmooth: false,
  lastWorkspaceEmpty: true,
  contextMenuSnapshot: {
    conversationId: null,
    top: 0,
    left: 0,
  },
  overlayFocusReturnTargets: {},
  menuFocusReturnTargets: {},
  layerPhases: {
    mobileSidebar: "closed",
    promptPanel: "closed",
    workbenchPanel: "closed",
    organizationPanel: "closed",
    artifactWorkspace: "closed",
    mobileBackdrop: "closed",
    panelBackdrop: "closed",
    userMenu: "closed",
    topModelMenu: "closed",
    composerModelMenu: "closed",
    composerToolMenu: "closed",
    contextMenu: "closed",
    sidebarMoreMenu: "closed",
  },
  layerTimers: {},
  mathRenderRetryId: null,
  threadEnhancementRefreshId: null,
  artifactWorkspaceEnhancementRefreshId: null,
  artifactWorkspaceEnhancementTimerId: null,
  artifactWorkspaceEnhancementToken: 0,
  visualizationBoards: new Map(),
  visualizationCardState: new Map(),
  visualizationRetryId: null,
  mermaidRetryId: null,
  activeArtifactCardId: null,
  artifactTransitions: new Map(),
  artifactTransitionTimers: new Map(),
  messageDomRegistry: new Map(),
  enhancementQueue: {
    code: new Set(),
    math: new Set(),
  },
  composerSending: false,
  composerSendingText: "",
  composerSendTimer: null,
  composerDragDepth: 0,
  composerDragActive: false,
  homeConversationTransition: {
    phase: "idle",
    text: "",
    hideRealUserBubble: false,
  },
  transitionOverlay: {
    visible: false,
  },
  firstMessageTransitionIds: {
    userMessageId: null,
    assistantMessageId: null,
  },
  homeTransitionTimer: null,
  expandedSearchSourceMessageIds: new Set(),
  searchMessageMeta: new Map(),
  searchSourcesPreviewLimit: window.innerWidth <= 767 ? 2 : 3,
  bootstrapAttempts: 0,
  bootstrapLastError: "",
  conversationRecoveryTimers: new Map(),
};

const streamingCharacterQueues = new Map();
const streamingPreviewTimers = new Map();
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

function getActiveFocusableElement() {
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

function normalizeOverlayFocusReturnTarget(target) {
  if (!(target instanceof HTMLElement) || target === document.body) {
    return null;
  }
  return target;
}

function escapeCssSelectorValue(value) {
  const normalizedValue = String(value || "");
  if (window.CSS?.escape) {
    return window.CSS.escape(normalizedValue);
  }
  return normalizedValue.replace(/["\\]/g, "\\$&");
}

function buildFocusReturnSelector(target) {
  const normalizedTarget = normalizeOverlayFocusReturnTarget(target);
  if (!normalizedTarget) {
    return "";
  }

  const targetId = normalizedTarget.getAttribute("id");
  if (targetId) {
    return `#${escapeCssSelectorValue(targetId)}`;
  }

  const selectorByAttribute = [
    "data-conversation-menu",
    "data-sidebar-more-action",
    "data-user-action",
    "data-context-action",
    "data-composer-tool-action",
    "data-history-folder-option",
    "data-history-folder-create",
    "data-model-id",
    "data-folder-filter",
    "data-history-scope",
  ];
  for (const attributeName of selectorByAttribute) {
    const attributeValue = normalizedTarget.getAttribute(attributeName);
    if (attributeValue) {
      return `[${attributeName}="${escapeCssSelectorValue(attributeValue)}"]`;
    }
  }

  return "";
}

function createFocusReturnCandidate(target) {
  const normalizedTarget = normalizeOverlayFocusReturnTarget(target);
  if (!normalizedTarget) {
    return null;
  }
  return {
    element: normalizedTarget,
    selector: buildFocusReturnSelector(normalizedTarget),
  };
}

function resolveFocusReturnCandidate(candidate) {
  if (candidate instanceof HTMLElement) {
    return canRestoreFocusTo(candidate) ? candidate : null;
  }
  if (!candidate || typeof candidate !== "object") {
    return null;
  }
  if (canRestoreFocusTo(candidate.element)) {
    return candidate.element;
  }
  if (!candidate.selector) {
    return null;
  }
  try {
    const resolvedTarget = document.querySelector(candidate.selector);
    return canRestoreFocusTo(resolvedTarget) ? resolvedTarget : null;
  } catch (error) {
    return null;
  }
}

function rememberFocusReturnTarget(store, layerName, fallbackTarget = null) {
  const activeTarget = normalizeOverlayFocusReturnTarget(getActiveFocusableElement());
  const fallbackFocusTarget = normalizeOverlayFocusReturnTarget(fallbackTarget);
  const primaryTarget = fallbackFocusTarget || activeTarget;
  const secondaryTarget =
    activeTarget && activeTarget !== primaryTarget ? activeTarget : null;
  if (!primaryTarget && !secondaryTarget) {
    delete store[layerName];
    return;
  }
  store[layerName] = {
    primaryTarget: createFocusReturnCandidate(primaryTarget),
    secondaryTarget: createFocusReturnCandidate(secondaryTarget),
  };
}

function canRestoreFocusTo(target) {
  return (
    target instanceof HTMLElement &&
    target.isConnected &&
    !target.hidden &&
    !target.hasAttribute("disabled") &&
    !target.closest("[inert]") &&
    target.getAttribute("aria-hidden") !== "true"
  );
}

function rememberOverlayFocusReturnTarget(layerName, fallbackTarget = null) {
  rememberFocusReturnTarget(runtime.overlayFocusReturnTargets, layerName, fallbackTarget);
}

function focusOverlaySurface(layerName) {
  const focusTargetByLayer = {
    promptPanel: elements.closePromptPanelButton || elements.promptPanel,
    workbenchPanel: elements.closeWorkbenchPanelButton || elements.workbenchPanel,
    organizationPanel: elements.closeOrganizationPanelButton || elements.organizationPanel,
    artifactWorkspace: elements.artifactWorkspaceClose || elements.artifactWorkspace,
  };
  const focusTarget = focusTargetByLayer[layerName];
  if (!(focusTarget instanceof HTMLElement)) {
    return;
  }

  const attemptFocus = (remainingAttempts = 4) => {
    requestAnimationFrame(() => {
      const phase = runtime.layerPhases[layerName];
      if (
        (phase !== "opening" && phase !== "open") ||
        !focusTarget.isConnected ||
        focusTarget.hidden
      ) {
        return;
      }
      focusTarget.focus();
      if (document.activeElement !== focusTarget && remainingAttempts > 0) {
        attemptFocus(remainingAttempts - 1);
      }
    });
  };

  attemptFocus();
}

function syncComposerToolMenuPlacement() {
  const menu = elements.composerToolMenu;
  const trigger = elements.composerAttachmentButton;
  if (!(menu instanceof HTMLElement) || !(trigger instanceof HTMLElement)) {
    return;
  }

  if (menu.hidden || !state.composerToolMenuOpen) {
    delete menu.dataset.placement;
    menu.style.removeProperty("max-height");
    return;
  }

  const visualViewportHeight = window.visualViewport?.height || window.innerHeight || 0;
  const viewportHeight = Math.max(0, Math.min(window.innerHeight || 0, visualViewportHeight));
  if (!viewportHeight) {
    return;
  }

  const triggerRect = trigger.getBoundingClientRect();
  const desiredMenuHeight = Math.min(menu.scrollHeight || menu.offsetHeight || 0, 360);
  const gap = 12;
  const viewportInset = 20;
  const spaceAbove = Math.max(0, Math.floor(triggerRect.top - gap - viewportInset));
  const spaceBelow = Math.max(
    0,
    Math.floor(viewportHeight - triggerRect.bottom - gap - viewportInset)
  );
  const placeAbove =
    (spaceBelow < desiredMenuHeight && spaceAbove >= desiredMenuHeight) || spaceAbove > spaceBelow;
  const availableSpace = Math.max(
    180,
    Math.min(360, placeAbove ? spaceAbove : spaceBelow)
  );

  menu.dataset.placement = placeAbove ? "top" : "bottom";
  menu.style.maxHeight = `${availableSpace}px`;
}

function restoreOverlayFocus(layerName) {
  const recordedTarget = runtime.overlayFocusReturnTargets[layerName];
  delete runtime.overlayFocusReturnTargets[layerName];

  const attemptRestore = (remainingAttempts = 4) => {
    for (const focusTarget of [
      resolveFocusReturnCandidate(recordedTarget?.primaryTarget),
      resolveFocusReturnCandidate(recordedTarget?.secondaryTarget),
    ]) {
      if (focusTarget) {
        focusTarget.focus();
        if (document.activeElement === focusTarget) {
          return;
        }
      }
    }

    if (remainingAttempts > 0) {
      requestAnimationFrame(() => attemptRestore(remainingAttempts - 1));
      return;
    }

    if (canRestoreFocusTo(elements.composerInput) && !isAuthGateVisible()) {
      elements.composerInput.focus();
    }
  };

  requestAnimationFrame(() => attemptRestore());
}

const MENU_ITEM_SELECTOR = [
  "[role='menuitem']",
  "[role='menuitemradio']",
  "[role='menuitemcheckbox']",
  "button:not([disabled])",
  "a[href]",
].join(", ");

function getCurrentModelMenuLayerName() {
  return shouldUseTopbarModelMenu() ? "topModelMenu" : "composerModelMenu";
}

function getMenuLayerDescriptor(menuName) {
  const currentModelMenuName = getCurrentModelMenuLayerName();
  const descriptors = {
    userMenu: {
      root: elements.userMenu,
      trigger: elements.userMenuButton,
      isOpen: Boolean(state.userMenuOpen),
    },
    topModelMenu: {
      root: elements.modelMenu,
      trigger: elements.modelMenuButton,
      isOpen: currentModelMenuName === "topModelMenu" && Boolean(state.modelMenuOpen),
    },
    composerModelMenu: {
      root: elements.composerModelMenu,
      trigger: elements.composerModelButton,
      isOpen:
        currentModelMenuName === "composerModelMenu" && Boolean(state.modelMenuOpen),
    },
    sidebarMoreMenu: {
      root: elements.sidebarMoreMenu,
      trigger: elements.sidebarMoreButton,
      isOpen: Boolean(state.sidebarMoreMenuOpen),
    },
    historyFolderMenu: {
      root: elements.historyFolderMenu,
      trigger: elements.historyFolderMenuButton,
      isOpen: Boolean(state.historyFolderMenuOpen),
    },
    composerToolMenu: {
      root: elements.composerToolMenu,
      trigger: elements.composerAttachmentButton,
      isOpen: Boolean(state.composerToolMenuOpen),
    },
    contextMenu: {
      root: elements.conversationMenu,
      trigger: runtime.contextMenuTriggerButton,
      isOpen: Boolean(state.contextMenu.open && state.contextMenu.conversationId),
    },
  };
  return descriptors[menuName] || null;
}

function getOpenMenuLayerName() {
  const orderedMenuLayers = [
    "contextMenu",
    "composerToolMenu",
    "historyFolderMenu",
    "sidebarMoreMenu",
    "userMenu",
    "topModelMenu",
    "composerModelMenu",
  ];
  return (
    orderedMenuLayers.find((menuName) => Boolean(getMenuLayerDescriptor(menuName)?.isOpen)) || ""
  );
}

function getMenuFocusableItems(menuName) {
  const menuRoot = getMenuLayerDescriptor(menuName)?.root;
  if (!(menuRoot instanceof HTMLElement)) {
    return [];
  }
  return Array.from(menuRoot.querySelectorAll(MENU_ITEM_SELECTOR)).filter((item) =>
    canRestoreFocusTo(item)
  );
}

function getPreferredMenuFocusItem(menuName) {
  const items = getMenuFocusableItems(menuName);
  return (
    items.find(
      (item) =>
        item.getAttribute("aria-checked") === "true" ||
        item.getAttribute("aria-selected") === "true" ||
        item.classList.contains("menu__item--active")
    ) ||
    items[0] ||
    null
  );
}

function rememberMenuFocusReturnTarget(menuName, fallbackTarget = null) {
  rememberFocusReturnTarget(runtime.menuFocusReturnTargets, menuName, fallbackTarget);
}

function restoreMenuFocus(menuName) {
  const recordedTarget = runtime.menuFocusReturnTargets[menuName];
  delete runtime.menuFocusReturnTargets[menuName];

  const attemptRestore = (remainingAttempts = 4) => {
    for (const focusTarget of [
      resolveFocusReturnCandidate(recordedTarget?.primaryTarget),
      resolveFocusReturnCandidate(recordedTarget?.secondaryTarget),
    ]) {
      if (focusTarget) {
        focusTarget.focus();
        if (document.activeElement === focusTarget) {
          return;
        }
      }
    }

    if (remainingAttempts > 0) {
      requestAnimationFrame(() => attemptRestore(remainingAttempts - 1));
      return;
    }

    if (canRestoreFocusTo(elements.composerInput) && !isAuthGateVisible()) {
      elements.composerInput.focus();
    }
  };

  requestAnimationFrame(() => attemptRestore());
}

function setMenuLayerOpenState(menuName, isOpen) {
  switch (menuName) {
    case "topModelMenu":
    case "composerModelMenu":
      state.modelMenuOpen = Boolean(isOpen);
      return;
    case "userMenu":
      state.userMenuOpen = Boolean(isOpen);
      return;
    case "sidebarMoreMenu":
      state.sidebarMoreMenuOpen = Boolean(isOpen);
      return;
    case "historyFolderMenu":
      state.historyFolderMenuOpen = Boolean(isOpen);
      return;
    case "composerToolMenu":
      state.composerToolMenuOpen = Boolean(isOpen);
      return;
    case "contextMenu":
      state.contextMenu.open = Boolean(isOpen);
      state.contextMenu.conversationId = isOpen ? state.contextMenu.conversationId : null;
      return;
    default:
      break;
  }
}

function closeMenuLayer(menuName, options = {}) {
  const { preserveFocusTarget = false } = options;
  const descriptor = getMenuLayerDescriptor(menuName);
  if (!descriptor?.isOpen) {
    if (!preserveFocusTarget) {
      delete runtime.menuFocusReturnTargets[menuName];
    }
    return false;
  }

  if (menuName === "topModelMenu" || menuName === "composerModelMenu") {
    state.modelMenuOpen = false;
    if (!preserveFocusTarget) {
      delete runtime.menuFocusReturnTargets.topModelMenu;
      delete runtime.menuFocusReturnTargets.composerModelMenu;
    }
    return true;
  }

  if (menuName === "contextMenu") {
    state.contextMenu.open = false;
    state.contextMenu.conversationId = null;
    if (!preserveFocusTarget) {
      delete runtime.menuFocusReturnTargets.contextMenu;
    }
    return true;
  }

  setMenuLayerOpenState(menuName, false);
  if (!preserveFocusTarget) {
    delete runtime.menuFocusReturnTargets[menuName];
  }
  return true;
}

function closeMenus(options = {}) {
  const excludedMenus = new Set(Array.isArray(options.except) ? options.except : []);
  const preserveFocusTarget = Boolean(options.preserveFocusTarget);
  const keepModelMenu =
    excludedMenus.has("topModelMenu") || excludedMenus.has("composerModelMenu");
  let changed = false;

  if (!keepModelMenu) {
    changed = closeMenuLayer(getCurrentModelMenuLayerName(), {
      preserveFocusTarget,
    }) || changed;
  }
  if (!excludedMenus.has("userMenu")) {
    changed = closeMenuLayer("userMenu", { preserveFocusTarget }) || changed;
  }
  if (!excludedMenus.has("sidebarMoreMenu")) {
    changed = closeMenuLayer("sidebarMoreMenu", { preserveFocusTarget }) || changed;
  }
  if (!excludedMenus.has("historyFolderMenu")) {
    changed = closeMenuLayer("historyFolderMenu", { preserveFocusTarget }) || changed;
  }
  if (!excludedMenus.has("composerToolMenu")) {
    changed = closeMenuLayer("composerToolMenu", { preserveFocusTarget }) || changed;
  }
  if (!excludedMenus.has("contextMenu")) {
    changed = closeMenuLayer("contextMenu", { preserveFocusTarget }) || changed;
  }

  resetSlashMenuState();
  return changed;
}

function focusMenuSurface(menuName, options = {}) {
  const { preferActive = true } = options;
  const attemptFocus = () => {
    const descriptor = getMenuLayerDescriptor(menuName);
    if (!descriptor?.isOpen || !(descriptor.root instanceof HTMLElement) || descriptor.root.hidden) {
      return false;
    }
    const focusTarget = preferActive
      ? getPreferredMenuFocusItem(menuName)
      : getMenuFocusableItems(menuName)[0] || null;
    if (canRestoreFocusTo(focusTarget)) {
      focusTarget.focus();
      return document.activeElement === focusTarget;
    }
    return false;
  };

  if (attemptFocus()) {
    return;
  }
  requestAnimationFrame(() => {
    attemptFocus();
  });
}

function toggleMenuLayer(menuName, trigger, options = {}) {
  const { beforeToggle = null } = options;
  const descriptor = getMenuLayerDescriptor(menuName);
  const nextOpen = !Boolean(descriptor?.isOpen);

  if (typeof beforeToggle === "function") {
    beforeToggle(nextOpen);
  }

  if (nextOpen) {
    rememberMenuFocusReturnTarget(menuName, trigger || descriptor?.trigger || null);
    closeMenus({ except: [menuName] });
    setMenuLayerOpenState(menuName, true);
  } else {
    closeMenuLayer(menuName);
  }

  saveAndRender();
  if (nextOpen) {
    focusMenuSurface(menuName);
  }
}

function handleMenuKeyboardInteraction(menuName, event) {
  if (event.defaultPrevented || !getMenuLayerDescriptor(menuName)?.isOpen) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    closeMenuLayer(menuName, { preserveFocusTarget: true });
    saveAndRender();
    restoreMenuFocus(menuName);
    return;
  }

  if (event.key === "Tab") {
    event.preventDefault();
    closeMenuLayer(menuName, { preserveFocusTarget: true });
    saveAndRender();
    restoreMenuFocus(menuName);
    return;
  }

  if (
    event.key !== "ArrowDown" &&
    event.key !== "ArrowUp" &&
    event.key !== "Home" &&
    event.key !== "End"
  ) {
    return;
  }

  const items = getMenuFocusableItems(menuName);
  if (!items.length) {
    return;
  }

  event.preventDefault();
  const activeElement = getActiveFocusableElement();
  const currentIndex = items.indexOf(activeElement);
  let nextIndex = 0;

  if (event.key === "Home") {
    nextIndex = 0;
  } else if (event.key === "End") {
    nextIndex = items.length - 1;
  } else if (currentIndex === -1) {
    nextIndex = event.key === "ArrowUp" ? items.length - 1 : 0;
  } else if (event.key === "ArrowDown") {
    nextIndex = (currentIndex + 1) % items.length;
  } else {
    nextIndex = (currentIndex - 1 + items.length) % items.length;
  }

  items[nextIndex]?.focus();
}

function getActiveModalLayerName() {
  if (isAuthGateVisible()) {
    return "authGate";
  }
  if (
    state.artifactWorkspace.open &&
    state.artifactWorkspace.active &&
    !shouldDockArtifactWorkspace(state.artifactWorkspace.active)
  ) {
    return "artifactWorkspace";
  }
  if (state.organizationPanel?.open) {
    return "organizationPanel";
  }
  if (state.workbenchPanelOpen) {
    return "workbenchPanel";
  }
  if (state.promptPanelOpen) {
    return "promptPanel";
  }
  return "";
}

function getModalRootElement(layerName) {
  const modalRoots = {
    authGate: elements.authGate,
    artifactWorkspace: elements.artifactWorkspace,
    organizationPanel: elements.organizationPanel,
    workbenchPanel: elements.workbenchPanel,
    promptPanel: elements.promptPanel,
  };
  return modalRoots[layerName] || null;
}

function getFocusableElements(root) {
  if (!(root instanceof HTMLElement)) {
    return [];
  }
  return Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR)).filter((element) => {
    if (!(element instanceof HTMLElement)) {
      return false;
    }
    if (element.hidden || element.getAttribute("aria-hidden") === "true") {
      return false;
    }
    if (element.closest("[hidden]")) {
      return false;
    }
    if (element.closest("[inert]")) {
      return false;
    }
    if (element.getAttribute("tabindex") === "-1") {
      return false;
    }
    return true;
  });
}

function setBackgroundInteractivityLocked(locked) {
  [elements.sidebar, elements.workspaceShell].forEach((element) => {
    if (!(element instanceof HTMLElement)) {
      return;
    }
    element.toggleAttribute("inert", locked);
    if (locked) {
      element.setAttribute("aria-hidden", "true");
    } else {
      element.removeAttribute("aria-hidden");
    }
  });
}

function syncModalAccessibility() {
  const activeModalLayer = getActiveModalLayerName();
  setBackgroundInteractivityLocked(Boolean(activeModalLayer));
}

if (runtime.isQuarkBrowser) {
  // Quark's desktop wrapper is noticeably more sensitive to blur/filter-heavy UI.
  document.body.classList.add("body--quark-compat");
}

function persistState() {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }

  const snapshot = {
    activeConversationId:
      typeof state.activeConversationId === "string" && state.activeConversationId.trim()
        ? state.activeConversationId.trim()
        : null,
    activeModelId:
      typeof state.activeModelId === "string" && state.activeModelId.trim()
        ? state.activeModelId.trim()
        : defaultState.activeModelId,
    workspaceView: VALID_WORKSPACE_VIEWS.has(state.workspaceView)
      ? state.workspaceView
      : defaultState.workspaceView,
    sidebarFilter: VALID_SIDEBAR_FILTERS.has(state.sidebarFilter)
      ? state.sidebarFilter
      : defaultState.sidebarFilter,
    sidebarFolderId:
      typeof state.sidebarFolderId === "string" && state.sidebarFolderId.trim()
        ? state.sidebarFolderId.trim()
        : defaultState.sidebarFolderId,
    sidebarTagId:
      typeof state.sidebarTagId === "string" && state.sidebarTagId.trim()
        ? state.sidebarTagId.trim()
        : null,
    historyQuery:
      typeof state.historyQuery === "string" ? state.historyQuery.slice(0, 200) : "",
    historySort: VALID_HISTORY_SORTS.has(state.historySort)
      ? state.historySort
      : defaultState.historySort,
    historyFolderId:
      typeof state.historyFolderId === "string" && state.historyFolderId.trim()
        ? state.historyFolderId.trim()
        : defaultState.historyFolderId,
    historyTagId:
      typeof state.historyTagId === "string" && state.historyTagId.trim()
        ? state.historyTagId.trim()
        : null,
    historyScope: VALID_HISTORY_SCOPES.has(state.historyScope)
      ? state.historyScope
      : defaultState.historyScope,
  };

  if (!snapshot.activeConversationId && snapshot.workspaceView !== "history") {
    snapshot.workspaceView = "chat";
  }

  try {
    window.localStorage.setItem(WORKSPACE_STATE_STORAGE_KEY, JSON.stringify(snapshot));
  } catch (error) {
    return;
  }
}

function getConversationById(conversationId) {
  return state.conversations.find((item) => item.id === conversationId) || null;
}

function getActiveConversation() {
  return getConversationById(state.activeConversationId);
}

function getLatestUserMessage(conversation) {
  if (!conversation?.messages?.length) {
    return null;
  }
  return [...conversation.messages]
    .reverse()
    .find((message) => message.role === "user") || null;
}

function getConversationMessageById(conversation, messageId) {
  if (!conversation?.messages?.length || !messageId) {
    return null;
  }
  return conversation.messages.find((message) => message.id === messageId) || null;
}

function getEditingMessageContext(conversation, messageId) {
  if (!conversation?.messages?.length || !messageId) {
    return null;
  }

  const message = getConversationMessageById(conversation, messageId);
  if (!message || message.role !== "user") {
    return null;
  }

  const userMessages = conversation.messages.filter((item) => item.role === "user");
  const userIndex = userMessages.findIndex((item) => item.id === message.id);
  const latestUser = getLatestUserMessage(conversation);

  return {
    message,
    userIndex: userIndex === -1 ? null : userIndex + 1,
    isLatestUser: Boolean(latestUser && latestUser.id === message.id),
  };
}

function getLatestAssistantMessage(conversation) {
  if (!conversation?.messages?.length) {
    return null;
  }
  return [...conversation.messages]
    .reverse()
    .find((message) => message.role === "assistant") || null;
}

function isProblemPlanMessage(message) {
  return Boolean(message?.role === "assistant" && message?.messageKind === "problem_plan");
}

function isProblemBlueprintMessage(message) {
  return Boolean(message?.role === "assistant" && message?.messageKind === "problem_blueprint");
}

function getConversationPreviousUserMessage(conversation, startIndex) {
  if (!conversation?.messages?.length) {
    return null;
  }

  for (let index = startIndex - 1; index >= 0; index -= 1) {
    const candidate = conversation.messages[index];
    if (candidate?.role === "user") {
      return candidate;
    }
  }

  return null;
}

function closeActiveModalLayer() {
  const activeLayerName = getActiveModalLayerName();
  if (activeLayerName === "artifactWorkspace") {
    closeArtifactWorkspace();
    return true;
  }
  if (activeLayerName === "organizationPanel") {
    closeOrganizationPanel();
    return true;
  }
  if (activeLayerName === "promptPanel") {
    togglePromptPanel(false);
    return true;
  }
  if (activeLayerName === "workbenchPanel") {
    toggleWorkbenchPanel(false);
    return true;
  }
  return false;
}

function getConversationNextMessage(conversation, startIndex) {
  if (!conversation?.messages?.length || startIndex < 0 || startIndex >= conversation.messages.length - 1) {
    return null;
  }

  return conversation.messages[startIndex + 1] || null;
}

function isComposerConversationLoading() {
  if (state.threadLoadingConversationId) {
    return true;
  }

  return Boolean(state.bootstrapPending && state.activeConversationId);
}

function shouldOfferVisualizationActions(conversation, message) {
  if (!conversation?.messages?.length || !message) {
    return false;
  }

  if (normalizeComposerModeValue(message.composerMode) === "problem") {
    return true;
  }

  const messageIndex = conversation.messages.findIndex((item) => item.id === message.id);
  if (messageIndex <= 0) {
    return false;
  }

  const previousUser = getConversationPreviousUserMessage(conversation, messageIndex);
  return normalizeComposerModeValue(previousUser?.composerMode) === "problem";
}

function isRetryableAssistantMessage(message) {
  return Boolean(message?.role === "assistant" && (message.status === "error" || message.stopped));
}

function cloneMessageSnapshot(message) {
  if (!message || typeof message !== "object") {
    return null;
  }

  try {
    return JSON.parse(JSON.stringify(message));
  } catch (error) {
    return {
      ...message,
      attachments: normalizeMessageAttachments(message.attachments || []),
      sources: normalizeMessageSources(message.sources || []),
    };
  }
}

function getProblemPlanState(conversation, messageId) {
  if (!conversation?.messages?.length || !messageId) {
    return null;
  }

  const planIndex = conversation.messages.findIndex((message) => message.id === messageId);
  if (planIndex === -1) {
    return null;
  }

  const planMessage = conversation.messages[planIndex];
  if (!isProblemPlanMessage(planMessage)) {
    return null;
  }

  const userMessage = getConversationPreviousUserMessage(conversation, planIndex);
  const nextMessage = getConversationNextMessage(conversation, planIndex);
  const blueprintMessage = isProblemBlueprintMessage(nextMessage) ? nextMessage : null;
  const blueprintRetryable = isRetryableAssistantMessage(blueprintMessage);
  const answerCandidate = blueprintMessage
    ? getConversationNextMessage(conversation, planIndex + 1)
    : nextMessage;
  const answerMessage =
    answerCandidate?.role === "assistant" && !isProblemBlueprintMessage(answerCandidate)
      ? answerCandidate
      : null;
  const answerRetryable = isRetryableAssistantMessage(answerMessage);
  const hasAnswer = Boolean(answerMessage);
  const retryable = Boolean(blueprintRetryable && !hasAnswer);
  const used = Boolean((blueprintMessage && !retryable) || hasAnswer);

  return {
    planIndex,
    planMessage,
    userMessage,
    nextMessage,
    blueprintMessage,
    continuationMessage: blueprintMessage,
    answerMessage,
    answerRetryable,
    pending: Boolean(userMessage) && !blueprintMessage && !answerMessage,
    retryable,
    used,
    hasBlueprint: Boolean(blueprintMessage),
    hasAnswer,
  };
}

function getProblemBlueprintState(conversation, messageId) {
  if (!conversation?.messages?.length || !messageId) {
    return null;
  }

  const blueprintIndex = conversation.messages.findIndex((message) => message.id === messageId);
  if (blueprintIndex === -1) {
    return null;
  }

  const blueprintMessage = conversation.messages[blueprintIndex];
  if (!isProblemBlueprintMessage(blueprintMessage)) {
    return null;
  }

  const planMessage = conversation.messages[blueprintIndex - 1];
  if (!isProblemPlanMessage(planMessage)) {
    return null;
  }

  const userMessage = getConversationPreviousUserMessage(conversation, blueprintIndex - 1);
  const nextMessage = getConversationNextMessage(conversation, blueprintIndex);
  const continuationMessage =
    nextMessage?.role === "assistant" &&
    !isProblemPlanMessage(nextMessage) &&
    !isProblemBlueprintMessage(nextMessage)
      ? nextMessage
      : null;
  const retryable = isRetryableAssistantMessage(continuationMessage);

  return {
    blueprintIndex,
    blueprintMessage,
    planMessage,
    userMessage,
    nextMessage,
    continuationMessage,
    pending: Boolean(userMessage) && !continuationMessage,
    retryable,
    used: Boolean(continuationMessage && !retryable),
  };
}

function parseProblemPlanInsightOutline(text) {
  const source = String(text || "")
    .replace(/\r/g, "")
    .trim();
  if (!source) {
    return { ok: false, entries: [], diagramCount: 0 };
  }

  const headingPattern =
    /^(?:#{1,6}\s*)?(?:我先帮你抓题眼|先把这题看懂|我会先这样定路线|题眼|下面先抓题眼)[:：]?\s*$/i;
  const lines = source.split(/\n+/);
  const entries = [];
  let sawMeaningfulLine = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      continue;
    }
    if (headingPattern.test(trimmed)) {
      continue;
    }

    sawMeaningfulLine = true;
    const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (!bulletMatch) {
      return { ok: false, entries: [], diagramCount: 0 };
    }

    const entryText = bulletMatch[1].trim();
    let match = entryText.match(/^(本质|切口|关键|提醒)\s*[：:]\s*(.+)$/);
    if (match) {
      entries.push({
        type:
          match[1] === "本质"
            ? "essence"
            : match[1] === "切口"
              ? "entry"
              : match[1] === "关键"
                ? "key"
                : "reminder",
        label: match[1],
        text: match[2].trim(),
      });
      continue;
    }

    return { ok: false, entries: [], diagramCount: 0 };
  }

  if (!sawMeaningfulLine || !entries.length) {
    return { ok: false, entries: [], diagramCount: 0 };
  }

  return {
    ok: true,
    entries,
    diagramCount: 0,
  };
}

function parseProblemBlueprintOutline(text) {
  const source = String(text || "")
    .replace(/\r/g, "")
    .trim();
  if (!source) {
    return { ok: false, entries: [], diagramCount: 0 };
  }

  const headingPattern =
    /^(?:#{1,6}\s*)?(?:我会先把题目拆成这几个问题|我会这样展开|问题链|解题问题链|下面按这几个问题来推进)[:：]?\s*$/i;
  const lines = source.split(/\n+/);
  const entries = [];
  let sawMeaningfulLine = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      continue;
    }
    if (headingPattern.test(trimmed)) {
      continue;
    }

    sawMeaningfulLine = true;
    const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (!bulletMatch) {
      return { ok: false, entries: [], diagramCount: 0 };
    }

    const entryText = bulletMatch[1].trim();
    let match = entryText.match(/^问题\s*(\d+)\s*[：:]\s*(.+)$/);
    if (match) {
      entries.push({
        type: "question",
        label: `问题 ${match[1]}`,
        text: match[2].trim(),
      });
      continue;
    }

    match = entryText.match(/^图\s*(\d+)\s*[（(]\s*(graph|geometry)\s*[）)]\s*[：:]\s*(.+)$/i);
    if (match) {
      entries.push({
        type: "diagram",
        label: `图 ${match[1]}`,
        meta: match[2].toLowerCase(),
        kind: match[2].toLowerCase(),
        text: match[3].trim(),
      });
      continue;
    }

    match = entryText.match(/^落点\s*[：:]\s*(.+)$/);
    if (match) {
      entries.push({
        type: "landing",
        label: "落点",
        text: match[1].trim(),
      });
      continue;
    }

    return { ok: false, entries: [], diagramCount: 0 };
  }

  if (!sawMeaningfulLine || !entries.length) {
    return { ok: false, entries: [], diagramCount: 0 };
  }

  return {
    ok: true,
    entries,
    diagramCount: entries.filter((entry) => entry.type === "diagram").length,
  };
}

function classifyProblemAnswerSection(title) {
  const normalized = String(title || "").replace(/\s+/g, "");
  if (!normalized) {
    return "step";
  }

  if (normalized.startsWith("题眼")) {
    return "insight";
  }

  if (normalized.startsWith("最终结论") || normalized === "结论") {
    return "conclusion";
  }

  if (normalized.startsWith("方法总结")) {
    return "summary";
  }

  if (normalized.startsWith("易错点")) {
    return "pitfalls";
  }

  return "step";
}

function getProblemAnswerSectionEyebrow(kind) {
  switch (kind) {
    case "insight":
      return "题眼";
    case "conclusion":
      return "结论";
    case "summary":
      return "总结";
    case "pitfalls":
      return "提醒";
    default:
      return "推导";
  }
}

function parseProblemAnswerSections(text) {
  const source = String(text || "")
    .replace(/\r/g, "")
    .trim();
  if (!source) {
    return { ok: false, sections: [] };
  }

  const headingPattern = /^###\s+(.+)$/gm;
  const matches = Array.from(source.matchAll(headingPattern));
  if (!matches.length) {
    return { ok: false, sections: [] };
  }

  if (source.slice(0, matches[0].index).trim()) {
    return { ok: false, sections: [] };
  }

  const sections = matches.map((match, index) => {
    const start = match.index + match[0].length;
    const end = index + 1 < matches.length ? matches[index + 1].index : source.length;
    const title = String(match[1] || "").trim();
    const body = source.slice(start, end).trim();
    return {
      title,
      body,
      kind: classifyProblemAnswerSection(title),
    };
  });

  const kinds = new Set(sections.map((section) => section.kind));
  if (!kinds.has("insight") || !kinds.has("conclusion")) {
    return { ok: false, sections: [] };
  }

  return {
    ok: true,
    sections,
  };
}

function renderProblemAnswerSections(message, parsed, artifactContext) {
  if (!parsed?.ok || !Array.isArray(parsed.sections) || !parsed.sections.length) {
    return "";
  }

  const solutionSheetDescriptor = artifactContext?.solutionSheetDescriptor || null;
  const sectionsWithIds = parsed.sections.map((section, index) => ({
    ...section,
    domId: `problem-answer-${message.id}-${index + 1}`,
  }));
  const sectionToc = sectionsWithIds.length
    ? [
        '<div class="problem-answer__toc" role="navigation" aria-label="正式解答导航">',
        sectionsWithIds
          .map(
            (section) =>
              `<button class="problem-answer__toc-chip problem-answer__toc-chip--${escapeHtml(
                section.kind
              )}" type="button" data-action="jump-problem-answer-section" data-target-id="${escapeHtml(
                section.domId
              )}">${escapeHtml(section.title)}</button>`
          )
          .join(""),
        "</div>",
      ].join("")
    : "";
  const toolbar = [
    '<div class="problem-answer__toolbar">',
    '<div class="problem-answer__toolbar-copy">',
    '<span class="problem-answer__eyebrow">正式讲解</span>',
    "<span>先按理解顺序读这版讲解；如果要单独查看考试规范版书写，再展开完整解法。</span>",
    "</div>",
    solutionSheetDescriptor
      ? `<button class="message-action message-action--solution-sheet problem-answer__toolbar-action" type="button" data-action="open-solution-sheet" data-message-id="${escapeHtml(
          message.id
        )}" data-artifact-id="${escapeHtml(solutionSheetDescriptor.id)}">展开完整解法</button>`
      : "",
    "</div>",
  ].join("");

  return [
    '<div class="problem-answer">',
    toolbar,
    sectionToc,
    sectionsWithIds
      .map((section) =>
        [
          `<section class="problem-answer__section problem-answer__section--${escapeHtml(
            section.kind
          )}" id="${escapeHtml(section.domId)}">`,
          '<div class="problem-answer__section-header">',
          `<span class="problem-answer__section-eyebrow problem-answer__section-eyebrow--${escapeHtml(
            section.kind
          )}">${escapeHtml(getProblemAnswerSectionEyebrow(section.kind))}</span>`,
          `<h3 class="problem-answer__section-title">${escapeHtml(section.title)}</h3>`,
          "</div>",
          section.body
            ? `<div class="problem-answer__section-body"><div class="message__markdown problem-answer__markdown">${renderMarkdown(
                section.body,
                {
                  messageId: message.id,
                  artifactContext,
                  sources: message.sources,
                }
              )}</div></div>`
            : "",
          "</section>",
        ].join("")
      )
      .join(""),
    "</div>",
  ].join("");
}

function compactProblemPromptText(content) {
  return String(content || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => line !== "\u200b")
    .join(" ")
    .replace(/\s+([，。；：、,.!?;:)）])/g, "$1")
    .replace(/([（(])\s+/g, "$1")
    .replace(/\s+([)）])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function renderProblemPromptCard(conversation, message) {
  const title = String(conversation?.title || "题目原文").trim();
  const compactText = compactProblemPromptText(message.content);
  const detailHtml = compactText
    ? `<details class="problem-prompt-card__details"><summary>展开题干全文</summary><div class="message__markdown problem-prompt-card__body">${renderMarkdown(
        compactText,
        { messageId: message.id }
      )}</div></details>`
    : "";

  return [
    '<section class="problem-prompt-card">',
    '<div class="problem-prompt-card__header">',
    '<span class="problem-prompt-card__eyebrow">题目原文</span>',
    `<h2 class="problem-prompt-card__title">${escapeHtml(title)}</h2>`,
    '<p class="problem-prompt-card__copy">题面已收起，主阅读区优先展示解题路径和正式讲解。</p>',
    "</div>",
    detailHtml,
    "</section>",
  ].join("");
}

function renderProblemPlanInsightOutline(message, outline) {
  if (!outline?.ok || !Array.isArray(outline.entries) || !outline.entries.length) {
    return "";
  }

  return [
    '<div class="problem-outline problem-outline--insight">',
    outline.entries
      .map((entry) =>
        [
          `<div class="problem-outline__item problem-outline__item--${escapeHtml(entry.type)}">`,
          '<div class="problem-outline__row">',
          '<div class="problem-outline__lead">',
          `<span class="problem-outline__label">${escapeHtml(entry.label)}</span>`,
          "</div>",
          `<div class="problem-outline__text"><div class="message__markdown">${renderMarkdown(entry.text, {
            messageId: message.id,
          })}</div></div>`,
          "</div>",
          "</div>",
        ].join("")
      )
      .join(""),
    "</div>",
  ].join("");
}

function renderProblemBlueprintInlineArtifact(message, artifactContext, kind) {
  if (!message?.id || !kind) {
    return "";
  }

  const job = getArtifactJob(message.id, kind);
  if (job) {
    return renderArtifactJobCard(message.id, kind, job, {
      compact: true,
      context: "outline",
    });
  }

  const artifact = artifactContext?.visualizationArtifacts?.find((candidate) => candidate.kind === kind);
  if (!artifact) {
    return "";
  }

  return renderVisualizationCard(kind, artifact.rawCode, {
    messageId: message.id,
    transitionPhase: getArtifactTransition(message.id, kind),
    compact: true,
    context: "outline",
  });
}

function renderProblemBlueprintOutline(message, outline, artifactContext) {
  if (!outline?.ok || !Array.isArray(outline.entries) || !outline.entries.length) {
    return "";
  }

  const renderedPreviewKinds = new Set();
  const itemsHtml = outline.entries
    .map((entry) => {
      const artifactHtml =
        entry.type === "diagram" &&
        entry.kind &&
        !renderedPreviewKinds.has(entry.kind)
          ? renderProblemBlueprintInlineArtifact(message, artifactContext, entry.kind)
          : "";

      if (artifactHtml && entry.kind) {
        renderedPreviewKinds.add(entry.kind);
      }

      return [
        `<div class="problem-outline__item problem-outline__item--${escapeHtml(entry.type)}">`,
        '<div class="problem-outline__row">',
        '<div class="problem-outline__lead">',
        `<span class="problem-outline__label">${escapeHtml(entry.label)}</span>`,
        entry.meta ? `<span class="problem-outline__meta">${escapeHtml(entry.meta)}</span>` : "",
        "</div>",
        `<div class="problem-outline__text"><div class="message__markdown">${renderMarkdown(entry.text, {
          messageId: message.id,
        })}</div></div>`,
        "</div>",
        artifactHtml ? `<div class="problem-outline__artifact">${artifactHtml}</div>` : "",
        "</div>",
      ].join("");
    })
    .join("");

  return `<div class="problem-outline problem-outline--questions">${itemsHtml}</div>`;
}

function summarizeProblemStageText(text, maxLength = 108) {
  const normalized = String(text || "").replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "";
  }

  if (normalized.length <= maxLength) {
    return normalized;
  }

  const preferredCutoff = Math.max(40, maxLength - 1);
  let cutoff = preferredCutoff;
  const mathPairs = [
    { open: "\\(", close: "\\)" },
    { open: "\\[", close: "\\]" },
  ];

  mathPairs.forEach(({ open, close }) => {
    const openIndex = normalized.lastIndexOf(open, cutoff);
    const closeIndex = normalized.lastIndexOf(close, cutoff);
    if (openIndex > closeIndex) {
      const nextCloseIndex = normalized.indexOf(close, cutoff);
      cutoff =
        nextCloseIndex !== -1 && nextCloseIndex - preferredCutoff <= 48
          ? nextCloseIndex + close.length
          : openIndex;
    }
  });

  const dollarPrefix = normalized.slice(0, cutoff);
  const dollarMatches = dollarPrefix.match(/\$/g) || [];
  if (dollarMatches.length % 2 === 1) {
    const lastDollarIndex = dollarPrefix.lastIndexOf("$");
    if (lastDollarIndex >= 0) {
      cutoff = Math.min(cutoff, lastDollarIndex);
    }
  }

  const summary = normalized.slice(0, Math.max(40, cutoff)).trim();
  return `${summary || normalized.slice(0, preferredCutoff).trim()}…`;
}

function renderProblemStageReceipt(options = {}) {
  const {
    variant = "strategy",
    eyebrow = "题目路径",
    statusLabel = "已完成",
    title = "",
    description = "",
    items = [],
    accessoryHtml = "",
  } = options;

  const chipsHtml = Array.isArray(items)
    ? items
        .filter((item) => item?.label && item?.text)
        .map((item) => {
          const typeClass = item.type
            ? ` problem-stage-receipt__chip--${escapeHtml(item.type)}`
            : "";
          return [
            `<article class="problem-stage-receipt__chip${typeClass}">`,
            `<span class="problem-stage-receipt__chip-label">${escapeHtml(item.label)}</span>`,
            `<div class="message__markdown problem-stage-receipt__chip-text">${renderMarkdown(
              item.text,
              {
                messageId: item.messageId || "",
              }
            )}</div>`,
            "</article>",
          ].join("");
        })
        .join("")
    : "";
  const contentClassName = [
    "problem-stage-receipt__content",
    accessoryHtml ? "problem-stage-receipt__content--with-aside" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return [
    `<section class="problem-stage-receipt problem-stage-receipt--${escapeHtml(variant)}">`,
    '<header class="problem-stage-receipt__header">',
    '<div class="problem-stage-receipt__meta-row">',
    `<span class="problem-stage-receipt__eyebrow">${escapeHtml(eyebrow)}</span>`,
    `<span class="problem-stage-receipt__status">${escapeHtml(statusLabel)}</span>`,
    "</div>",
    title ? `<h3 class="problem-stage-receipt__title">${escapeHtml(title)}</h3>` : "",
    description
      ? `<p class="problem-stage-receipt__description">${escapeHtml(description)}</p>`
      : "",
    "</header>",
    chipsHtml || accessoryHtml
      ? [
          `<div class="${contentClassName}">`,
          chipsHtml
            ? `<div class="problem-stage-receipt__chips">${chipsHtml}</div>`
            : "",
          accessoryHtml
            ? `<div class="problem-stage-receipt__aside">${accessoryHtml}</div>`
            : "",
          "</div>",
        ].join("")
      : "",
    "</section>",
  ].join("");
}

function renderProblemPlanStageReceipt(message, planState, insightOutline) {
  const insightItems = insightOutline?.ok
    ? insightOutline.entries.slice(0, 3).map((entry) => ({
        type: entry.type,
        label: entry.label,
        text: summarizeProblemStageText(entry.text, 76),
      }))
    : [];
  const fallbackSnippet = summarizeProblemStageText(message?.content, 160);
  const items = insightItems.length
    ? insightItems
    : fallbackSnippet
      ? [{ label: "题眼", text: fallbackSnippet }]
      : [];
  const hasAnswer = Boolean(planState?.hasAnswer);

  return renderProblemStageReceipt({
    variant: "strategy",
    eyebrow: "解题路径",
    statusLabel: hasAnswer ? "已并入讲解" : "已进入问题链",
    title: hasAnswer ? "题眼已经定住，主区直接进入正式讲解" : "题眼已经定住，下一步按问题链展开",
    description: hasAnswer
      ? "这一步已经完成使命，这里只保留关键抓手，避免把主阅读区继续挤成流程图。"
      : "这一步已经完成使命，这里只保留关键抓手，正文继续往下推进。",
    items,
  });
}

function renderProblemBlueprintStageReceipt(message, blueprintState, outline, artifactContext) {
  const pathEntries = outline?.ok
    ? outline.entries.filter((entry) => entry.type !== "diagram").slice(0, 3)
    : [];
  const items = pathEntries.map((entry) => ({
    type: entry.type,
    label: entry.label,
    text: summarizeProblemStageText(entry.text, entry.type === "landing" ? 88 : 68),
  }));
  const primaryDiagram = outline?.ok
    ? outline.entries.find((entry) => entry.type === "diagram" && entry.kind)
    : null;
  const accessoryHtml =
    primaryDiagram && artifactContext
      ? renderProblemBlueprintInlineArtifact(message, artifactContext, primaryDiagram.kind)
      : "";

  return renderProblemStageReceipt({
    variant: "blueprint",
    eyebrow: "解题路径",
    statusLabel: blueprintState?.used ? "已并入讲解" : "问题链可继续",
    title: "问题链已经收束，正文只保留路径导航",
    description: accessoryHtml
      ? "关键问题保留在这里，最重要的图形观察单独挂在旁边，主区不再堆整张流程卡。"
      : "关键问题保留在这里，主区不再堆整张流程卡，让正式解答成为唯一主阅读面。",
    items,
    accessoryHtml,
  });
}

function getNextAssistantMessage(conversation, userMessageId) {
  if (!conversation?.messages?.length || !userMessageId) {
    return null;
  }

  const startIndex = conversation.messages.findIndex((message) => message.id === userMessageId);
  if (startIndex === -1) {
    return null;
  }

  for (let index = startIndex + 1; index < conversation.messages.length; index += 1) {
    const candidate = conversation.messages[index];
    if (candidate?.role === "assistant") {
      return candidate;
    }
    if (candidate?.role === "user") {
      break;
    }
  }

  return null;
}

function getComposerModeForUserMessage(conversation, userMessageId) {
  const userMessage = getConversationMessageById(conversation, userMessageId);
  const persistedMode = normalizeComposerModeValue(userMessage?.composerMode);
  if (persistedMode !== "chat") {
    return persistedMode;
  }

  const nextAssistant = getNextAssistantMessage(conversation, userMessageId);
  const hasAssistantImages = Boolean(
    nextAssistant?.attachments?.some((attachment) => attachment?.kind === "image")
  );
  return isImageGenerationModel(nextAssistant?.modelId) || hasAssistantImages ? "image" : "chat";
}

function isImageGenerationAssistantMessage(message) {
  return Boolean(
    message?.role === "assistant" &&
      (isImageGenerationModel(message?.modelId) ||
        message?.attachments?.some((attachment) => attachment?.kind === "image"))
  );
}

function getRectSnapshot(rect) {
  if (!rect) {
    return null;
  }
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    right: rect.right,
    bottom: rect.bottom,
  };
}

function isHomeConversationTransitionActive() {
  const phase = runtime.homeConversationTransition?.phase;
  return Boolean(phase) && phase !== "idle" && phase !== "done";
}

function isHomeTransitionPhase(...phases) {
  return phases.includes(runtime.homeConversationTransition?.phase);
}

function isHomeTransitionMessage(messageId, role = null) {
  if (!messageId) {
    return false;
  }
  if (role === "user") {
    return runtime.firstMessageTransitionIds.userMessageId === messageId;
  }
  if (role === "assistant") {
    return runtime.firstMessageTransitionIds.assistantMessageId === messageId;
  }
  return (
    runtime.firstMessageTransitionIds.userMessageId === messageId ||
    runtime.firstMessageTransitionIds.assistantMessageId === messageId
  );
}

function getHomeTransitionMessageState(message) {
  if (!message || !isHomeTransitionMessage(message.id)) {
    return null;
  }
  const phase = runtime.homeConversationTransition.phase || "idle";
  const isFirstUser = runtime.firstMessageTransitionIds.userMessageId === message.id;
  const isFirstAssistant =
    runtime.firstMessageTransitionIds.assistantMessageId === message.id;
  return {
    phase,
    isFirstUser,
    isFirstAssistant,
    hideRealUserBubble:
      isFirstUser && Boolean(runtime.homeConversationTransition.hideRealUserBubble),
    assistantPending:
      isFirstAssistant && phase !== "awakening-thinking" && phase !== "done",
    assistantAwakening: isFirstAssistant && phase === "awakening-thinking",
  };
}

function hideTransitionOverlay() {
  runtime.transitionOverlay.visible = false;
  if (elements.transitionBubble) {
    elements.transitionBubble.textContent = "";
    elements.transitionBubble.style.removeProperty("left");
    elements.transitionBubble.style.removeProperty("top");
    elements.transitionBubble.style.removeProperty("width");
    elements.transitionBubble.style.removeProperty("opacity");
  }
}

function clearHomeConversationTransition(options = {}) {
  if (runtime.homeTransitionTimer) {
    window.clearTimeout(runtime.homeTransitionTimer);
    runtime.homeTransitionTimer = null;
  }
  runtime.homeConversationTransition = {
    phase: "idle",
    text: "",
    hideRealUserBubble: false,
  };
  runtime.firstMessageTransitionIds = {
    userMessageId: null,
    assistantMessageId: null,
  };
  hideTransitionOverlay();
  if (options.render !== false) {
    render();
  }
}

function setHomeConversationTransitionPhase(phase, patch = {}) {
  if (runtime.homeTransitionTimer && phase === "done") {
    window.clearTimeout(runtime.homeTransitionTimer);
    runtime.homeTransitionTimer = null;
  }
  runtime.homeConversationTransition = {
    ...runtime.homeConversationTransition,
    ...patch,
    phase,
  };
  if (phase === "done") {
    runtime.homeConversationTransition.hideRealUserBubble = false;
    hideTransitionOverlay();
  }
  render();
}

function scheduleHomeTransitionCompletion(delay = 420) {
  if (!isHomeConversationTransitionActive()) {
    return;
  }
  if (runtime.homeTransitionTimer) {
    window.clearTimeout(runtime.homeTransitionTimer);
  }
  runtime.homeTransitionTimer = window.setTimeout(() => {
    runtime.homeTransitionTimer = null;
    setHomeConversationTransitionPhase("done");
  }, runtime.prefersReducedMotion ? 80 : delay);
}

function syncHomeConversationTransitionUi() {
  const transitionActive = isHomeConversationTransitionActive();
  const showConversationLayout =
    Boolean(getActiveConversation()) && !isHomeTransitionPhase("exiting-hero");
  elements.workspaceMain?.classList.toggle(
    "workspace__main--activating",
    transitionActive && showConversationLayout
  );
  elements.heroSection?.classList.toggle(
    "hero--exiting",
    transitionActive && !isHomeTransitionPhase("idle", "done")
  );
  elements.composerShell?.classList.toggle(
    "composer-shell--docking",
    isHomeTransitionPhase("docking-composer", "launching-user")
  );
  elements.thread?.classList.toggle("thread--home-transition", transitionActive);
  elements.thread?.classList.toggle(
    "thread--home-transition--settled",
    isHomeTransitionPhase("awakening-thinking", "done")
  );

  if (elements.transitionOverlay) {
    elements.transitionOverlay.hidden = !runtime.transitionOverlay.visible;
    elements.transitionOverlay.setAttribute(
      "aria-hidden",
      runtime.transitionOverlay.visible ? "false" : "true"
    );
    elements.transitionOverlay.classList.toggle(
      "is-visible",
      runtime.transitionOverlay.visible
    );
  }
}

function getEffectiveModelId() {
  const activeConversation = getActiveConversation();
  return activeConversation ? activeConversation.modelId : state.activeModelId;
}

function getModelLabel(modelId) {
  if (modelId === IMAGE_GENERATION_MODEL_ID) {
    return IMAGE_GENERATION_MODEL_LABEL;
  }
  return models.find((item) => item.id === modelId)?.label || models[0].label;
}

function isImageGenerationModel(modelId) {
  return String(modelId || "").trim() === IMAGE_GENERATION_MODEL_ID;
}

function getModelCapabilities(modelId) {
  const model = models.find((item) => item.id === modelId) || null;
  return {
    imageInput: Boolean(model?.capabilities?.imageInput),
    videoInput: Boolean(model?.capabilities?.videoInput),
  };
}

function modelSupportsImageInput(modelId) {
  return getModelCapabilities(modelId).imageInput;
}

function conversationHasImageAttachments(conversation) {
  return Boolean(
    conversation?.messages?.some(
      (message) => Array.isArray(message.attachments) && message.attachments.some((item) => item.kind === "image")
    )
  );
}

function conversationWillContainImagesAfterSend(conversation) {
  const draftImageCount = getComposerImageAttachments().length;
  if (!conversation) {
    return draftImageCount > 0;
  }

  if (!state.editingMessageId) {
    return conversationHasImageAttachments(conversation) || draftImageCount > 0;
  }

  return conversation.messages.some((message) => {
    if (message.id === state.editingMessageId) {
      return draftImageCount > 0;
    }

    return Array.isArray(message.attachments) && message.attachments.some((item) => item.kind === "image");
  });
}

function normalizeComposerAttachment(attachment) {
  if (!attachment || typeof attachment !== "object") {
    return null;
  }

  if (attachment.kind === "image") {
    const normalized = normalizeAttachment(attachment);
    if (!normalized) {
      return null;
    }
    return {
      ...normalized,
      previewUrl: normalized.previewUrl || normalized.url || normalized.dataUrl || "",
      source: normalized.source,
    };
  }

  if (attachment.kind === "video") {
    const previewUrl =
      typeof attachment.previewUrl === "string" && attachment.previewUrl.trim()
        ? attachment.previewUrl.trim()
        : typeof attachment.objectUrl === "string" && attachment.objectUrl.trim()
          ? attachment.objectUrl.trim()
          : "";

    if (!previewUrl) {
      return null;
    }

    return {
      draftId:
        typeof attachment.draftId === "string" && attachment.draftId.trim()
          ? attachment.draftId.trim()
          : createId("draft-video"),
      kind: "video",
      name:
        typeof attachment.name === "string" && attachment.name.trim() ? attachment.name.trim() : "video",
      mimeType:
        typeof attachment.mimeType === "string" && attachment.mimeType.trim()
          ? attachment.mimeType.trim()
          : "video/mp4",
      sizeBytes: Number.isFinite(Number(attachment.sizeBytes))
        ? Math.max(0, Number(attachment.sizeBytes))
        : 0,
      durationSeconds: Number.isFinite(Number(attachment.durationSeconds))
        ? Math.max(0, Number(attachment.durationSeconds))
        : 0,
      previewUrl,
      objectUrl:
        typeof attachment.objectUrl === "string" && attachment.objectUrl.trim()
          ? attachment.objectUrl.trim()
          : previewUrl,
      source: "local",
    };
  }

  return null;
}

function getComposerImageAttachments() {
  return state.composerAttachments.filter((attachment) => attachment.kind === "image");
}

function getComposerVideoAttachments() {
  return state.composerAttachments.filter((attachment) => attachment.kind === "video");
}

function revokeAttachmentResources(attachments, keepDraftIds = new Set()) {
  (attachments || []).forEach((attachment) => {
    if (!attachment || keepDraftIds.has(attachment.draftId)) {
      return;
    }

    if (attachment.kind === "video" && attachment.objectUrl) {
      URL.revokeObjectURL(attachment.objectUrl);
    }
  });
}

function setComposerAttachments(nextAttachments) {
  const normalized = (nextAttachments || [])
    .map((attachment) => normalizeComposerAttachment(attachment))
    .filter(Boolean);
  const keepDraftIds = new Set(normalized.map((attachment) => attachment.draftId));
  revokeAttachmentResources(state.composerAttachments, keepDraftIds);
  state.composerAttachments = normalized;
}

function clearComposerAttachments() {
  revokeAttachmentResources(state.composerAttachments);
  state.composerAttachments = [];
}

function removeComposerAttachment(draftId) {
  setComposerAttachments(
    state.composerAttachments.filter((attachment) => attachment.draftId !== draftId)
  );
}

function hydrateComposerAttachmentsFromMessage(message) {
  return (message?.attachments || [])
    .map((attachment) =>
      normalizeComposerAttachment({
        ...attachment,
        source: "persisted",
        previewUrl: attachment.url || attachment.previewUrl || "",
      })
    )
    .filter(Boolean);
}

function formatFileSize(sizeBytes) {
  const value = Math.max(0, Number(sizeBytes) || 0);
  if (value >= 1024 * 1024) {
    return `${(value / (1024 * 1024)).toFixed(value >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
  }
  if (value >= 1024) {
    return `${Math.round(value / 1024)} KB`;
  }
  return `${value} B`;
}

function formatVideoDuration(seconds) {
  const safeSeconds = Math.max(0, Math.round(Number(seconds) || 0));
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function buildComposerRequestAttachments() {
  return getComposerImageAttachments()
    .map((attachment) => {
      if (attachment.source === "persisted" && attachment.id) {
        return {
          id: attachment.id,
          kind: "image",
        };
      }

      if (!attachment.dataUrl) {
        return null;
      }

      return {
        kind: "image",
        name: attachment.name,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        width: attachment.width,
        height: attachment.height,
        dataUrl: attachment.dataUrl,
      };
    })
    .filter(Boolean);
}

function createNodeFromHtml(markup) {
  const template = document.createElement("template");
  template.innerHTML = String(markup || "").trim();
  return template.content.firstElementChild;
}

function resetThreadRegistry() {
  runtime.messageDomRegistry.clear();
}

function queueMessageEnhancements(message, root) {
  if (!root) {
    return;
  }

  if (message.status !== "streaming" && root.querySelector(".code-block pre code")) {
    runtime.enhancementQueue.code.add(root);
  }

  if (
    root.querySelector(
      ".message__markdown, .message__thinking-rendered, .message__thinking-stream"
    )
  ) {
    queueMathEnhancementRoot(root);
  }
}

function sortConversations(conversations) {
  return [...conversations].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

function groupLabel(dateString) {
  const date = new Date(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86400000);

  if (diffDays <= 0) return "今天";
  if (diffDays === 1) return "昨天";
  if (diffDays <= 7) return "最近 7 天";
  return "更早";
}

function groupConversations(conversations) {
  const groups = new Map();
  conversations.forEach((conversation) => {
    const label = groupLabel(conversation.updatedAt);
    if (!groups.has(label)) {
      groups.set(label, []);
    }
    groups.get(label).push(conversation);
  });
  return Array.from(groups.entries());
}

function getRecentSidebarConversations(limit = 6) {
  return sortConversations(state.conversations).slice(0, limit);
}

function getHistoryFolderOptions() {
  return [
    { id: "all", label: "全部" },
    { id: "uncategorized", label: "未分类" },
    ...((state.organization?.folders || []).map((folder) => ({
      id: folder.id,
      label: folder.name,
    }))),
  ];
}

function getHistoryFolderLabel(folderId) {
  return (
    getHistoryFolderOptions().find((option) => option.id === folderId)?.label || "全部"
  );
}

function getHistoryVisibleConversations() {
  const normalizedQuery = normalizeSlashSearchValue(state.historyQuery);
  const filtered = state.conversations.filter((conversation) => {
    if (state.historyScope === "favorites" && !conversation.isFavorited) {
      return false;
    }

    if (state.historyFolderId === "uncategorized") {
      if (conversation.folderId) {
        return false;
      }
    } else if (
      state.historyFolderId !== "all" &&
      conversation.folderId !== state.historyFolderId
    ) {
      return false;
    }

    if (
      state.historyTagId &&
      !(conversation.tags || []).some((tag) => tag.id === state.historyTagId)
    ) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = normalizeSlashSearchValue(
      [conversation.title, conversation.lastMessagePreview]
        .filter(Boolean)
        .join(" ")
    );
    return haystack.includes(normalizedQuery);
  });

  const multiplier = state.historySort === "updated-asc" ? 1 : -1;
  return [...filtered].sort(
    (a, b) =>
      (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) *
      multiplier
  );
}

function formatHistoryTimestamp(dateString) {
  const target = new Date(dateString);
  if (Number.isNaN(target.getTime())) {
    return "";
  }

  const now = new Date();
  const diffMs = now.getTime() - target.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) {
    return "刚刚";
  }

  if (diffMinutes < 60) {
    return `${diffMinutes} 分钟前`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} 小时前`;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const compareDate = new Date(target);
  compareDate.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (today.getTime() - compareDate.getTime()) / 86400000
  );

  if (diffDays === 1) {
    return "昨天";
  }

  if (diffDays < 7) {
    return `${diffDays} 天前`;
  }

  return target.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getConversationPrimaryMode(conversation) {
  if (!conversation) {
    return "chat";
  }

  const latestUser = getLatestUserMessage(conversation);
  const latestAssistant = getLatestAssistantMessage(conversation);
  return normalizeComposerModeValue(
    latestUser?.composerMode || latestAssistant?.composerMode || "chat"
  );
}

function getConversationModeLabel(mode) {
  if (mode === "problem") {
    return "题目求解";
  }

  if (mode === "image") {
    return "图片生成";
  }

  return "普通对话";
}

function buildSidebarConversationPreview(conversation) {
  const preview =
    typeof conversation?.lastMessagePreview === "string" ? conversation.lastMessagePreview.trim() : "";
  if (preview) {
    return preview;
  }

  const latestUserMessage = [...(conversation?.messages || [])]
    .reverse()
    .find((message) => message.role === "user");
  return buildMessagePreviewText(
    latestUserMessage?.content || "",
    latestUserMessage?.attachments || []
  );
}

function buildConversationTopbarMeta(conversation) {
  if (!conversation) {
    return "";
  }

  const userTurnCount = conversation.messages.filter((message) => message.role === "user").length;
  const parts = [
    getConversationModeLabel(getConversationPrimaryMode(conversation)),
    userTurnCount ? `${userTurnCount} 轮` : "",
    conversation.isFavorited ? "已收藏" : "",
    formatHistoryTimestamp(conversation.updatedAt),
  ].filter(Boolean);

  return parts.join(" · ");
}

function applyOrganizationSnapshot(snapshot) {
  state.organization = normalizeOrganizationSnapshot(snapshot);
  syncOrganizationSelections();
}

function syncOrganizationSelections() {
  const folderIds = new Set((state.organization?.folders || []).map((folder) => folder.id));
  const tagIds = new Set((state.organization?.tags || []).map((tag) => tag.id));

  if (
    state.sidebarFolderId !== "all" &&
    state.sidebarFolderId !== "uncategorized" &&
    !folderIds.has(state.sidebarFolderId)
  ) {
    state.sidebarFolderId = "all";
  }

  if (
    state.historyFolderId !== "all" &&
    state.historyFolderId !== "uncategorized" &&
    !folderIds.has(state.historyFolderId)
  ) {
    state.historyFolderId = "all";
  }

  if (state.sidebarTagId && !tagIds.has(state.sidebarTagId)) {
    state.sidebarTagId = null;
  }

  if (state.historyTagId && !tagIds.has(state.historyTagId)) {
    state.historyTagId = null;
  }

  if (
    state.organizationPanel?.conversationId &&
    !getConversationById(state.organizationPanel.conversationId)
  ) {
    state.organizationPanel.conversationId = getActiveConversation()?.id || null;
  }

  state.conversations = state.conversations.map((conversation) => {
    const nextFolder =
      conversation.folderId && folderIds.has(conversation.folderId)
        ? (state.organization.folders || []).find((folder) => folder.id === conversation.folderId) || null
        : null;
    const nextTags = Array.isArray(conversation.tags)
      ? conversation.tags
          .map((tag) => (tagIds.has(tag.id) ? (state.organization.tags || []).find((item) => item.id === tag.id) : null))
          .filter(Boolean)
      : [];

    return {
      ...conversation,
      folderId: nextFolder ? nextFolder.id : null,
      folderName: nextFolder ? nextFolder.name : "",
      tags: nextTags,
    };
  });
}

function getSidebarFilterConversationCount(folderId, tagId) {
  return state.conversations.filter((conversation) => {
    if (state.historyScope === "favorites" && !conversation.isFavorited) {
      return false;
    }

    if (folderId === "uncategorized" && conversation.folderId) {
      return false;
    }

    if (folderId !== "all" && folderId !== "uncategorized" && conversation.folderId !== folderId) {
      return false;
    }

    if (tagId && !(conversation.tags || []).some((tag) => tag.id === tagId)) {
      return false;
    }

    return true;
  }).length;
}

function getSidebarVisibleConversations() {
  return sortConversations(
    state.conversations.filter((conversation) => {
      if (state.sidebarFilter === "favorites" && !conversation.isFavorited) {
        return false;
      }

      if (state.sidebarFolderId === "uncategorized") {
        if (conversation.folderId) {
          return false;
        }
      } else if (state.sidebarFolderId !== "all" && conversation.folderId !== state.sidebarFolderId) {
        return false;
      }

      if (state.sidebarTagId && !(conversation.tags || []).some((tag) => tag.id === state.sidebarTagId)) {
        return false;
      }

      return true;
    })
  );
}

function isSidebarFiltered() {
  return (
    state.sidebarFilter !== "all" ||
    state.sidebarFolderId !== "all" ||
    Boolean(state.sidebarTagId)
  );
}

function getImageAttachmentCount(attachments) {
  return (attachments || []).filter((attachment) => attachment?.kind === "image").length;
}

function getDocumentAttachmentCount(attachments) {
  return (attachments || []).filter((attachment) => attachment?.kind === "document").length;
}

function buildAttachmentPreviewText(attachments) {
  const imageCount = getImageAttachmentCount(attachments);
  const documentCount = getDocumentAttachmentCount(attachments);
  if (!imageCount && !documentCount) return "";
  const parts = [];
  if (imageCount) {
    parts.push(imageCount === 1 ? "图片" : `图片 x${imageCount}`);
  }
  if (documentCount) {
    parts.push(documentCount === 1 ? "文档" : `文档 x${documentCount}`);
  }
  return `[${parts.join(" · ")}]`;
}

function buildPreviewTitle(input, attachments = []) {
  const clean = String(input || "").replace(/\s+/g, " ").trim();
  if (!clean) {
    if (getImageAttachmentCount(attachments)) {
      return "图片消息";
    }
    if (getDocumentAttachmentCount(attachments)) {
      return "文档消息";
    }
    return "新对话";
  }
  return clean.length > 18 ? `${clean.slice(0, 18)}...` : clean;
}

function buildMessagePreviewText(content, attachments = []) {
  const clean = String(content || "").replace(/\s+/g, " ").trim();
  if (clean) {
    return clean;
  }
  return buildAttachmentPreviewText(attachments);
}

const API_BASE = window.location.protocol === "file:" ? "http://127.0.0.1:3000" : "";

function normalizeSessionStatePayload(payload = {}) {
  const authRequired = Boolean(payload?.authRequired);
  const authenticated = authRequired ? Boolean(payload?.authenticated) : true;
  return {
    authRequired,
    authenticated,
    checked: true,
  };
}

function isAuthGateVisible() {
  return Boolean(state.session?.authRequired && !state.session?.authenticated);
}

function resetWorkspaceForAuthGate() {
  revokeAttachmentResources(state.composerAttachments);
  state.conversations = [];
  state.organization = {
    folders: [],
    tags: [],
  };
  state.activeConversationId = null;
  state.workspaceView = "chat";
  state.streamingTask = null;
  state.threadLoadingConversationId = null;
  state.editingMessageId = null;
  state.promptPanelOpen = false;
  state.workbenchPanelOpen = false;
  state.composerText = "";
  state.composerAttachments = [];
  state.selectedComposerTemplate = null;
  state.composerAutoRouteDismissedSignature = "";
  state.organizationPanel = {
    open: false,
    mode: "manage",
    conversationId: null,
  };
  state.contextMenu.open = false;
  state.userMenuOpen = false;
  state.modelMenuOpen = false;
}

function applySessionState(payload = {}, options = {}) {
  const nextSession = normalizeSessionStatePayload(payload);
  const nextError =
    options.preserveError === true
      ? state.session?.error || ""
      : typeof options.error === "string"
        ? options.error
        : "";
  state.session = {
    ...state.session,
    ...nextSession,
    pending: false,
    password: options.keepPassword ? state.session?.password || "" : "",
    error: nextError,
  };

  if (isAuthGateVisible()) {
    resetWorkspaceForAuthGate();
  }

  return state.session;
}

function handleAuthRequiredFailure(message = "请先登录工作台后再继续。") {
  applySessionState(
    {
      authRequired: true,
      authenticated: false,
    },
    { error: message }
  );
  saveAndRender();
}

async function readApiErrorPayload(response, fallbackMessage = "请求失败，请稍后重试") {
  let payload = null;
  try {
    payload = await response.json();
  } catch (error) {
    payload = null;
  }

  const message =
    payload && typeof payload.error === "string" && payload.error.trim()
      ? payload.error.trim()
      : fallbackMessage;
  const code =
    payload && typeof payload.code === "string" && payload.code.trim()
      ? payload.code.trim()
      : "";

  if (response.status === 401 && code === "auth_required") {
    handleAuthRequiredFailure(message);
  }

  const failure = new Error(message);
  failure.code = code;
  failure.status = response.status;
  return failure;
}

async function fetchSessionState() {
  const response = await fetch(`${API_BASE}/api/session`, {
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!response.ok) {
    throw await readApiErrorPayload(response, "检查工作台访问状态失败");
  }
  return response.json();
}

function normalizeAttachment(attachment) {
  if (!attachment || attachment.kind !== "image") {
    return null;
  }

  const id = typeof attachment.id === "string" ? attachment.id : "";
  const name = typeof attachment.name === "string" && attachment.name.trim() ? attachment.name.trim() : "image";
  const mimeType =
    typeof attachment.mimeType === "string" && attachment.mimeType.trim()
      ? attachment.mimeType.trim()
      : "image/png";
  const url = typeof attachment.url === "string" ? attachment.url : "";
  const dataUrl = typeof attachment.dataUrl === "string" ? attachment.dataUrl : "";
  const previewUrl = url || dataUrl || "";
  const storagePath =
    typeof attachment.storagePath === "string" && attachment.storagePath.trim()
      ? attachment.storagePath.trim()
      : "";

  if (!previewUrl && !storagePath) {
    return null;
  }

  return {
    id,
    kind: "image",
    name,
    mimeType,
    sizeBytes: Number.isFinite(Number(attachment.sizeBytes))
      ? Math.max(0, Number(attachment.sizeBytes))
      : 0,
    width: Number.isFinite(Number(attachment.width)) ? Math.max(0, Number(attachment.width)) : 0,
    height: Number.isFinite(Number(attachment.height)) ? Math.max(0, Number(attachment.height)) : 0,
    url,
    dataUrl,
    previewUrl,
    storagePath,
    source:
      attachment.source === "persisted" || attachment.source === "local"
        ? attachment.source
        : url || storagePath
          ? "persisted"
          : "local",
    draftId:
      typeof attachment.draftId === "string" && attachment.draftId.trim()
        ? attachment.draftId.trim()
        : createId("draft-image"),
    objectUrl:
      typeof attachment.objectUrl === "string" && attachment.objectUrl.trim()
        ? attachment.objectUrl.trim()
        : "",
    createdAt: attachment.createdAt || new Date().toISOString(),
  };
}

function normalizeMessageAttachments(attachments) {
  if (typeof attachments === "string" && attachments.trim()) {
    try {
      return normalizeMessageAttachments(JSON.parse(attachments));
    } catch (error) {
      return [];
    }
  }

  if (!Array.isArray(attachments)) {
    return [];
  }

  return attachments.map((attachment) => normalizeAttachment(attachment)).filter(Boolean);
}

function deriveSourceDomain(url) {
  try {
    return new URL(String(url || "")).hostname.replace(/^www\./i, "");
  } catch (error) {
    return "";
  }
}

function normalizeMessageSource(source) {
  if (!source || typeof source !== "object") {
    return null;
  }

  const id = Number(source.id);
  const url = typeof source.url === "string" ? source.url.trim() : "";
  if (!Number.isFinite(id) || id <= 0 || !/^https?:\/\//i.test(url)) {
    return null;
  }

  const title =
    typeof source.title === "string" && source.title.trim()
      ? source.title.trim()
      : deriveSourceDomain(url) || `来源 ${id}`;

  return {
    id,
    title,
    url,
    domain:
      typeof source.domain === "string" && source.domain.trim()
        ? source.domain.trim()
        : deriveSourceDomain(url),
    faviconUrl:
      typeof source.faviconUrl === "string" && source.faviconUrl.trim()
        ? source.faviconUrl.trim()
        : "",
    snippet:
      typeof source.snippet === "string" && source.snippet.trim()
        ? source.snippet.trim()
        : "",
  };
}

function normalizeMessageSources(sources) {
  if (typeof sources === "string" && sources.trim()) {
    try {
      return normalizeMessageSources(JSON.parse(sources));
    } catch (error) {
      return [];
    }
  }

  if (!Array.isArray(sources)) {
    return [];
  }

  return sources.map((source) => normalizeMessageSource(source)).filter(Boolean);
}

function normalizeMessageSearchStatus(searchStatus) {
  if (!searchStatus || typeof searchStatus !== "object") {
    return null;
  }

  const phase = typeof searchStatus.phase === "string" ? searchStatus.phase.trim() : "";
  const message = typeof searchStatus.message === "string" ? searchStatus.message.trim() : "";
  const query = typeof searchStatus.query === "string" ? searchStatus.query.trim() : "";

  if (!phase && !message && !query) {
    return null;
  }

  return {
    phase,
    message,
    query,
  };
}

function getSearchSourcesPreviewLimit() {
  return window.innerWidth <= 767 ? 2 : 3;
}

function isSearchSourcesExpanded(messageId) {
  const key = typeof messageId === "string" ? messageId.trim() : "";
  return Boolean(key) && runtime.expandedSearchSourceMessageIds.has(key);
}

function setSearchSourcesExpanded(messageId, expanded) {
  const key = typeof messageId === "string" ? messageId.trim() : "";
  if (!key) {
    return;
  }

  if (expanded) {
    runtime.expandedSearchSourceMessageIds.add(key);
    return;
  }

  runtime.expandedSearchSourceMessageIds.delete(key);
}

function toggleSearchSourcesExpanded(messageId) {
  setSearchSourcesExpanded(messageId, !isSearchSourcesExpanded(messageId));
  saveAndRender();
}

function getMessageSearchMeta(messageId) {
  const key = typeof messageId === "string" ? messageId.trim() : "";
  if (!key) {
    return null;
  }

  return runtime.searchMessageMeta.get(key) || null;
}

function updateMessageSearchMeta(messageId, searchStatus) {
  const key = typeof messageId === "string" ? messageId.trim() : "";
  const normalized = normalizeMessageSearchStatus(searchStatus);
  if (!key || !normalized) {
    return null;
  }

  const current = getMessageSearchMeta(key) || {};
  const next = {
    phase: normalized.phase || current.phase || "",
    message: normalized.message || current.message || "",
    query: normalized.query || current.query || "",
  };

  runtime.searchMessageMeta.set(key, next);
  return next;
}

function markMessageSearchComplete(messageId, sources = [], message = "") {
  const key = typeof messageId === "string" ? messageId.trim() : "";
  if (!key) {
    return null;
  }

  const normalizedSources = normalizeMessageSources(sources);
  const current = getMessageSearchMeta(key);
  if (!current && !normalizedSources.length) {
    return null;
  }

  const next = {
    phase: normalizedSources.length ? "complete" : current?.phase === "fallback" ? "fallback" : "complete",
    message: message || current?.message || "",
    query: current?.query || "",
  };

  runtime.searchMessageMeta.set(key, next);
  return next;
}

function syncMessageSearchMetaFromMessage(message) {
  const key = typeof message?.id === "string" ? message.id.trim() : "";
  if (!key) {
    return null;
  }

  const searchStatus = normalizeMessageSearchStatus(message.searchStatus);
  const sources = normalizeMessageSources(message.sources);

  if (searchStatus) {
    updateMessageSearchMeta(key, searchStatus);
    if (searchStatus.phase === "complete") {
      return markMessageSearchComplete(key, sources, searchStatus.message || "");
    }
    return getMessageSearchMeta(key);
  }

  if (sources.length) {
    return markMessageSearchComplete(key, sources);
  }

  clearMessageSearchMeta(key);
  setSearchSourcesExpanded(key, false);
  return null;
}

function clearMessageSearchMeta(messageId) {
  const key = typeof messageId === "string" ? messageId.trim() : "";
  if (!key) {
    return;
  }

  runtime.searchMessageMeta.delete(key);
}

function normalizeMessage(message) {
  const thinkingSummary = sanitizeThinkingSummary(
    message.thinkingSummary || message.thinking_summary || ""
  );
  return {
    id: message.id,
    conversationId: message.conversationId || message.conversation_id || "",
    role: message.role,
    content: message.content || "",
    modelId: message.modelId || message.model_id || "",
    composerMode: normalizeComposerModeValue(message.composerMode || message.composer_mode),
    messageKind: normalizeMessageKind(message.messageKind || message.message_kind),
    thinkingSummary,
    thinkingMode: message.thinkingMode || (thinkingSummary ? "summary" : "none"),
    thinkingActive: Boolean(message.thinkingActive),
    attachments: normalizeMessageAttachments(message.attachments || message.attachments_json),
    sources: normalizeMessageSources(message.sources || message.sources_json),
    searchStatus: normalizeMessageSearchStatus(message.searchStatus),
    status: message.status || "done",
    error: message.error || "",
    stopped: Boolean(message.stopped),
    createdAt: message.createdAt || message.created_at || new Date().toISOString(),
  };
}

function sanitizeThinkingSummary(value) {
  const normalized = String(value || "")
    .replace(/\r/g, "")
    .replace(/\*\*([^*\n]+?)\*\*/g, "\n\n$1\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) {
    return "";
  }

  const paragraphs = normalized
    .split(/\n\s*\n/)
    .map((paragraph) =>
      paragraph
        .replace(/[ \t]+/g, " ")
        .replace(/\n+/g, " ")
        .trim()
    )
    .filter(Boolean);

  const compacted = [];
  const seen = new Set();
  let totalChars = 0;

  for (const paragraph of paragraphs) {
    const key = paragraph
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ")
      .trim();

    if (key && seen.has(key)) {
      continue;
    }

    if (key) {
      seen.add(key);
    }

    compacted.push(paragraph);
    totalChars += paragraph.length;

    if (compacted.length >= 6 || totalChars >= 1200) {
      break;
    }
  }

  return compacted.join("\n\n").trim();
}

function normalizeConversationTag(tag) {
  if (!tag || typeof tag !== "object") {
    return null;
  }

  const id = typeof tag.id === "string" ? tag.id.trim() : "";
  const name = typeof tag.name === "string" ? tag.name.trim() : "";
  if (!id || !name) {
    return null;
  }

  return {
    id,
    name,
    updatedAt: tag.updatedAt || tag.updated_at || "",
    createdAt: tag.createdAt || tag.created_at || "",
  };
}

function normalizeOrganizationEntry(entry) {
  if (!entry || typeof entry !== "object") {
    return null;
  }

  const id = typeof entry.id === "string" ? entry.id.trim() : "";
  const name = typeof entry.name === "string" ? entry.name.trim() : "";
  if (!id || !name) {
    return null;
  }

  return {
    id,
    name,
    updatedAt: entry.updatedAt || entry.updated_at || "",
    createdAt: entry.createdAt || entry.created_at || "",
  };
}

function normalizeOrganizationSnapshot(snapshot) {
  return {
    folders: Array.isArray(snapshot?.folders)
      ? snapshot.folders.map(normalizeOrganizationEntry).filter(Boolean)
      : [],
    tags: Array.isArray(snapshot?.tags)
      ? snapshot.tags.map(normalizeOrganizationEntry).filter(Boolean)
      : [],
  };
}

function createEmptyOrganizationPanelState() {
  return {
    open: false,
    mode: "manage",
    conversationId: null,
  };
}

function normalizeConversation(conversation) {
  const normalizedMessages = Array.isArray(conversation.messages)
    ? conversation.messages.map((message) =>
        normalizeMessage({
          ...message,
          conversationId: message.conversationId || message.conversation_id || conversation.id,
        })
      )
    : [];
  const fallbackPreviewMessage = normalizedMessages[normalizedMessages.length - 1] || null;
  return {
    id: conversation.id,
    title: conversation.title || "New chat",
    updatedAt: conversation.updatedAt || conversation.updated_at || new Date().toISOString(),
    createdAt:
      conversation.createdAt ||
      conversation.created_at ||
      conversation.updatedAt ||
      conversation.updated_at ||
      new Date().toISOString(),
    modelId: conversation.modelId || conversation.model_id || state.activeModelId,
    folderId:
      typeof conversation.folderId === "string"
        ? conversation.folderId
        : typeof conversation.folder_id === "string"
          ? conversation.folder_id
          : null,
    folderName: conversation.folderName || conversation.folder_name || "",
    isFavorited: Boolean(conversation.isFavorited ?? conversation.is_favorited),
    tags: Array.isArray(conversation.tags)
      ? conversation.tags.map(normalizeConversationTag).filter(Boolean)
      : [],
    lastMessagePreview:
      conversation.lastMessagePreview ||
      conversation.last_message_preview ||
      buildMessagePreviewText(
        fallbackPreviewMessage?.content || "",
        fallbackPreviewMessage?.attachments || []
      ),
    messages: normalizedMessages,
  };
}

async function apiRequest(pathname, options = {}) {
  const response = await fetch(`${API_BASE}${pathname}`, {
    cache: "no-store",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    throw await readApiErrorPayload(response, "Request failed. Please try again.");
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

async function submitSessionLogin(password) {
  const response = await fetch(`${API_BASE}/api/session`, {
    method: "POST",
    cache: "no-store",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      password,
    }),
  });

  if (!response.ok) {
    throw await readApiErrorPayload(response, "登录失败，请重试");
  }

  return response.json();
}

async function submitSessionLogout() {
  const response = await fetch(`${API_BASE}/api/session`, {
    method: "DELETE",
    cache: "no-store",
    credentials: "same-origin",
  });

  if (!response.ok) {
    throw await readApiErrorPayload(response, "退出工作台失败，请重试");
  }

  return response.json();
}

function replaceConversation(nextConversation) {
  const normalized = normalizeConversation(nextConversation);
  const index = state.conversations.findIndex((item) => item.id === normalized.id);

  if (index === -1) {
    state.conversations.unshift(normalized);
    return normalized;
  }

  const existing = state.conversations[index];
  state.conversations[index] = {
    ...existing,
    ...normalized,
    messages: normalized.messages,
  };
  return state.conversations[index];
}

function mergeConversationSummary(summary) {
  const normalized = normalizeConversation(summary);
  const index = state.conversations.findIndex((item) => item.id === normalized.id);

  if (index === -1) {
    state.conversations.unshift(normalized);
    return normalized;
  }

  const existing = state.conversations[index];
  state.conversations[index] = {
    ...existing,
    ...normalized,
    messages: Array.isArray(existing.messages) ? existing.messages : [],
  };
  return state.conversations[index];
}

function replaceMessageInConversation(conversationId, nextMessage) {
  const conversation = getConversationById(conversationId);
  if (!conversation) {
    return null;
  }

  const normalized = normalizeMessage({
    ...nextMessage,
    conversationId: nextMessage.conversationId || nextMessage.conversation_id || conversationId,
  });
  const index = Array.isArray(conversation.messages)
    ? conversation.messages.findIndex((message) => message.id === normalized.id)
    : -1;

  if (index === -1) {
    return null;
  }

  conversation.messages[index] = {
    ...conversation.messages[index],
    ...normalized,
  };
  conversation.updatedAt = new Date().toISOString();
  return conversation.messages[index];
}

function removeConversationFromState(conversationId) {
  state.conversations = state.conversations.filter((item) => item.id !== conversationId);
  if (state.activeConversationId === conversationId) {
    state.activeConversationId = null;
  }
  if (state.organizationPanel?.conversationId === conversationId) {
    state.organizationPanel.conversationId = state.activeConversationId || null;
  }
}

async function fetchModelsAndConversations() {
  const [nextModels, summaries, organization] = await Promise.all([
    apiRequest("/api/models"),
    apiRequest("/api/conversations"),
    apiRequest("/api/organization"),
  ]);

  models = Array.isArray(nextModels) && nextModels.length ? nextModels : models;
  state.conversations = Array.isArray(summaries)
    ? summaries.map(normalizeConversation)
    : [];
  state.organization = normalizeOrganizationSnapshot(organization);
  syncOrganizationSelections();
}

async function fetchConversationDetail(conversationId) {
  const detail = await apiRequest(`/api/conversations/${conversationId}`);
  return replaceConversation(detail);
}

async function fetchConversationSnapshot(conversationId) {
  const detail = await apiRequest(`/api/conversations/${conversationId}`);
  return normalizeConversation(detail);
}

function conversationHasOrphanedStreamingMessages(conversation) {
  if (!conversation?.messages?.length) {
    return false;
  }

  const activeStreamConversationId = state.streamingTask?.conversationId || "";
  if (activeStreamConversationId === conversation.id) {
    return false;
  }

  return conversation.messages.some(
    (message) => message?.role === "assistant" && message.status === "streaming"
  );
}

function scheduleConversationRecovery(conversationId, delay = 900) {
  const normalizedConversationId =
    typeof conversationId === "string" && conversationId.trim() ? conversationId.trim() : "";
  if (!normalizedConversationId || runtime.conversationRecoveryTimers.has(normalizedConversationId)) {
    return;
  }

  const timer = window.setTimeout(async () => {
    runtime.conversationRecoveryTimers.delete(normalizedConversationId);

    const conversation = getConversationById(normalizedConversationId);
    if (
      !conversation ||
      state.threadLoadingConversationId === normalizedConversationId ||
      state.streamingTask?.conversationId === normalizedConversationId ||
      !conversationHasOrphanedStreamingMessages(conversation)
    ) {
      return;
    }

    try {
      const snapshot = await fetchConversationSnapshot(normalizedConversationId);
      if (state.streamingTask?.conversationId === normalizedConversationId) {
        return;
      }
      replaceConversation(snapshot);
      saveAndRender();
    } catch (error) {
      // Ignore transient reconciliation failures and allow later retries.
    }

    const nextConversation = getConversationById(normalizedConversationId);
    if (nextConversation && conversationHasOrphanedStreamingMessages(nextConversation)) {
      scheduleConversationRecovery(normalizedConversationId, 2200);
    }
  }, Math.max(Number(delay) || 0, 0));

  runtime.conversationRecoveryTimers.set(normalizedConversationId, timer);
}

async function restoreActiveConversationDetail() {
  const activeConversationId =
    typeof state.activeConversationId === "string" ? state.activeConversationId.trim() : "";
  if (!activeConversationId || state.workspaceView !== "chat") {
    return;
  }

  const activeConversation = getConversationById(activeConversationId);
  if (!activeConversation) {
    state.activeConversationId = null;
    return;
  }

  const hasMessages =
    Array.isArray(activeConversation.messages) && activeConversation.messages.length > 0;
  if (hasMessages) {
    return;
  }

  state.threadLoadingConversationId = activeConversationId;
  saveAndRender();

  try {
    await fetchConversationDetail(activeConversationId);
  } catch (error) {
    console.error(error);
    state.activeConversationId = null;
    showToast("恢复上一条会话失败，已返回首页");
  } finally {
    state.threadLoadingConversationId = null;
  }
}

async function createConversationRemote(modelId) {
  const conversation = await apiRequest("/api/conversations", {
    method: "POST",
    body: JSON.stringify({ modelId }),
  });
  return replaceConversation(conversation);
}

async function patchConversationRemote(conversationId, payload) {
  const conversation = await apiRequest(`/api/conversations/${conversationId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return replaceConversation(conversation);
}

async function createFolderRemote(name) {
  const organization = await apiRequest("/api/folders", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
  applyOrganizationSnapshot(organization);
  return state.organization;
}

async function updateFolderRemote(folderId, name) {
  const organization = await apiRequest(`/api/folders/${folderId}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
  applyOrganizationSnapshot(organization);
  return state.organization;
}

async function deleteFolderRemote(folderId) {
  const organization = await apiRequest(`/api/folders/${folderId}`, {
    method: "DELETE",
  });
  applyOrganizationSnapshot(organization);
  return state.organization;
}

async function createTagRemote(name) {
  const organization = await apiRequest("/api/tags", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
  applyOrganizationSnapshot(organization);
  return state.organization;
}

async function updateTagRemote(tagId, name) {
  const organization = await apiRequest(`/api/tags/${tagId}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
  applyOrganizationSnapshot(organization);
  return state.organization;
}

async function deleteTagRemote(tagId) {
  const organization = await apiRequest(`/api/tags/${tagId}`, {
    method: "DELETE",
  });
  applyOrganizationSnapshot(organization);
  return state.organization;
}

async function deleteConversationRemote(conversationId) {
  await apiRequest(`/api/conversations/${conversationId}`, {
    method: "DELETE",
  });
  removeConversationFromState(conversationId);
}

async function generateArtifactRemote(conversationId, messageId, kind) {
  return apiRequest(`/api/conversations/${conversationId}/messages/${messageId}/artifacts`, {
    method: "POST",
    body: JSON.stringify({ kind }),
  });
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hashString(value) {
  let hash = 0;
  const source = String(value || "");
  for (let index = 0; index < source.length; index += 1) {
    hash = (hash << 5) - hash + source.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

function getArtifactPaletteKey(messageId, kind, seed = "") {
  const source = [messageId, kind, seed].filter(Boolean).join("|") || String(kind || "graph");
  const bucket = parseInt(hashString(source), 36);
  return ARTIFACT_PALETTES[Math.abs(bucket) % ARTIFACT_PALETTES.length];
}

function encodeDataAttribute(value) {
  return encodeURIComponent(JSON.stringify(value));
}

function decodeDataAttribute(value) {
  return JSON.parse(decodeURIComponent(String(value || "")));
}

function isDockedArtifactWorkspace() {
  return window.innerWidth >= DOCKED_ARTIFACT_BREAKPOINT;
}

function shouldDockArtifactWorkspace(descriptor = state.artifactWorkspace.active) {
  if (!descriptor) {
    return false;
  }

  return (
    isDockedArtifactWorkspace() &&
    descriptor.kind !== "solution-sheet" &&
    !isVisualizationArtifactDescriptor(descriptor)
  );
}

function getArtifactKindLabel(kind) {
  return ARTIFACT_KIND_LABELS[kind] || String(kind || "Artifact");
}

function getArtifactGroupId(messageId) {
  return `message-artifacts:${messageId || "standalone"}`;
}

function getMessageArtifactGroupTitle(message) {
  if (message?.role === "assistant") {
    return "这条回复中的内容";
  }

  return "这条消息中的内容";
}

function normalizeArtifactLanguage(rawLanguage) {
  return String(rawLanguage || "").trim();
}

function getCodeArtifactKind(rawLanguage) {
  const normalizedLanguage = normalizeArtifactLanguage(rawLanguage);
  const baseLanguage = normalizedLanguage.split(/\s+/)[0].toLowerCase();

  if (baseLanguage === "mermaid") {
    return "mermaid";
  }

  if (DATA_ARTIFACT_KINDS.has(baseLanguage)) {
    return baseLanguage;
  }

  return "code";
}

function getArtifactLanguageLabel(rawLanguage) {
  const normalizedLanguage = normalizeArtifactLanguage(rawLanguage);
  if (!normalizedLanguage) {
    return "TEXT";
  }

  const baseLanguage = normalizedLanguage.split(/\s+/)[0].toLowerCase();
  if (baseLanguage === "plaintext") {
    return "TEXT";
  }

  return baseLanguage.toUpperCase();
}

function getMarkedTokens(markdown) {
  if (!window.marked?.lexer) {
    return [];
  }

  try {
    return window.marked.lexer(normalizeMarkdownForRender(markdown), {
      gfm: true,
      breaks: true,
      headerIds: false,
      mangle: false,
    });
  } catch (error) {
    console.error("Marked lexer failed", error);
    return [];
  }
}

function walkMarkedTokenCollection(tokens, visitor) {
  if (!Array.isArray(tokens) || typeof visitor !== "function") {
    return;
  }

  tokens.forEach((token) => {
    if (!token || typeof token !== "object") {
      return;
    }

    visitor(token);

    if (Array.isArray(token.tokens)) {
      walkMarkedTokenCollection(token.tokens, visitor);
    }

    if (Array.isArray(token.items)) {
      token.items.forEach((item) => {
        if (item?.tokens) {
          walkMarkedTokenCollection(item.tokens, visitor);
        }
        if (Array.isArray(item?.items)) {
          walkMarkedTokenCollection(item.items, visitor);
        }
      });
    }
  });
}

function extractMarkedTableCellText(cell) {
  if (cell == null) {
    return "";
  }

  if (typeof cell === "string") {
    return cell.trim();
  }

  if (typeof cell.text === "string") {
    return cell.text.trim();
  }

  if (typeof cell.raw === "string") {
    return cell.raw.trim();
  }

  return String(cell).trim();
}

function buildMarkdownTableFromToken(token) {
  if (!token || token.type !== "table") {
    return "";
  }

  if (typeof token.raw === "string" && token.raw.trim()) {
    return token.raw.trim();
  }

  const headers = Array.isArray(token.header)
    ? token.header.map((cell) => extractMarkedTableCellText(cell))
    : [];

  if (!headers.length) {
    return "";
  }

  const alignments = Array.isArray(token.align) ? token.align : [];
  const separator = headers.map((_, index) => {
    switch (String(alignments[index] || "").toLowerCase()) {
      case "left":
        return ":---";
      case "right":
        return "---:";
      case "center":
        return ":---:";
      default:
        return "---";
    }
  });

  const rowLines = Array.isArray(token.rows)
    ? token.rows.map((row) => {
        const cells = Array.isArray(row) ? row : [];
        return `| ${cells.map((cell) => extractMarkedTableCellText(cell)).join(" | ")} |`;
      })
    : [];

  return [
    `| ${headers.join(" | ")} |`,
    `| ${separator.join(" | ")} |`,
    ...rowLines,
  ]
    .join("\n")
    .trim();
}

function buildInlineArtifactDescriptor(message, artifact) {
  if (!message || !artifact) {
    return null;
  }

  const kind = artifact.kind;
  const normalizedLanguage = normalizeArtifactLanguage(artifact.language);
  const source = String(artifact.source || "").replace(/\s+$/, "");
  const order = Number.isFinite(artifact.order) ? Number(artifact.order) : 0;
  const ordinal = order + 1;
  const groupId = getArtifactGroupId(message.id);
  const groupTitle = getMessageArtifactGroupTitle(message);

  if (!source && kind !== "table") {
    return null;
  }

  let title = `代码块 ${ordinal}`;
  let subtitle = normalizedLanguage ? getArtifactLanguageLabel(normalizedLanguage) : "TEXT";
  let copyPayload = source;

  if (kind === "mermaid") {
    title = `Mermaid 图表 ${ordinal}`;
    subtitle = "Mermaid 流程图 / 图表源码";
  } else if (kind === "table") {
    title = `Markdown 表格 ${ordinal}`;
    subtitle = "更宽的独立表格视图";
  } else if (kind === "json") {
    title = `JSON 数据 ${ordinal}`;
    subtitle = "结构化数据视图";
    try {
      copyPayload = JSON.stringify(JSON.parse(source), null, 2);
    } catch (error) {
      copyPayload = source;
    }
  } else if (kind === "csv" || kind === "tsv") {
    title = `${getArtifactKindLabel(kind)} 数据 ${ordinal}`;
    subtitle = "表格化数据预览";
  }

  return {
    id: `artifact-${message.id}-${hashString(`${kind}|${normalizedLanguage}|${ordinal}|${source}`)}`,
    messageId: message.id,
    kind,
    title,
    subtitle,
    language: normalizedLanguage,
    source,
    payload: source,
    copyPayload,
    groupId,
    groupTitle,
    order,
  };
}

function collectInlineArtifactDescriptorsFromMarkdown(markdown, message) {
  const descriptors = [];
  const renderQueue = [];
  let order = 0;

  walkMarkedTokenCollection(getMarkedTokens(markdown), (token) => {
    if (token.type === "code") {
      const language = token.lang || "";
      const descriptor = buildInlineArtifactDescriptor(message, {
        kind: getCodeArtifactKind(language),
        language,
        source: token.text || "",
        order,
      });
      order += 1;
      if (!descriptor) {
        return;
      }
      descriptors.push(descriptor);
      renderQueue.push({
        type: "code",
        descriptor,
      });
      return;
    }

    if (token.type === "table") {
      const rawTable = buildMarkdownTableFromToken(token);
      const descriptor = buildInlineArtifactDescriptor(message, {
        kind: "table",
        language: "markdown",
        source: rawTable,
        order,
      });
      order += 1;
      if (!descriptor) {
        return;
      }
      descriptors.push(descriptor);
      renderQueue.push({
        type: "table",
        descriptor,
      });
    }
  });

  return {
    descriptors,
    renderQueue,
  };
}

function extractVisualizationBlocks(text) {
  const source = String(text || "");
  const pattern = /```([^\n`]*)\n([\s\S]*?)```/g;
  const cleanParts = [];
  const artifacts = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(source))) {
    const [rawBlock, rawLanguage, rawCode] = match;
    const kind = extractVisualizationKind(rawLanguage);
    cleanParts.push(source.slice(lastIndex, match.index));
    if (kind) {
      artifacts.push({
        kind,
        language: String(rawLanguage || "").trim(),
        rawCode: String(rawCode || "").trim(),
        rawBlock: rawBlock.trim(),
      });
    } else {
      cleanParts.push(rawBlock);
    }
    lastIndex = pattern.lastIndex;
  }

  cleanParts.push(source.slice(lastIndex));

  return {
    cleanContent: cleanParts.join("").replace(/\n{3,}/g, "\n\n").trim(),
    artifacts,
  };
}

function isSolutionSheetFence(rawLanguage) {
  const language = String(rawLanguage || "").trim().toLowerCase();
  if (!language) {
    return false;
  }

  const firstToken = language.split(/[\s,_]+/).find(Boolean) || "";
  return firstToken === "solution-sheet" || firstToken === "solutionsheet";
}

function extractSolutionSheetBlocks(text) {
  const source = String(text || "");
  const pattern = /```([^\n`]*)\n([\s\S]*?)```/g;
  const cleanParts = [];
  const solutionSheets = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(source))) {
    const [rawBlock, rawLanguage, rawCode] = match;
    cleanParts.push(source.slice(lastIndex, match.index));
    if (isSolutionSheetFence(rawLanguage)) {
      solutionSheets.push({
        language: String(rawLanguage || "").trim(),
        rawCode: String(rawCode || "").trim(),
        rawBlock: rawBlock.trim(),
      });
    } else {
      cleanParts.push(rawBlock);
    }
    lastIndex = pattern.lastIndex;
  }

  cleanParts.push(source.slice(lastIndex));
  let cleanContent = cleanParts.join("");
  cleanContent = cleanContent.replace(/```solution[-_\s]?sheet[^\n]*\n[\s\S]*$/i, "");

  return {
    cleanContent: cleanContent.replace(/\n{3,}/g, "\n\n").trim(),
    solutionSheets,
  };
}

function normalizeSolutionSheetSource(rawSource) {
  const source = String(rawSource || "").trim();
  if (!source) {
    return "";
  }

  const nestedFenceMatch = source.match(/^```(?:markdown|md|text|plaintext|plain)?\s*\n([\s\S]*?)\n```$/i);
  if (nestedFenceMatch) {
    return String(nestedFenceMatch[1] || "").trim();
  }

  return source;
}

function buildSolutionSheetDescriptor(message, solutionSheet) {
  if (!message?.id || !solutionSheet?.rawCode) {
    return null;
  }

  const normalizedSource = normalizeSolutionSheetSource(solutionSheet.rawCode);

  return {
    id: `solution-sheet:${message.id}`,
    messageId: message.id,
    kind: "solution-sheet",
    title: "标准完整解法",
    subtitle: "在独立阅读视图查看完整步骤",
    summary: "考试规范版书写，适合单独查看完整作答过程",
    language: "markdown",
    source: normalizedSource,
    copyPayload: normalizedSource,
    groupId: getArtifactGroupId(message.id),
    groupTitle: "这条回复中的内容",
    payload: normalizedSource,
  };
}

function getMessageArtifacts(text) {
  const { cleanContent: withoutSolutionSheet, solutionSheets } = extractSolutionSheetBlocks(text);
  const { cleanContent, artifacts } = extractVisualizationBlocks(withoutSolutionSheet);
  const latestByKind = new Map();
  artifacts.forEach((artifact, index) => {
    latestByKind.set(artifact.kind, {
      ...artifact,
      index,
    });
  });

  return {
    cleanContent,
    artifacts: [...latestByKind.values()]
      .sort((left, right) => left.index - right.index)
      .map(({ index, ...artifact }) => artifact),
    solutionSheet: solutionSheets.length ? solutionSheets[solutionSheets.length - 1] : null,
  };
}

function stripVisualizationBlocks(text) {
  return extractVisualizationBlocks(text).cleanContent;
}

function createMessageArtifactContext(message) {
  const { cleanContent, artifacts: visualizationArtifacts, solutionSheet } = getMessageArtifacts(
    message?.content || ""
  );
  const inlineArtifactsState = collectInlineArtifactDescriptorsFromMarkdown(
    cleanContent,
    message
  );
  const solutionSheetDescriptor = buildSolutionSheetDescriptor(message, solutionSheet);
  const visualizationDescriptors = visualizationArtifacts
    .map((artifact) => buildArtifactDescriptorFromMessageArtifact(message, artifact))
    .filter(Boolean);
  const allDescriptors = [
    ...(solutionSheetDescriptor ? [solutionSheetDescriptor] : []),
    ...inlineArtifactsState.descriptors,
    ...visualizationDescriptors,
  ];
  let renderQueueIndex = 0;

  return {
    cleanContent,
    visualizationArtifacts,
    solutionSheet,
    solutionSheetDescriptor,
    inlineArtifacts: inlineArtifactsState.descriptors,
    allDescriptors,
    takeNextRenderableArtifact(expectedType) {
      while (renderQueueIndex < inlineArtifactsState.renderQueue.length) {
        const entry = inlineArtifactsState.renderQueue[renderQueueIndex];
        renderQueueIndex += 1;
        if (!expectedType || entry.type === expectedType) {
          return entry.descriptor;
        }
      }
      return null;
    },
  };
}

function getMessageArtifactDescriptors(message) {
  if (!message) {
    return [];
  }

  return createMessageArtifactContext(message).allDescriptors;
}

function resolveMessageArtifactDescriptor(messageId, artifactId) {
  if (!messageId || !artifactId) {
    return null;
  }

  const conversation = getActiveConversation();
  const message = conversation?.messages?.find((item) => item.id === messageId);
  if (!message) {
    return null;
  }

  return (
    getMessageArtifactDescriptors(message).find((descriptor) => descriptor.id === artifactId) ||
    null
  );
}

function getArtifactJobKey(messageId, kind) {
  return `${messageId}:${kind}`;
}

function getArtifactJob(messageId, kind) {
  return state.artifactJobs[getArtifactJobKey(messageId, kind)] || null;
}

function setArtifactJobState(messageId, kind, job) {
  state.artifactJobs[getArtifactJobKey(messageId, kind)] = {
    ...(job || {}),
  };
}

function clearArtifactJobState(messageId, kind) {
  delete state.artifactJobs[getArtifactJobKey(messageId, kind)];
}

function getArtifactTransition(messageId, kind) {
  const entry = runtime.artifactTransitions.get(getArtifactJobKey(messageId, kind));
  if (!entry) {
    return null;
  }

  if (entry.expiresAt <= Date.now()) {
    runtime.artifactTransitions.delete(getArtifactJobKey(messageId, kind));
    return null;
  }

  return entry.phase;
}

function setArtifactTransition(messageId, kind, phase, duration = 900) {
  const key = getArtifactJobKey(messageId, kind);
  const existingTimer = runtime.artifactTransitionTimers.get(key);
  if (existingTimer) {
    window.clearTimeout(existingTimer);
  }

  runtime.artifactTransitions.set(key, {
    phase,
    expiresAt: Date.now() + duration,
  });

  const timer = window.setTimeout(() => {
    runtime.artifactTransitionTimers.delete(key);
    const current = runtime.artifactTransitions.get(key);
    if (!current || current.phase !== phase) {
      return;
    }
    runtime.artifactTransitions.delete(key);
    render();
  }, duration);

  runtime.artifactTransitionTimers.set(key, timer);
}

function renderStreamingHtml(text) {
  return escapeHtml(text).replace(/\n/g, "<br>");
}

function normalizeMarkdownForRender(markdown) {
  const lines = normalizeMathDelimitersForMarkdown(
    String(markdown || "")
      .replace(/\r\n/g, "\n")
      .replace(/\t/g, "  ")
  )
    .split("\n")
    .map((line) =>
      line
        .replace(/\*\*([^*\n]+?)\s+\*\*(?=\s*$)/g, "**$1**")
        .replace(/__([^_\n]+?)\s+__(?=\s*$)/g, "__$1__")
        .replace(/[ \t]+$/g, "")
    );

  const normalized = [];
  const blockStartPattern =
    /^(#{1,6}\s|>\s|[-*+]\s|\d+\.\s|```|~~~|\|.+\||\$\$|\\\[)/;

  lines.forEach((line, index) => {
    const previous = normalized[normalized.length - 1] || "";
    const trimmed = line.trim();
    const previousTrimmed = previous.trim();
    const nextTrimmed = index + 1 < lines.length ? lines[index + 1].trim() : "";

    if (
      trimmed &&
      blockStartPattern.test(trimmed) &&
      previousTrimmed &&
      !blockStartPattern.test(previousTrimmed) &&
      previousTrimmed !== "---"
    ) {
      normalized.push("");
    }

    normalized.push(line);

    if (
      /^```|^~~~/.test(trimmed) &&
      nextTrimmed &&
      !blockStartPattern.test(nextTrimmed) &&
      !previousTrimmed
    ) {
      normalized.push("");
    }
  });

  return normalized
    .join("\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

function hasUnclosedCodeFence(markdown) {
  const fences = String(markdown || "").match(/^(```|~~~)/gm);
  return Array.isArray(fences) && fences.length % 2 === 1;
}

function sanitizeRenderedHtml(html) {
  if (!html || typeof document === "undefined") {
    return String(html || "");
  }

  const template = document.createElement("template");
  template.innerHTML = String(html);

  const blockedTags = new Set([
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "link",
    "meta",
    "base",
    "form",
  ]);

  const allowedTags = new Set([
    "a",
    "blockquote",
    "br",
    "button",
    "code",
    "del",
    "div",
    "em",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "hr",
    "input",
    "li",
    "ol",
    "p",
    "path",
    "pre",
    "rect",
    "span",
    "strong",
    "svg",
    "table",
    "tbody",
    "td",
    "th",
    "thead",
    "tr",
    "ul",
  ]);

  const allowedAttrs = new Set([
    "aria-hidden",
    "aria-label",
    "aria-checked",
    "checked",
    "class",
    "colspan",
    "data-action",
    "data-artifact-id",
    "data-message-id",
    "data-tooltip",
    "data-visualization-action",
    "data-visualization-board",
    "data-visualization-card",
    "data-visualization-controls",
    "data-visualization-kind",
    "data-visualization-spec",
    "data-visualization-status",
    "disabled",
    "d",
    "fill",
    "focusable",
    "height",
    "href",
    "rel",
    "role",
    "rowspan",
    "rx",
    "stroke",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-width",
    "target",
    "title",
    "type",
    "viewBox",
    "width",
    "x",
    "y",
  ]);

  const walk = (node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return;
    }

    const tagName = node.tagName.toLowerCase();

    if (blockedTags.has(tagName)) {
      node.remove();
      return;
    }

    if (!allowedTags.has(tagName)) {
      const childNodes = Array.from(node.childNodes);
      const fragment = document.createDocumentFragment();
      childNodes.forEach((child) => fragment.appendChild(child));
      node.replaceWith(fragment);
      childNodes.forEach(walk);
      return;
    }

    Array.from(node.attributes).forEach((attribute) => {
      const attrName = attribute.name;
      const lowerName = attrName.toLowerCase();
      const value = attribute.value || "";

      if (lowerName.startsWith("on") || lowerName === "style" || lowerName === "srcdoc") {
        node.removeAttribute(attrName);
        return;
      }

      if (!allowedAttrs.has(attrName) && !allowedAttrs.has(lowerName)) {
        node.removeAttribute(attrName);
        return;
      }

      if (lowerName === "href") {
        const safe = /^(https?:|mailto:|tel:|#)/i.test(value.trim());
        if (!safe) {
          node.removeAttribute(attrName);
          return;
        }
        if (tagName === "a") {
          node.setAttribute("target", "_blank");
          node.setAttribute("rel", "noreferrer");
        }
      }

      if (tagName === "input") {
        node.setAttribute("type", "checkbox");
        node.setAttribute("disabled", "");
      }
    });

    Array.from(node.childNodes).forEach(walk);
  };

  Array.from(template.content.childNodes).forEach(walk);
  return template.innerHTML;
}

function buildCitationTooltip(source) {
  const title = typeof source?.title === "string" ? source.title.trim() : "";
  const domain = typeof source?.domain === "string" ? source.domain.trim() : deriveSourceDomain(source?.url);
  return [title, domain].filter(Boolean).join(" · ");
}

function trimSearchPopoverSnippet(snippet, maxLength = 180) {
  const normalized = String(snippet || "").replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "";
  }

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, Math.max(60, maxLength - 1)).trim()}…`;
}

function getSearchPopoverContent(source) {
  if (!source || typeof source !== "object") {
    return null;
  }

  const title = typeof source.title === "string" ? source.title.trim() : "";
  const domain = typeof source.domain === "string" ? source.domain.trim() : deriveSourceDomain(source.url);
  const snippet = trimSearchPopoverSnippet(source.snippet || "");

  if (!title && !domain && !snippet) {
    return null;
  }

  return {
    title,
    domain,
    snippet,
  };
}

function buildSearchPopoverMarkup(source, className) {
  const content = getSearchPopoverContent(source);
  if (!content) {
    return "";
  }

  return [
    `<span class="${escapeHtml(className)} search-popover" aria-hidden="true">`,
    content.title ? `<span class="search-popover__title">${escapeHtml(content.title)}</span>` : "",
    content.domain ? `<span class="search-popover__domain">${escapeHtml(content.domain)}</span>` : "",
    content.snippet ? `<span class="search-popover__snippet">${escapeHtml(content.snippet)}</span>` : "",
    "</span>",
  ].join("");
}

function appendSearchPopoverElement(container, source, className) {
  const content = getSearchPopoverContent(source);
  if (!container || !content) {
    return;
  }

  const popover = document.createElement("span");
  popover.className = `${className} search-popover`;
  popover.setAttribute("aria-hidden", "true");

  if (content.title) {
    const title = document.createElement("span");
    title.className = "search-popover__title";
    title.textContent = content.title;
    popover.appendChild(title);
  }

  if (content.domain) {
    const domain = document.createElement("span");
    domain.className = "search-popover__domain";
    domain.textContent = content.domain;
    popover.appendChild(domain);
  }

  if (content.snippet) {
    const snippet = document.createElement("span");
    snippet.className = "search-popover__snippet";
    snippet.textContent = content.snippet;
    popover.appendChild(snippet);
  }

  container.appendChild(popover);
}

function decorateRenderedMessageHtmlWithCitations(html, sources) {
  const normalizedSources = normalizeMessageSources(sources);
  if (!html || typeof document === "undefined" || !normalizedSources.length) {
    return String(html || "");
  }

  const sourceMap = new Map(normalizedSources.map((source) => [Number(source.id), source]));
  const template = document.createElement("template");
  template.innerHTML = String(html);
  const blockedTags = new Set(["CODE", "PRE", "A", "BUTTON", "SVG"]);

  const walk = (node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      if (blockedTags.has(node.tagName)) {
        return;
      }
      Array.from(node.childNodes).forEach(walk);
      return;
    }

    if (node.nodeType !== Node.TEXT_NODE) {
      return;
    }

    const text = node.nodeValue || "";
    const pattern = /\[(\d+)\]/g;
    let match = pattern.exec(text);
    if (!match) {
      return;
    }

    const fragment = document.createDocumentFragment();
    let lastIndex = 0;

    do {
      const citationId = Number(match[1]);
      const source = sourceMap.get(citationId);
      if (!source) {
        continue;
      }

      if (match.index > lastIndex) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }

      const anchor = document.createElement("a");
      const tooltip = buildCitationTooltip(source);
      anchor.className = "citation-badge";
      anchor.href = source.url;
      anchor.target = "_blank";
      anchor.rel = "noreferrer";
      anchor.textContent = `[${citationId}]`;
      anchor.setAttribute("aria-label", `查看来源 [${citationId}]：${source.title}`);
      anchor.setAttribute("title", tooltip || source.title);
      appendSearchPopoverElement(anchor, source, "citation-popover");
      fragment.appendChild(anchor);
      lastIndex = match.index + match[0].length;
    } while ((match = pattern.exec(text)));

    if (!fragment.childNodes.length) {
      return;
    }

    if (lastIndex < text.length) {
      fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
    }

    node.parentNode?.replaceChild(fragment, node);
  };

  Array.from(template.content.childNodes).forEach(walk);
  return template.innerHTML;
}

function renderStreamingStructuredContent(text, options = {}) {
  const source = normalizeMarkdownForRender(text);
  if (!source.trim()) {
    return "";
  }

  if (hasUnclosedCodeFence(source)) {
    return `<div class="message__streaming-plain">${renderStreamingHtml(source)}</div>`;
  }

  const markdown = renderMarkdown(source, {
    streaming: true,
    sources: options.sources,
  });

  if (markdown && markdown.trim()) {
    return `<div class="message__markdown message__markdown--streaming-preview">${markdown}</div>`;
  }

  return `<div class="message__streaming-plain">${renderStreamingHtml(source)}</div>`;
}

function renderStreamingMarkdownPreview(text) {
  return renderStreamingStructuredContent(text, {
    field: "thinkingSummary",
  });
}

function normalizeMathDelimiterSegment(source) {
  return String(source || "").replace(/\\{2,}(?=[()[\]])/g, "\\");
}

function normalizeMathDelimitersInLine(source) {
  const line = String(source || "");
  let output = "";
  let cursor = 0;

  while (cursor < line.length) {
    const tickIndex = line.indexOf("`", cursor);
    if (tickIndex === -1) {
      output += normalizeMathDelimiterSegment(line.slice(cursor));
      break;
    }

    output += normalizeMathDelimiterSegment(line.slice(cursor, tickIndex));

    let tickCount = 1;
    while (line[tickIndex + tickCount] === "`") {
      tickCount += 1;
    }

    const fence = "`".repeat(tickCount);
    const closeIndex = line.indexOf(fence, tickIndex + tickCount);
    if (closeIndex === -1) {
      output += line.slice(tickIndex);
      break;
    }

    output += line.slice(tickIndex, closeIndex + tickCount);
    cursor = closeIndex + tickCount;
  }

  return output;
}

function normalizeMathDelimitersForMarkdown(source) {
  const lines = String(source || "").split("\n");
  const normalized = [];
  let activeFenceMarker = "";

  lines.forEach((line) => {
    const trimmed = line.trimStart();
    const fenceMatch = trimmed.match(/^(```+|~~~+)/);
    if (fenceMatch) {
      const fenceMarker = fenceMatch[1][0];
      if (!activeFenceMarker) {
        activeFenceMarker = fenceMarker;
      } else if (activeFenceMarker === fenceMarker) {
        activeFenceMarker = "";
      }
      normalized.push(line);
      return;
    }

    normalized.push(activeFenceMarker ? line : normalizeMathDelimitersInLine(line));
  });

  return normalized.join("\n");
}

function textContainsMathDelimiters(source) {
  return /\\\(|\\\[|\$\$?/.test(normalizeMathDelimitersForMarkdown(source));
}

function hasIncompleteMathDelimiters(source) {
  const normalized = normalizeMathDelimitersForMarkdown(source);
  const blockDollarCount = (normalized.match(/\$\$/g) || []).length;
  const inlineOpenCount = (normalized.match(/\\\(/g) || []).length;
  const inlineCloseCount = (normalized.match(/\\\)/g) || []).length;
  const blockOpenCount = (normalized.match(/\\\[/g) || []).length;
  const blockCloseCount = (normalized.match(/\\\]/g) || []).length;

  if (blockDollarCount % 2 === 1) {
    return true;
  }

  return inlineOpenCount !== inlineCloseCount || blockOpenCount !== blockCloseCount;
}

function protectMathDelimiters(source) {
  const placeholders = [];
  const nextToken = (raw) => {
    const token = `ZZZMATHPLACEHOLDER${placeholders.length}ZZZ`;
    placeholders.push({ token, raw });
    return token;
  };

  const protectedSource = normalizeMathDelimitersForMarkdown(source)
    .replace(/\\\[((?:[\s\S]*?))\\\]/g, (match) => nextToken(match))
    .replace(/\\\(((?:[\s\S]*?))\\\)/g, (match) => nextToken(match));

  return {
    protectedSource,
    placeholders,
  };
}

function restoreMathDelimiters(html, placeholders = []) {
  return placeholders.reduce((output, placeholder) => {
    return output.split(placeholder.token).join(escapeHtml(placeholder.raw));
  }, String(html || ""));
}

function renderMarkdownFallbackInline(text) {
  const codeTokens = [];
  const linkTokens = [];

  let html = String(text || "")
    .replace(/`([^`\n]+)`/g, (match, code) => {
      const token = `@@INLINE_CODE_${codeTokens.length}@@`;
      codeTokens.push({
        token,
        html: `<code>${escapeHtml(code)}</code>`,
      });
      return token;
    })
    .replace(/\[([^\]]+)\]\(((?:https?:|mailto:|tel:)[^)]+)\)/g, (match, label, href) => {
      const token = `@@INLINE_LINK_${linkTokens.length}@@`;
      linkTokens.push({
        token,
        html: `<a href="${escapeHtml(String(href || "").trim())}" target="_blank" rel="noreferrer">${escapeHtml(
          label
        )}</a>`,
      });
      return token;
    });

  html = escapeHtml(html)
    .replace(/\*\*([^\n]+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^\n]+?)__/g, "<strong>$1</strong>")
    .replace(/~~([^\n]+?)~~/g, "<del>$1</del>")
    .replace(/(^|[^\*])\*([^*\n]+?)\*(?!\*)/g, "$1<em>$2</em>")
    .replace(/(^|[^_])_([^_\n]+?)_(?!_)/g, "$1<em>$2</em>")
    .replace(/\n/g, "<br>");

  [...codeTokens, ...linkTokens].forEach((entry) => {
    html = html.replaceAll(entry.token, entry.html);
  });

  return html;
}

function isMarkdownFallbackRule(line) {
  return /^(?:-{3,}|\*{3,}|_{3,})$/.test(String(line || "").trim());
}

function isMarkdownFallbackBlockStart(line) {
  const trimmed = String(line || "").trim();
  if (!trimmed) {
    return false;
  }

  return (
    /^#{1,6}\s+/.test(trimmed) ||
    /^>\s?/.test(trimmed) ||
    /^[-*+]\s+/.test(trimmed) ||
    /^\d+\.\s+/.test(trimmed) ||
    /^(```|~~~)/.test(trimmed) ||
    isMarkdownFallbackRule(trimmed)
  );
}

function renderMarkdownFallbackBlockquote(lines) {
  const content = lines
    .map((line) => String(line || "").trim().replace(/^>\s?/, ""))
    .join("\n")
    .trim();

  if (!content) {
    return "";
  }

  return `<blockquote><p>${renderMarkdownFallbackInline(content)}</p></blockquote>`;
}

function renderMarkdownFallbackList(lines, options = {}, ordered = false) {
  const tagName = ordered ? "ol" : "ul";
  const markerPattern = ordered ? /^\d+\.\s+(.+)$/ : /^[-*+]\s+(.+)$/;
  const items = [];
  let index = 0;

  while (index < lines.length) {
    const firstLine = String(lines[index] || "");
    const firstMatch = firstLine.trim().match(markerPattern);
    if (!firstMatch) {
      break;
    }

    const itemLines = [firstMatch[1]];
    index += 1;

    while (index < lines.length) {
      const nextLine = String(lines[index] || "");
      const nextTrimmed = nextLine.trim();
      if (!nextTrimmed) {
        index += 1;
        break;
      }
      if (markerPattern.test(nextTrimmed) || isMarkdownFallbackBlockStart(nextTrimmed)) {
        break;
      }
      itemLines.push(nextTrimmed);
      index += 1;
    }

    items.push(`<li>${renderMarkdownFallbackInline(itemLines.join("\n"))}</li>`);
  }

  return {
    html: items.length ? `<${tagName}>${items.join("")}</${tagName}>` : "",
    consumed: index,
  };
}

function renderMarkdownFallbackCodeBlock(code, language, options = {}) {
  const normalizedLanguage = String(language || "").trim() || "text";
  const visualizationKind = extractVisualizationKind(normalizedLanguage);

  if (visualizationKind) {
    return renderVisualizationCard(visualizationKind, code, options);
  }

  return renderCodeBlock(code, normalizedLanguage, {
    messageId: options.messageId || "",
    artifactDescriptor: options.artifactContext?.takeNextRenderableArtifact("code") || null,
  });
}

function renderMarkdownFallback(markdown, options = {}) {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const currentLine = String(lines[index] || "");
    const trimmed = currentLine.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    const fenceMatch = trimmed.match(/^(```|~~~)\s*(.*)$/);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const language = fenceMatch[2] || "";
      const codeLines = [];
      index += 1;
      while (index < lines.length && String(lines[index] || "").trim() !== fence) {
        codeLines.push(String(lines[index] || ""));
        index += 1;
      }
      if (index < lines.length) {
        index += 1;
      }
      blocks.push(renderMarkdownFallbackCodeBlock(codeLines.join("\n"), language, options));
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(headingMatch[1].length, 6);
      blocks.push(`<h${level}>${renderMarkdownFallbackInline(headingMatch[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (isMarkdownFallbackRule(trimmed)) {
      blocks.push("<hr>");
      index += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines = [];
      while (index < lines.length && /^>\s?/.test(String(lines[index] || "").trim())) {
        quoteLines.push(String(lines[index] || ""));
        index += 1;
      }
      blocks.push(renderMarkdownFallbackBlockquote(quoteLines));
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const result = renderMarkdownFallbackList(lines.slice(index), options, false);
      if (result.html) {
        blocks.push(result.html);
        index += result.consumed;
        continue;
      }
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const result = renderMarkdownFallbackList(lines.slice(index), options, true);
      if (result.html) {
        blocks.push(result.html);
        index += result.consumed;
        continue;
      }
    }

    const paragraphLines = [];
    while (index < lines.length) {
      const line = String(lines[index] || "");
      const nextTrimmed = line.trim();
      if (!nextTrimmed) {
        index += 1;
        break;
      }
      if (paragraphLines.length && isMarkdownFallbackBlockStart(nextTrimmed)) {
        break;
      }
      paragraphLines.push(line);
      index += 1;
    }

    if (paragraphLines.length) {
      blocks.push(`<p>${renderMarkdownFallbackInline(paragraphLines.join("\n"))}</p>`);
    }
  }

  return blocks.join("");
}

function normalizeVisualizationSpec(kind, spec) {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
    throw new Error("图形配置必须是 JSON 对象");
  }

  if (kind === "graph") {
    return normalizeGraphVisualizationSpec(spec);
  }

  if (kind === "geometry") {
    return normalizeGeometryVisualizationSpec(spec);
  }

  const normalizeLineStyle = (value) => {
    if (typeof value !== "string" || !value.trim()) {
      return "";
    }
    const normalized = value.trim().toLowerCase();
    if (normalized === "dashed" || normalized === "dash" || normalized === "line.dashed") {
      return "dashed";
    }
    if (normalized === "solid" || normalized === "line.solid") {
      return "solid";
    }
    return normalized;
  };

  const normalizePointRecord = (point) => {
    if (!point || typeof point !== "object") {
      return null;
    }

    const coordinate = Array.isArray(point.coordinate)
      ? point.coordinate
      : Array.isArray(point.coordinates)
        ? point.coordinates
        : null;
    const rawX = coordinate ? coordinate[0] : point.x;
    const rawY = coordinate ? coordinate[1] : point.y;
    const hasCoordinate =
      Array.isArray(coordinate) ||
      (rawX !== undefined && rawX !== null && rawY !== undefined && rawY !== null);
    if (!hasCoordinate) {
      return null;
    }

    return {
      x: Number.isFinite(Number(rawX)) ? Number(rawX) : rawX,
      y: Number.isFinite(Number(rawY)) ? Number(rawY) : rawY,
      coordinate,
      label: point.label || point.name || point.latex || "",
      color: point.color,
      draggable: Boolean(point.draggable),
      drag: point.drag && typeof point.drag === "object" ? point.drag : null,
      hidden: Boolean(point.hidden),
    };
  };

  if (kind === "graph") {
    const viewport = spec.viewport && typeof spec.viewport === "object" ? spec.viewport : {};
    const axesEnabled = spec.axes !== false;
    const axes = spec.axes && typeof spec.axes === "object" ? spec.axes : {};
    const xAxis = axes.x && typeof axes.x === "object" ? axes.x : {};
    const yAxis = axes.y && typeof axes.y === "object" ? axes.y : {};
    const xRange = Array.isArray(viewport.x) ? viewport.x : null;
    const yRange = Array.isArray(viewport.y) ? viewport.y : null;
    const topLevelFunctions = Array.isArray(spec.functions) ? spec.functions : [];
    const topLevelExpressions = Array.isArray(spec.expressions) ? spec.expressions : [];
    const topLevelPoints = Array.isArray(spec.points) ? spec.points : [];
    const topLevelSliders = Array.isArray(spec.sliders) ? spec.sliders : [];

    if (topLevelFunctions.length || topLevelExpressions.length || topLevelPoints.length || topLevelSliders.length || xRange || yRange) {
      const rawEntries = topLevelFunctions.length ? topLevelFunctions : topLevelExpressions;
      return {
        version: 1,
        title: spec.title || spec.name || "交互函数图",
        viewport: {
          xmin: xRange && Number.isFinite(Number(xRange[0])) ? Number(xRange[0]) : Number.isFinite(Number(viewport.xmin)) ? Number(viewport.xmin) : -10,
          xmax: xRange && Number.isFinite(Number(xRange[1])) ? Number(xRange[1]) : Number.isFinite(Number(viewport.xmax)) ? Number(viewport.xmax) : 10,
          ymin: yRange && Number.isFinite(Number(yRange[0])) ? Number(yRange[0]) : Number.isFinite(Number(viewport.ymin)) ? Number(viewport.ymin) : -10,
          ymax: yRange && Number.isFinite(Number(yRange[1])) ? Number(yRange[1]) : Number.isFinite(Number(viewport.ymax)) ? Number(viewport.ymax) : 10,
        },
        axes: {
          xLabel: typeof xAxis.label === "string" ? xAxis.label : typeof axes.xLabel === "string" ? axes.xLabel : "x",
          yLabel: typeof yAxis.label === "string" ? yAxis.label : typeof axes.yLabel === "string" ? axes.yLabel : "y",
          grid: Boolean(spec.grid || axes.grid || xAxis.grid || yAxis.grid),
          visible: axesEnabled,
        },
        sliders: topLevelSliders
          .map((slider) => {
            if (!slider || typeof slider !== "object") {
              return null;
            }
            const name = slider.name || slider.variable || slider.id || slider.label;
            if (typeof name !== "string" || !name.trim()) {
              return null;
            }
            return {
              name: name.trim(),
              min: Number.isFinite(Number(slider.min)) ? Number(slider.min) : -10,
              max: Number.isFinite(Number(slider.max)) ? Number(slider.max) : 10,
              step: Number.isFinite(Number(slider.step)) ? Number(slider.step) : 0.1,
              value: Number.isFinite(Number(slider.value)) ? Number(slider.value) : 0,
            };
          })
          .filter(Boolean),
        expressions: rawEntries
          .map((entry, index) => {
            if (!entry || typeof entry !== "object") {
              return null;
            }
            const expr = entry.expr || entry.expression || entry.formula || entry.value;
            const latex = typeof entry.latex === "string" ? entry.latex.trim() : "";
            const through = Array.isArray(entry.through) ? entry.through : null;
            if ((!expr || typeof expr !== "string" || !expr.trim()) && !latex && !through) {
              return null;
            }
            return {
              id: entry.id || `expr-${index + 1}`,
              type: typeof entry.type === "string" ? entry.type.trim().toLowerCase() : "",
              expr: typeof expr === "string" ? expr.trim() : "",
              latex,
              through,
              color: entry.color || entry.strokeColor || entry.stroke,
              label: entry.label || entry.name || (typeof expr === "string" ? expr.trim() : "") || latex,
              domain: Array.isArray(entry.domain) ? entry.domain : null,
              lineWidth: Number.isFinite(Number(entry.lineWidth))
                ? Number(entry.lineWidth)
                : Number.isFinite(Number(entry.strokeWidth))
                  ? Number(entry.strokeWidth)
                  : null,
              style: normalizeLineStyle(entry.style || entry.lineStyle || entry.line_style),
              hidden: Boolean(entry.hidden),
            };
          })
          .filter(Boolean),
        points: topLevelPoints.map(normalizePointRecord).filter(Boolean),
      };
    }
  }

  if (kind === "graph" && typeof spec.type === "string" && spec.data && typeof spec.data === "object") {
    const data = spec.data;
    const xAxis = data.xAxis || {};
    const yAxis = data.yAxis || {};
    const functions = Array.isArray(data.functions) ? data.functions : [];
    const points = Array.isArray(data.points) ? data.points : [];
    const sliders = Array.isArray(data.sliders) ? data.sliders : [];

    return {
      version: 1,
      title: data.title || spec.title || "交互函数图",
      viewport: {
        xmin: Number.isFinite(Number(xAxis.min)) ? Number(xAxis.min) : -10,
        xmax: Number.isFinite(Number(xAxis.max)) ? Number(xAxis.max) : 10,
        ymin: Number.isFinite(Number(yAxis.min)) ? Number(yAxis.min) : -10,
        ymax: Number.isFinite(Number(yAxis.max)) ? Number(yAxis.max) : 10,
      },
      axes: {
        xLabel: typeof xAxis.label === "string" ? xAxis.label : "x",
        yLabel: typeof yAxis.label === "string" ? yAxis.label : "y",
        grid: Boolean(data.grid),
        visible: data.axes !== false,
      },
      sliders: sliders
        .map((slider) => {
          if (!slider || typeof slider !== "object") {
            return null;
          }
          const name = slider.name || slider.id || slider.label;
          if (typeof name !== "string" || !name.trim()) {
            return null;
          }
          return {
            name: name.trim(),
            min: Number.isFinite(Number(slider.min)) ? Number(slider.min) : -10,
            max: Number.isFinite(Number(slider.max)) ? Number(slider.max) : 10,
            step: Number.isFinite(Number(slider.step)) ? Number(slider.step) : 0.1,
            value: Number.isFinite(Number(slider.value)) ? Number(slider.value) : 0,
          };
        })
        .filter(Boolean),
      expressions: functions
        .map((entry, index) => {
          if (!entry || typeof entry !== "object") {
            return null;
          }
          const expr = entry.expression || entry.expr;
          const latex = typeof entry.latex === "string" ? entry.latex.trim() : "";
          const through = Array.isArray(entry.through) ? entry.through : null;
          if ((!expr || typeof expr !== "string" || !expr.trim()) && !latex && !through) {
            return null;
          }
            return {
              id: entry.id || `expr-${index + 1}`,
              type: typeof entry.type === "string" ? entry.type.trim().toLowerCase() : "",
              expr: typeof expr === "string" ? expr.trim() : "",
              latex,
              through,
              color: entry.color,
              label: entry.label || entry.name || (typeof expr === "string" ? expr.trim() : "") || latex,
              domain: Array.isArray(entry.domain) ? entry.domain : null,
              lineWidth: Number.isFinite(Number(entry.lineWidth))
                ? Number(entry.lineWidth)
                : Number.isFinite(Number(entry.strokeWidth))
                  ? Number(entry.strokeWidth)
                  : null,
              style: normalizeLineStyle(entry.style || entry.lineStyle || entry.line_style),
              hidden: Boolean(entry.hidden),
            };
          })
          .filter(Boolean),
      points: points.map(normalizePointRecord).filter(Boolean),
    };
  }

  if (typeof spec.version !== "number") {
    return {
      version: 1,
      ...spec,
    };
  }

  return spec;
}

function normalizeGeometryViewport(spec) {
  const rawViewport = spec?.viewport;
  const viewport =
    rawViewport && typeof rawViewport === "object" && !Array.isArray(rawViewport)
      ? rawViewport
      : {};
  const viewportArray = Array.isArray(rawViewport) && rawViewport.length >= 4 ? rawViewport : null;

  if (viewportArray) {
    return {
      xmin: Number.isFinite(Number(viewportArray[0])) ? Number(viewportArray[0]) : -10,
      xmax: Number.isFinite(Number(viewportArray[1])) ? Number(viewportArray[1]) : 10,
      ymin: Number.isFinite(Number(viewportArray[2])) ? Number(viewportArray[2]) : -10,
      ymax: Number.isFinite(Number(viewportArray[3])) ? Number(viewportArray[3]) : 10,
    };
  }

  const x = Number.isFinite(Number(viewport.x)) ? Number(viewport.x) : null;
  const y = Number.isFinite(Number(viewport.y)) ? Number(viewport.y) : null;
  const width = Number.isFinite(Number(viewport.width)) ? Number(viewport.width) : null;
  const height = Number.isFinite(Number(viewport.height)) ? Number(viewport.height) : null;

  if (x !== null && y !== null && width !== null && height !== null) {
    return {
      xmin: x,
      xmax: x + width,
      ymin: y,
      ymax: y + height,
    };
  }

  return {
    xmin: Number.isFinite(Number(viewport.xmin))
      ? Number(viewport.xmin)
      : Number.isFinite(Number(viewport.xMin))
        ? Number(viewport.xMin)
        : -10,
    xmax: Number.isFinite(Number(viewport.xmax))
      ? Number(viewport.xmax)
      : Number.isFinite(Number(viewport.xMax))
        ? Number(viewport.xMax)
        : 10,
    ymin: Number.isFinite(Number(viewport.ymin))
      ? Number(viewport.ymin)
      : Number.isFinite(Number(viewport.yMin))
        ? Number(viewport.yMin)
        : -10,
    ymax: Number.isFinite(Number(viewport.ymax))
      ? Number(viewport.ymax)
      : Number.isFinite(Number(viewport.yMax))
        ? Number(viewport.yMax)
        : 10,
  };
}

function normalizeGeometryPointSize(value) {
  if (Number.isFinite(Number(value))) {
    return Number(value);
  }

  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (normalized === "large") return 5;
  if (normalized === "medium") return 4;
  if (normalized === "small") return 2;
  return 3;
}

function normalizeGeometryStyle(style = {}, fallback = {}) {
  const source = style && typeof style === "object" ? style : {};
  const base = fallback && typeof fallback === "object" ? fallback : {};
  const lineStyle =
    source.lineStyle || source.line_style || source.style || base.lineStyle || base.line_style || "";

  return {
    strokeColor: normalizeColor(
      source.strokeColor || source.color || source.borderColor || base.strokeColor || base.color,
      "#111827"
    ),
    fillColor: normalizeColor(
      source.fillColor || source.color || base.fillColor || base.color,
      "#ffffff"
    ),
    lineWidth: Number.isFinite(Number(source.lineWidth))
      ? Number(source.lineWidth)
      : Number.isFinite(Number(source.width))
        ? Number(source.width)
        : Number.isFinite(Number(source.borderWidth))
          ? Number(source.borderWidth)
          : Number.isFinite(Number(base.lineWidth))
            ? Number(base.lineWidth)
            : Number.isFinite(Number(base.width))
              ? Number(base.width)
              : null,
    lineStyle: normalizeGraphLineStyle(lineStyle),
    lineDash: Array.isArray(source.lineDash)
      ? source.lineDash.map(Number).filter((item) => Number.isFinite(item))
      : null,
    radius: normalizeGeometryPointSize(source.radius ?? source.size ?? base.radius ?? base.size),
  };
}

function normalizeGeometryCoordinatePair(rawValue) {
  if (Array.isArray(rawValue) && rawValue.length >= 2) {
    return [rawValue[0], rawValue[1]];
  }

  if (rawValue && typeof rawValue === "object" && !Array.isArray(rawValue)) {
    if (rawValue.x !== undefined && rawValue.y !== undefined) {
      return [rawValue.x, rawValue.y];
    }
    if (Array.isArray(rawValue.position) && rawValue.position.length >= 2) {
      return [rawValue.position[0], rawValue.position[1]];
    }
    if (Array.isArray(rawValue.coordinates) && rawValue.coordinates.length >= 2) {
      return [rawValue.coordinates[0], rawValue.coordinates[1]];
    }
    if (Array.isArray(rawValue.coords) && rawValue.coords.length >= 2) {
      return [rawValue.coords[0], rawValue.coords[1]];
    }
  }

  if (typeof rawValue === "string") {
    const tuple = splitGraphTuple(rawValue);
    if (tuple) {
      return tuple;
    }
  }

  return null;
}

function normalizeGeometryObject(objectSpec, index) {
  if (!objectSpec || typeof objectSpec !== "object") {
    return null;
  }

  const type = typeof objectSpec.type === "string" ? objectSpec.type.trim().toLowerCase() : "";
  if (!type) {
    return null;
  }

  const properties =
    objectSpec.properties && typeof objectSpec.properties === "object" ? objectSpec.properties : {};
  const style = normalizeGeometryStyle(objectSpec.style || properties, objectSpec);
  const id = objectSpec.id || `${type}-${index + 1}`;
  const label = objectSpec.label || properties.label || objectSpec.name || "";
  const hidden = Boolean(objectSpec.hidden || properties.hidden);

  if (type === "slider") {
    return {
      type: "slider",
      name: String(objectSpec.name || objectSpec.variable || objectSpec.id || label || `slider-${index + 1}`).trim(),
      label: label || String(objectSpec.name || objectSpec.variable || objectSpec.id || `slider-${index + 1}`),
      min: Number.isFinite(Number(objectSpec.min)) ? Number(objectSpec.min) : -10,
      max: Number.isFinite(Number(objectSpec.max)) ? Number(objectSpec.max) : 10,
      step: Number.isFinite(Number(objectSpec.step)) ? Number(objectSpec.step) : 0.1,
      value: Number.isFinite(Number(objectSpec.value))
        ? Number(objectSpec.value)
        : Number.isFinite(Number(objectSpec.default))
          ? Number(objectSpec.default)
          : Number.isFinite(Number(objectSpec.initial))
            ? Number(objectSpec.initial)
            : 0,
    };
  }

  if (type === "point") {
    const coordinate = normalizeGeometryCoordinatePair(
      objectSpec.coordinate ??
        objectSpec.coordinates ??
        objectSpec.coords ??
        objectSpec.position ??
        (objectSpec.x !== undefined || objectSpec.y !== undefined ? { x: objectSpec.x, y: objectSpec.y } : null)
    );
    return {
      id,
      type,
      coordinate,
      x: coordinate ? coordinate[0] : objectSpec.x,
      y: coordinate ? coordinate[1] : objectSpec.y,
      label,
      hidden,
      draggable: Boolean(objectSpec.draggable ?? properties.draggable),
      fixed: Boolean(objectSpec.fixed ?? properties.fixed),
      lockX: Boolean(objectSpec.lockX ?? properties.lockX),
      lockY: Boolean(objectSpec.lockY ?? properties.lockY),
      style,
    };
  }

  if (type === "line" || type === "segment" || type === "ray") {
    return {
      id,
      type,
      through:
        objectSpec.through ??
        objectSpec.points ??
        objectSpec.depends ??
        null,
      direction: Array.isArray(objectSpec.direction) ? objectSpec.direction : null,
      equation: typeof objectSpec.equation === "string" ? objectSpec.equation.trim() : "",
      label,
      hidden,
      style,
    };
  }

  if (type === "parallel") {
    return {
      id,
      type,
      line: objectSpec.line || objectSpec.targetLine || "",
      point: objectSpec.point || objectSpec.through || "",
      label,
      hidden,
      style,
    };
  }

  if (type === "circle") {
    return {
      id,
      type,
      center: objectSpec.center,
      through: objectSpec.through,
      radius: objectSpec.radius,
      label,
      hidden,
      style,
    };
  }

  if (type === "polygon") {
    return {
      id,
      type,
      points: objectSpec.points || objectSpec.vertices || [],
      label,
      hidden,
      fillOpacity: Number.isFinite(Number(objectSpec.fillOpacity))
        ? Number(objectSpec.fillOpacity)
        : Number.isFinite(Number(properties.fillOpacity))
          ? Number(properties.fillOpacity)
          : 0.18,
      style,
    };
  }

  if (type === "text") {
    return {
      id,
      type,
      at: normalizeGeometryCoordinatePair(objectSpec.at ?? objectSpec.position) || [0, 0],
      value: objectSpec.value || label || "",
      hidden,
      style,
    };
  }

  if (type === "conic" || type === "parabola" || type === "function") {
    return {
      id,
      type,
      coefficients: Array.isArray(objectSpec.coefficients) ? objectSpec.coefficients : null,
      points: Array.isArray(objectSpec.points) ? objectSpec.points : null,
      equation: typeof objectSpec.equation === "string" ? objectSpec.equation.trim() : "",
      expression:
        typeof objectSpec.expression === "string"
          ? objectSpec.expression.trim()
          : typeof objectSpec.expr === "string"
            ? objectSpec.expr.trim()
            : "",
      focus: objectSpec.focus,
      directrix: objectSpec.directrix,
      label,
      hidden,
      style,
    };
  }

  if (type === "measurement" || type === "constraint") {
    return {
      id,
      type,
      hidden: true,
      metaOnly: true,
    };
  }

  return {
    id,
    type,
    label,
    hidden,
    style,
  };
}

function normalizeGeometryVisualizationSpec(spec) {
  const rawObjects = Array.isArray(spec.objects) ? spec.objects : [];
  const sliders = [];
  const objects = [];

  rawObjects.forEach((objectSpec, index) => {
    const normalized = normalizeGeometryObject(objectSpec, index);
    if (!normalized) {
      return;
    }
    if (normalized.type === "slider") {
      sliders.push(normalized);
      return;
    }
    objects.push(normalized);
  });

  const axesRaw = spec.axes;
  const axesEnabled = axesRaw !== false;
  const axes = axesRaw && typeof axesRaw === "object" && !Array.isArray(axesRaw) ? axesRaw : {};

  return {
    version: 1,
    title: spec.title || spec.name || "动态几何图",
    viewport: normalizeGeometryViewport(spec),
    axes: {
      visible: axesEnabled,
      grid: Boolean(spec.grid || axes.grid),
      xLabel: typeof axes.xLabel === "string" ? axes.xLabel : "x",
      yLabel: typeof axes.yLabel === "string" ? axes.yLabel : "y",
    },
    sliders,
    objects,
  };
}

function normalizeGraphLineStyle(value) {
  if (typeof value !== "string" || !value.trim()) {
    return "solid";
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "dashed" || normalized === "dash" || normalized === "line.dashed") {
    return "dashed";
  }
  return "solid";
}

function normalizeGraphViewport(spec) {
  const rawViewport = spec?.viewport;
  const viewport = rawViewport && typeof rawViewport === "object" && !Array.isArray(rawViewport)
    ? rawViewport
    : {};
  const viewportArray = Array.isArray(rawViewport) && rawViewport.length >= 4 ? rawViewport : null;
  const xRange = Array.isArray(viewport.x) ? viewport.x : null;
  const yRange = Array.isArray(viewport.y) ? viewport.y : null;

  return {
    xmin:
      viewportArray && Number.isFinite(Number(viewportArray[0]))
        ? Number(viewportArray[0])
        : xRange && Number.isFinite(Number(xRange[0]))
        ? Number(xRange[0])
        : Number.isFinite(Number(viewport.xmin))
          ? Number(viewport.xmin)
          : -10,
    xmax:
      viewportArray && Number.isFinite(Number(viewportArray[1]))
        ? Number(viewportArray[1])
        : xRange && Number.isFinite(Number(xRange[1]))
        ? Number(xRange[1])
        : Number.isFinite(Number(viewport.xmax))
          ? Number(viewport.xmax)
          : 10,
    ymin:
      viewportArray && Number.isFinite(Number(viewportArray[2]))
        ? Number(viewportArray[2])
        : yRange && Number.isFinite(Number(yRange[0]))
        ? Number(yRange[0])
        : Number.isFinite(Number(viewport.ymin))
          ? Number(viewport.ymin)
          : -10,
    ymax:
      viewportArray && Number.isFinite(Number(viewportArray[3]))
        ? Number(viewportArray[3])
        : yRange && Number.isFinite(Number(yRange[1]))
        ? Number(yRange[1])
        : Number.isFinite(Number(viewport.ymax))
          ? Number(viewport.ymax)
          : 10,
  };
}

function normalizeGraphAxes(spec) {
  const rawAxes = spec.axes;
  const axesEnabled = rawAxes !== false;
  const axes = rawAxes && typeof rawAxes === "object" && !Array.isArray(rawAxes) ? rawAxes : {};
  const axisList = Array.isArray(rawAxes) ? rawAxes : [];
  const xAxisFromList = axisList.find((axis) => axis && typeof axis === "object" && (axis.type === "x" || axis.scale === "x")) || {};
  const yAxisFromList = axisList.find((axis) => axis && typeof axis === "object" && (axis.type === "y" || axis.scale === "y")) || {};
  const xAxis = axes.x && typeof axes.x === "object"
    ? axes.x
    : axes.x === true
      ? { label: "x" }
      : xAxisFromList;
  const yAxis = axes.y && typeof axes.y === "object"
    ? axes.y
    : axes.y === true
      ? { label: "y" }
      : yAxisFromList;

  return {
    visible: axesEnabled,
    xLabel: typeof xAxis.label === "string" ? xAxis.label : typeof axes.xLabel === "string" ? axes.xLabel : "x",
    yLabel: typeof yAxis.label === "string" ? yAxis.label : typeof axes.yLabel === "string" ? axes.yLabel : "y",
    grid: Boolean(spec.grid || axes.grid || xAxis.grid || yAxis.grid),
  };
}

function normalizeGraphSliders(spec) {
  return (Array.isArray(spec.sliders) ? spec.sliders : [])
    .map((slider) => {
      if (!slider || typeof slider !== "object") {
        return null;
      }

      const name = slider.name || slider.variable || slider.id || slider.label;
      if (typeof name !== "string" || !name.trim()) {
        return null;
      }

      return {
        name: name.trim(),
        label: slider.label || name.trim(),
        min: Number.isFinite(Number(slider.min)) ? Number(slider.min) : -10,
        max: Number.isFinite(Number(slider.max)) ? Number(slider.max) : 10,
        step: Number.isFinite(Number(slider.step)) ? Number(slider.step) : 0.1,
        value: Number.isFinite(Number(slider.value))
          ? Number(slider.value)
          : Number.isFinite(Number(slider.default))
            ? Number(slider.default)
            : Number.isFinite(Number(slider.defaultValue))
              ? Number(slider.defaultValue)
              : Number.isFinite(Number(slider.initial))
                ? Number(slider.initial)
                : 0,
      };
    })
    .filter(Boolean);
}

function createGraphSafeName(rawName) {
  const normalized = String(rawName || "")
    .trim()
    .replace(/'+/g, (match) => `_prime${match.length > 1 ? match.length : ""}`)
    .replace(/[^\w]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return normalized ? `graph_${normalized}` : `graph_symbol_${hashString(String(rawName || ""))}`;
}

function parseGraphDefinition(rawText) {
  const source = String(rawText || "").trim();
  if (!source) {
    return null;
  }

  const cleaned = source.replace(/\\left/g, "").replace(/\\right/g, "");
  const match = cleaned.match(/^([A-Za-z][A-Za-z0-9']*)\s*\(\s*([A-Za-z][A-Za-z0-9_]*)\s*\)\s*=\s*([\s\S]+)$/);
  if (!match) {
    return null;
  }

  return {
    rawName: match[1],
    argName: match[2],
    rhs: match[3].trim(),
  };
}

function normalizeGraphDefinitionRecord(definition, fallbackId) {
  if (!definition || typeof definition !== "object") {
    return null;
  }

  const rawEntryName = typeof definition.name === "string" && definition.name.trim()
    ? definition.name.trim()
    : typeof definition.id === "string" && definition.id.trim()
      ? definition.id.trim()
      : "";
  const rawEntryExpr = [definition.expr, definition.expression, definition.value, definition.formula]
    .find((value) => typeof value === "string" && value.trim()) || "";
  const parsedDefinition = parseGraphDefinition(rawEntryExpr);

  const rawName = parsedDefinition?.rawName || rawEntryName;
  if (!rawName) {
    return null;
  }

  return {
    id: definition.id || fallbackId,
    name: rawName,
    argName: definition.argName || definition.arg || parsedDefinition?.argName || "x",
    expr: parsedDefinition?.rhs || rawEntryExpr,
    label: definition.label || rawName,
    hidden: Boolean(definition.hidden),
  };
}

function escapeGraphPattern(source) {
  return String(source || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function replaceGraphDefinitionReferences(source, definitionMap) {
  let next = String(source || "");
  const names = Array.from(definitionMap.keys()).sort((left, right) => right.length - left.length);

  names.forEach((rawName) => {
    const safeName = definitionMap.get(rawName)?.safeName;
    if (!safeName) {
      return;
    }
    next = next.replace(new RegExp(`${escapeGraphPattern(rawName)}\\s*\\(`, "g"), `${safeName}(`);
  });

  return next;
}

function splitGraphTuple(source) {
  const cleaned = String(source || "").trim().replace(/^\\left/g, "").replace(/\\right/g, "");
  if (!cleaned.startsWith("(") || !cleaned.endsWith(")")) {
    return null;
  }

  const body = cleaned.slice(1, -1);
  let depth = 0;
  for (let index = 0; index < body.length; index += 1) {
    const character = body[index];
    if (character === "(" || character === "[" || character === "{") {
      depth += 1;
      continue;
    }
    if (character === ")" || character === "]" || character === "}") {
      depth -= 1;
      continue;
    }
    if (character === "," && depth === 0) {
      return [body.slice(0, index).trim(), body.slice(index + 1).trim()];
    }
  }

  return null;
}

function getGraphEntryText(entry) {
  if (!entry || typeof entry !== "object") {
    return "";
  }

  return [entry.latex, entry.expr, entry.expression, entry.formula, entry.value]
    .find((value) => typeof value === "string" && value.trim()) || "";
}

function normalizeGraphMathExpression(source, definitionMap) {
  const next = replaceGraphDefinitionReferences(String(source || ""), definitionMap);
  const functionNames = Array.from(definitionMap.values()).map((definition) => definition.safeName);
  return convertLatexToMath(next, { functionNames });
}

function normalizeGraphEndpoint(endpoint, definitionMap) {
  if (typeof endpoint === "string") {
    const tuple = splitGraphTuple(endpoint);
    if (tuple) {
      return {
        coordinate: [
          normalizeGraphMathExpression(tuple[0], definitionMap),
          normalizeGraphMathExpression(tuple[1], definitionMap),
        ],
      };
    }

    if (/^[A-Za-z][A-Za-z0-9_]*$/.test(endpoint.trim())) {
      return { ref: endpoint.trim() };
    }
  }

  if (Array.isArray(endpoint) && endpoint.length >= 2) {
    return {
      coordinate: [
        normalizeGraphMathExpression(endpoint[0], definitionMap),
        normalizeGraphMathExpression(endpoint[1], definitionMap),
      ],
    };
  }

  if (endpoint && typeof endpoint === "object") {
    if (typeof endpoint.id === "string" && endpoint.id.trim()) {
      return { ref: endpoint.id.trim() };
    }
    if (Array.isArray(endpoint.coordinate) || Array.isArray(endpoint.coordinates)) {
      const pair = endpoint.coordinate || endpoint.coordinates;
      return {
        coordinate: [
          normalizeGraphMathExpression(pair[0], definitionMap),
          normalizeGraphMathExpression(pair[1], definitionMap),
        ],
      };
    }
  }

  return null;
}

function normalizeGraphPointRecord(point, definitionMap, fallbackId) {
  if (!point || typeof point !== "object") {
    return null;
  }

  const coordinate = Array.isArray(point.coordinate)
    ? point.coordinate
    : Array.isArray(point.coordinates)
      ? point.coordinates
      : Array.isArray(point.coords)
        ? point.coords
      : Array.isArray(point.point)
        ? point.point
        : null;

  let tuple = null;
  if (!coordinate) {
    const rawText = getGraphEntryText(point);
    if (rawText) {
      tuple = splitGraphTuple(rawText);
    }
  }

  const rawX = coordinate ? coordinate[0] : tuple ? tuple[0] : point.x;
  const rawY = coordinate ? coordinate[1] : tuple ? tuple[1] : point.y;
  const hasCoordinate =
    (rawX !== undefined && rawX !== null) &&
    (rawY !== undefined && rawY !== null);

  if (!hasCoordinate) {
    return null;
  }

  return {
    kind: "point",
    id: point.id || point.label || fallbackId,
    label: point.label || point.name || point.id || fallbackId,
    color: point.color,
    hidden: Boolean(point.hidden),
    draggable: Boolean(point.draggable),
    drag: point.drag && typeof point.drag === "object" ? point.drag : null,
    coordinate: [
      normalizeGraphMathExpression(rawX, definitionMap),
      normalizeGraphMathExpression(rawY, definitionMap),
    ],
  };
}

function normalizeGraphDrawableFromEntry(entry, definitionMap, fallbackId) {
  if (!entry || typeof entry !== "object") {
    return [];
  }

  const type = typeof entry.type === "string" ? entry.type.trim().toLowerCase() : "";
  if (type === "point") {
    const pointDrawable = normalizeGraphPointRecord(entry, definitionMap, fallbackId);
    return pointDrawable ? [pointDrawable] : [];
  }

  if (Array.isArray(entry.through) && entry.through.length >= 2) {
    const endpoints = entry.through
      .map((endpoint) => normalizeGraphEndpoint(endpoint, definitionMap))
      .filter(Boolean);

    if (endpoints.length >= 2) {
      return [
        {
          kind: "line-through",
          id: entry.id || fallbackId,
          label: entry.label || entry.name || entry.id || "",
          color: entry.color || entry.strokeColor || entry.stroke,
          hidden: Boolean(entry.hidden),
          style: normalizeGraphLineStyle(entry.style || entry.lineStyle || entry.line_style),
          lineWidth: Number.isFinite(Number(entry.lineWidth))
            ? Number(entry.lineWidth)
            : Number.isFinite(Number(entry.width))
              ? Number(entry.width)
            : Number.isFinite(Number(entry.strokeWidth))
              ? Number(entry.strokeWidth)
              : null,
          endpoints,
        },
      ];
    }
  }

  const rawText = getGraphEntryText(entry);
  const definition = parseGraphDefinition(rawText);
  if (definition) {
    const mapped = definitionMap.get(definition.rawName);
    if (!mapped) {
      return [];
    }

    return [
      {
        kind: "function",
        id: entry.id || fallbackId,
        label: entry.label || definition.rawName,
        color: entry.color || entry.strokeColor || entry.stroke,
        hidden: Boolean(entry.hidden),
        style: normalizeGraphLineStyle(entry.style || entry.lineStyle || entry.line_style),
        lineWidth: Number.isFinite(Number(entry.lineWidth))
          ? Number(entry.lineWidth)
          : Number.isFinite(Number(entry.width))
            ? Number(entry.width)
          : Number.isFinite(Number(entry.strokeWidth))
            ? Number(entry.strokeWidth)
            : null,
        domain: Array.isArray(entry.domain) ? entry.domain : null,
        expr: `${mapped.safeName}(x)`,
      },
    ];
  }

  const normalizedText = normalizeGraphMathExpression(rawText, definitionMap);
  if (!normalizedText) {
    return [];
  }

  const explicitY = normalizedText.match(/^y\s*=\s*(.+)$/i);
  if (explicitY) {
    return [
      {
        kind: "function",
        id: entry.id || fallbackId,
        label: entry.label || entry.name || entry.id || "",
        color: entry.color || entry.strokeColor || entry.stroke,
        hidden: Boolean(entry.hidden),
        style: normalizeGraphLineStyle(entry.style || entry.lineStyle || entry.line_style),
        lineWidth: Number.isFinite(Number(entry.lineWidth))
          ? Number(entry.lineWidth)
          : Number.isFinite(Number(entry.width))
            ? Number(entry.width)
          : Number.isFinite(Number(entry.strokeWidth))
            ? Number(entry.strokeWidth)
            : null,
        domain: Array.isArray(entry.domain) ? entry.domain : null,
        expr: explicitY[1].trim(),
      },
    ];
  }

  const explicitX = normalizedText.match(/^x\s*=\s*(.+)$/i);
  if (explicitX) {
    return [
      {
        kind: "vertical-line",
        id: entry.id || fallbackId,
        label: entry.label || entry.name || entry.id || "",
        color: entry.color || entry.strokeColor || entry.stroke,
        hidden: Boolean(entry.hidden),
        style: normalizeGraphLineStyle(entry.style || entry.lineStyle || entry.line_style),
        lineWidth: Number.isFinite(Number(entry.lineWidth))
          ? Number(entry.lineWidth)
          : Number.isFinite(Number(entry.width))
            ? Number(entry.width)
          : Number.isFinite(Number(entry.strokeWidth))
            ? Number(entry.strokeWidth)
            : null,
        expr: explicitX[1].trim(),
      },
    ];
  }

  if (type === "function") {
    return [
      {
        kind: "function",
        id: entry.id || fallbackId,
        label: entry.label || entry.name || entry.id || "",
        color: entry.color || entry.strokeColor || entry.stroke,
        hidden: Boolean(entry.hidden),
        style: normalizeGraphLineStyle(entry.style || entry.lineStyle || entry.line_style),
        lineWidth: Number.isFinite(Number(entry.lineWidth))
          ? Number(entry.lineWidth)
          : Number.isFinite(Number(entry.strokeWidth))
            ? Number(entry.strokeWidth)
            : null,
        domain: Array.isArray(entry.domain) ? entry.domain : null,
        expr: normalizedText,
      },
    ];
  }

  const equationIndex = normalizedText.indexOf("=");
  if (equationIndex > 0) {
    return [
      {
        kind: "implicit",
        id: entry.id || fallbackId,
        label: entry.label || entry.name || entry.id || "",
        color: entry.color || entry.strokeColor || entry.stroke,
        hidden: Boolean(entry.hidden),
        style: normalizeGraphLineStyle(entry.style || entry.lineStyle || entry.line_style),
        lineWidth: Number.isFinite(Number(entry.lineWidth))
          ? Number(entry.lineWidth)
          : Number.isFinite(Number(entry.strokeWidth))
            ? Number(entry.strokeWidth)
            : null,
        expr: `(${normalizedText.slice(0, equationIndex).trim()})-(${normalizedText.slice(equationIndex + 1).trim()})`,
      },
    ];
  }

  return [
    {
      kind: "function",
      id: entry.id || fallbackId,
      label: entry.label || entry.name || entry.id || "",
      color: entry.color || entry.strokeColor || entry.stroke,
      hidden: Boolean(entry.hidden),
      style: normalizeGraphLineStyle(entry.style || entry.lineStyle || entry.line_style),
      lineWidth: Number.isFinite(Number(entry.lineWidth))
        ? Number(entry.lineWidth)
        : Number.isFinite(Number(entry.strokeWidth))
          ? Number(entry.strokeWidth)
          : null,
      domain: Array.isArray(entry.domain) ? entry.domain : null,
      expr: normalizedText,
    },
  ];
}

function normalizeCanonicalGraphDrawable(drawable, definitionMap, fallbackId) {
  if (!drawable || typeof drawable !== "object") {
    return [];
  }

  const kind = typeof drawable.kind === "string"
    ? drawable.kind.trim().toLowerCase()
    : typeof drawable.type === "string"
      ? drawable.type.trim().toLowerCase()
      : "";

  if (kind === "point") {
    const normalizedPoint = normalizeGraphPointRecord(
      {
        ...drawable,
        coordinate: drawable.coordinate || drawable.coordinates || drawable.coords || drawable.point,
      },
      definitionMap,
      fallbackId
    );
    return normalizedPoint ? [normalizedPoint] : [];
  }

  const throughEndpoints = Array.isArray(drawable.through)
    ? drawable.through
    : Array.isArray(drawable.points)
      ? drawable.points
      : null;

  if ((kind === "line-through" || kind === "line" || kind === "segment") && Array.isArray(throughEndpoints)) {
    const endpoints = throughEndpoints
      .map((endpoint) => normalizeGraphEndpoint(endpoint, definitionMap))
      .filter(Boolean);

    if (endpoints.length >= 2) {
      return [
        {
          kind: "line-through",
          id: drawable.id || fallbackId,
          label: drawable.label || drawable.name || drawable.id || "",
          color: drawable.color,
          hidden: Boolean(drawable.hidden),
          style: normalizeGraphLineStyle(drawable.style || drawable.lineStyle),
          lineWidth: Number.isFinite(Number(drawable.lineWidth))
            ? Number(drawable.lineWidth)
            : Number.isFinite(Number(drawable.width))
              ? Number(drawable.width)
              : null,
          endpoints,
        },
      ];
    }
  }

  if (kind === "vertical-line") {
    const expr = normalizeGraphMathExpression(drawable.expr || drawable.value || drawable.x, definitionMap);
    if (!expr) {
      return [];
    }
    return [
      {
        kind: "vertical-line",
        id: drawable.id || fallbackId,
        label: drawable.label || drawable.name || drawable.id || "",
        color: drawable.color,
        hidden: Boolean(drawable.hidden),
        style: normalizeGraphLineStyle(drawable.style || drawable.lineStyle),
        lineWidth: Number.isFinite(Number(drawable.lineWidth))
          ? Number(drawable.lineWidth)
          : Number.isFinite(Number(drawable.width))
            ? Number(drawable.width)
            : null,
        expr,
      },
    ];
  }

  if (kind === "function" || kind === "curve") {
    const rawExpr = drawable.expr || drawable.expression || drawable.value || drawable.fn || drawable.formula || drawable.function;
    let expr = "";
    if (typeof rawExpr === "string" && definitionMap.has(rawExpr.trim())) {
      const mapped = definitionMap.get(rawExpr.trim());
      expr = `${mapped.safeName}(x)`;
    } else {
      expr = normalizeGraphMathExpression(rawExpr, definitionMap);
    }
    if (!expr) {
      return [];
    }
    return [
      {
        kind: "function",
        id: drawable.id || fallbackId,
        label: drawable.label || drawable.name || drawable.id || "",
        color: drawable.color,
        hidden: Boolean(drawable.hidden),
        style: normalizeGraphLineStyle(drawable.style || drawable.lineStyle),
        lineWidth: Number.isFinite(Number(drawable.lineWidth))
          ? Number(drawable.lineWidth)
          : Number.isFinite(Number(drawable.width))
            ? Number(drawable.width)
            : null,
        domain: Array.isArray(drawable.domain) ? drawable.domain : null,
        expr,
      },
    ];
  }

  if (kind === "implicit") {
    const expr = normalizeGraphMathExpression(drawable.expr || drawable.equation || drawable.value, definitionMap);
    if (!expr) {
      return [];
    }
    return [
      {
        kind: "implicit",
        id: drawable.id || fallbackId,
        label: drawable.label || drawable.name || drawable.id || "",
        color: drawable.color,
        hidden: Boolean(drawable.hidden),
        style: normalizeGraphLineStyle(drawable.style || drawable.lineStyle),
        lineWidth: Number.isFinite(Number(drawable.lineWidth))
          ? Number(drawable.lineWidth)
          : Number.isFinite(Number(drawable.width))
            ? Number(drawable.width)
            : null,
        expr,
      },
    ];
  }

  return [];
}

function normalizeGraphVisualizationSpec(spec) {
  const viewport = normalizeGraphViewport(spec);
  const axes = normalizeGraphAxes(spec);
  const sliders = normalizeGraphSliders(spec);
  const definitions = [];
  const drawables = [];
  const definitionMap = new Map();
  const definitionSources = [];
  const rawDefinitions = Array.isArray(spec.definitions)
    ? spec.definitions
    : spec.definitions && typeof spec.definitions === "object"
      ? Object.entries(spec.definitions).map(([name, value], index) => ({
          id: `def-${index + 1}`,
          name,
          expr: value,
          label: name,
        }))
      : [];
  const rawDrawables = Array.isArray(spec.drawables) ? spec.drawables : [];

  const rawFunctions = Array.isArray(spec.functions) ? spec.functions : [];
  const rawExpressions = Array.isArray(spec.expressions) ? spec.expressions : [];
  const rawPoints = Array.isArray(spec.points) ? spec.points : [];
  const entries = [...rawFunctions, ...rawExpressions];

  rawDefinitions.forEach((definition, index) => {
    const normalizedDefinition = normalizeGraphDefinitionRecord(definition, `def-${index + 1}`);
    if (!normalizedDefinition || definitionMap.has(normalizedDefinition.name)) {
      return;
    }
    const safeName = createGraphSafeName(normalizedDefinition.name);
    definitionMap.set(normalizedDefinition.name, {
      rawName: normalizedDefinition.name,
      safeName,
      argName: normalizedDefinition.argName,
    });
    definitionSources.push(normalizedDefinition);
  });

  entries.forEach((entry, index) => {
    const rawText = getGraphEntryText(entry);
    const definition = parseGraphDefinition(rawText);
    if (!definition || definitionMap.has(definition.rawName)) {
      return;
    }

    const safeName = createGraphSafeName(definition.rawName);
    const mapped = {
      rawName: definition.rawName,
      safeName,
      argName: definition.argName,
    };
    definitionMap.set(definition.rawName, mapped);
    definitionSources.push({
      id: entry.id || `def-${index + 1}`,
      name: definition.rawName,
      argName: definition.argName,
      label: entry.label || definition.rawName,
      hidden: Boolean(entry.hidden),
      expr: definition.rhs,
    });
  });

  definitionSources.forEach((definition) => {
    const mapped = definitionMap.get(definition.name);
    if (!mapped) {
      return;
    }
    definitions.push({
      id: definition.id,
      name: definition.name,
      safeName: mapped.safeName,
      argName: definition.argName,
      expr: normalizeGraphMathExpression(definition.expr, definitionMap),
      label: definition.label,
      hidden: definition.hidden,
    });
  });

  entries.forEach((entry, index) => {
    normalizeGraphDrawableFromEntry(entry, definitionMap, `drawable-${index + 1}`).forEach((drawable) => {
      drawables.push(drawable);
    });
  });

  rawPoints.forEach((point, index) => {
    const drawable = normalizeGraphPointRecord(point, definitionMap, `point-${index + 1}`);
    if (drawable) {
      drawables.push(drawable);
    }
  });

  rawDrawables.forEach((drawable, index) => {
    normalizeCanonicalGraphDrawable(drawable, definitionMap, `canonical-${index + 1}`).forEach((item) => {
      drawables.push(item);
    });
  });

  return {
    version: 1,
    title: spec.title || spec.name || "交互函数图",
    viewport,
    axes,
    sliders,
    definitions,
    drawables,
  };
}

function parseVisualizationSpec(kind, rawCode) {
  try {
    const parsed = JSON.parse(String(rawCode || "").trim());
    return {
      ok: true,
      spec: normalizeVisualizationSpec(kind, parsed),
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "图形配置解析失败",
    };
  }
}

function createEvaluationScope(sliderValues, extra = {}) {
  return {
    ...sliderValues,
    ...extra,
  };
}

function buildCompiledMathExpression(expression) {
  if (typeof expression !== "string" || !expression.trim()) {
    return null;
  }

  try {
    return window.math.compile(expression);
  } catch (error) {
    return null;
  }
}

function evaluateCompiledValue(compiled, scope) {
  if (!compiled) {
    return NaN;
  }

  try {
    const value = compiled.evaluate(scope);
    const numeric = typeof value === "number" ? value : Number(value);
    return Number.isFinite(numeric) ? numeric : NaN;
  } catch (error) {
    return NaN;
  }
}

function evaluateMathValue(expression, scope) {
  if (typeof expression === "number") {
    return Number.isFinite(expression) ? expression : NaN;
  }

  if (typeof expression !== "string") {
    return NaN;
  }

  const compiled = buildCompiledMathExpression(expression);
  const directValue = evaluateCompiledValue(compiled, scope);
  if (Number.isFinite(directValue)) {
    return directValue;
  }

  const latexLike = convertLatexToMath(expression);
  if (!latexLike || latexLike === expression) {
    return NaN;
  }

  return evaluateCompiledValue(buildCompiledMathExpression(latexLike), scope);
}

function readLatexGroup(source, startIndex) {
  if (source[startIndex] !== "{") {
    return null;
  }

  let depth = 0;
  let value = "";
  for (let index = startIndex; index < source.length; index += 1) {
    const character = source[index];
    if (character === "{") {
      depth += 1;
      if (depth > 1) {
        value += character;
      }
      continue;
    }
    if (character === "}") {
      depth -= 1;
      if (depth === 0) {
        return { value, nextIndex: index + 1 };
      }
      value += character;
      continue;
    }
    value += character;
  }

  return null;
}

function replaceLatexFractions(source) {
  let result = String(source || "");
  let guard = 0;

  while (result.includes("\\frac") && guard < 40) {
    guard += 1;
    const start = result.indexOf("\\frac");
    const numerator = readLatexGroup(result, start + 5);
    if (!numerator) {
      break;
    }
    const denominator = readLatexGroup(result, numerator.nextIndex);
    if (!denominator) {
      break;
    }

    const replacement = `((${replaceLatexFractions(numerator.value)})/(${replaceLatexFractions(
      denominator.value
    )}))`;
    result = result.slice(0, start) + replacement + result.slice(denominator.nextIndex);
  }

  return result;
}

function insertImplicitMultiplication(source) {
  return String(source || "")
    .replace(/(\))(?=\()/g, "$1*")
    .replace(/(\])(?=\()/g, "$1*")
    .replace(/(\d|\))(?=[A-Za-z_])/g, "$1*")
    .replace(/(\d)(?=\()/g, "$1*")
    .replace(/(\))(?=\d)/g, "$1*")
    .replace(/(\))(?=[A-Za-z_])/g, "$1*");
}

function convertLatexToMath(source, options = {}) {
  let next = String(source || "").trim();
  if (!next) {
    return "";
  }

  const knownFunctions = new Set([
    "sqrt",
    "sin",
    "cos",
    "tan",
    "asin",
    "acos",
    "atan",
    "abs",
    "log",
    "ln",
    "exp",
    ...(Array.isArray(options.functionNames) ? options.functionNames : []),
  ]);

  next = next
    .replace(/\\\\/g, "\\")
    .replace(/\\left/g, "")
    .replace(/\\right/g, "")
    .replace(/\\ln\b/g, "log")
    .replace(/\\cdot|\\times/g, "*")
    .replace(/\\,/g, "")
    .replace(/\\!/g, "")
    .replace(/\\pi/g, "pi")
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, "sqrt($1)");

  next = replaceLatexFractions(next);
  next = next.replace(/\^\{([^{}]+)\}/g, "^($1)");
  next = next.replace(/([A-Za-z0-9)\]])\^\s*([A-Za-z0-9]+)/g, "$1^($2)");
  next = next.replace(/\\/g, "");
  next = next.replace(/[{}]/g, "");
  next = next.replace(/\s+/g, "");
  next = next.replace(/\bln\(/g, "log(");
  next = next.replace(/([A-Za-z_][A-Za-z0-9_]*)\(/g, (match, token) =>
    knownFunctions.has(token) ? `${token}(` : `${token}*(`
  );
  next = insertImplicitMultiplication(next);
  return next.trim();
}

function classifyLatexGraphExpression(latex) {
  const plain = convertLatexToMath(latex);
  if (!plain) {
    return null;
  }

  const explicitY = plain.match(/^y\s*=\s*(.+)$/i);
  if (explicitY) {
    return { kind: "function", expr: explicitY[1].trim() };
  }

  const explicitX = plain.match(/^x\s*=\s*(.+)$/i);
  if (explicitX) {
    return { kind: "vertical-line", expr: explicitX[1].trim() };
  }

  const equationIndex = plain.indexOf("=");
  if (equationIndex > 0) {
    return {
      kind: "implicit",
      expr: `(${plain.slice(0, equationIndex).trim()})-(${plain.slice(equationIndex + 1).trim()})`,
    };
  }

  return { kind: "function", expr: plain };
}

function solveLinearSystem(matrix, vector) {
  const size = matrix.length;
  const augmented = matrix.map((row, index) => [...row, vector[index]]);

  for (let pivot = 0; pivot < size; pivot += 1) {
    let maxRow = pivot;
    for (let row = pivot + 1; row < size; row += 1) {
      if (Math.abs(augmented[row][pivot]) > Math.abs(augmented[maxRow][pivot])) {
        maxRow = row;
      }
    }

    if (Math.abs(augmented[maxRow][pivot]) < 1e-9) {
      return null;
    }

    if (maxRow !== pivot) {
      [augmented[pivot], augmented[maxRow]] = [augmented[maxRow], augmented[pivot]];
    }

    const pivotValue = augmented[pivot][pivot];
    for (let column = pivot; column <= size; column += 1) {
      augmented[pivot][column] /= pivotValue;
    }

    for (let row = 0; row < size; row += 1) {
      if (row === pivot) {
        continue;
      }
      const factor = augmented[row][pivot];
      for (let column = pivot; column <= size; column += 1) {
        augmented[row][column] -= factor * augmented[pivot][column];
      }
    }
  }

  return augmented.map((row) => row[size]);
}

function inferConicCoefficients(expression, sliderValues) {
  const compiled = buildCompiledMathExpression(expression);
  if (!compiled) {
    return null;
  }

  const samples = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 0],
    [0, 2],
  ];
  const matrix = [];
  const vector = [];

  for (const [x, y] of samples) {
    const value = evaluateCompiledValue(compiled, createEvaluationScope(sliderValues, { x, y }));
    if (!Number.isFinite(value)) {
      return null;
    }
    matrix.push([x * x, x * y, y * y, x, y, 1]);
    vector.push(value);
  }

  const solved = solveLinearSystem(matrix, vector);
  if (!solved || solved.some((value) => !Number.isFinite(value))) {
    return null;
  }

  const [a, b, c, d, e, f] = solved;
  return [a, c, f, b / 2, d / 2, e / 2];
}

function evaluateCoordinatePair(pair, sliderValues) {
  if (!Array.isArray(pair) || pair.length < 2) {
    return null;
  }

  const scope = createEvaluationScope(sliderValues);
  const x = evaluateMathValue(pair[0], scope);
  const y = evaluateMathValue(pair[1], scope);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }

  return [x, y];
}

function extractVisualizationKind(rawLanguage) {
  const language = String(rawLanguage || "").trim().toLowerCase();
  if (!language) {
    return null;
  }

  if (VISUALIZATION_KINDS.has(language)) {
    return language;
  }

  const firstToken = language.split(/[\s,_-]+/).find(Boolean) || "";
  if (VISUALIZATION_KINDS.has(firstToken)) {
    return firstToken;
  }

  if (/\bgraph\b/.test(language)) {
    return "graph";
  }

  if (/\bgeometry\b/.test(language)) {
    return "geometry";
  }

  return null;
}

function renderVisualizationPreview(kind, rawCode) {
  const title = kind === "graph" ? "交互函数图" : "动态几何图";
  const hint =
    kind === "graph"
      ? "生成完成后会加载缩放、平移与参数滑块。"
      : "生成完成后会加载可拖拽顶点与动态几何关系。";

  return [
    `<div class="visual-card visual-card--preview visual-card--${kind}">`,
    '<div class="visual-card__header">',
    `<div class="visual-card__title-group"><strong>${title}</strong><span>${hint}</span></div>`,
    '<span class="visual-card__badge">生成中</span>',
    '</div>',
    '<div class="visual-card__surface visual-card__surface--preview">',
    '<div class="visual-card__placeholder">',
    '<span class="visual-card__placeholder-line visual-card__placeholder-line--short"></span>',
    '<span class="visual-card__placeholder-line"></span>',
    '<span class="visual-card__placeholder-line visual-card__placeholder-line--medium"></span>',
    '</div>',
    '</div>',
    `<pre class="visual-card__raw-preview">${escapeHtml(String(rawCode || "").trim())}</pre>`,
    '</div>',
  ].join("");
}

function renderVisualizationFallback(kind, rawCode, error) {
  const title = kind === "graph" ? "函数图配置错误" : "几何图配置错误";
  return [
    `<div class="visual-card visual-card--error visual-card--${kind}">`,
    '<div class="visual-card__header">',
    `<div class="visual-card__title-group"><strong>${title}</strong><span>${escapeHtml(
      error || "无法渲染交互图"
    )}</span></div>`,
    '<span class="visual-card__badge visual-card__badge--danger">已回退</span>',
    '</div>',
    renderCodeBlock(rawCode, kind),
    '</div>',
  ].join("");
}

function getVisualizationTitle(kind, spec) {
  return (
    spec?.title ||
    spec?.name ||
    (kind === "graph" ? "交互函数图" : "动态几何图")
  );
}

function getVisualizationSubtitle(kind, mode = "stub") {
  if (mode === "workspace") {
    return kind === "graph"
      ? "先看默认参数预览，再展开查看完整交互图板"
      : "先看默认参数预览，再展开查看完整动态几何图板";
  }

  return kind === "graph"
    ? "消息流中先展示默认参数预览，点击后展开查看交互图板"
    : "消息流中先展示默认参数预览，点击后展开查看动态几何图板";
}

function summarizeVisualizationSpec(kind, spec) {
  if (kind === "graph") {
    const drawableCount = Array.isArray(spec?.drawables) ? spec.drawables.length : 0;
    const sliderCount = Array.isArray(spec?.sliders) ? spec.sliders.length : 0;
    const definitionCount = Array.isArray(spec?.definitions) ? spec.definitions.length : 0;
    const summaryParts = [];
    if (drawableCount) summaryParts.push(`${drawableCount} 个图形对象`);
    if (sliderCount) summaryParts.push(`${sliderCount} 个参数滑块`);
    if (definitionCount) summaryParts.push(`${definitionCount} 个函数/符号定义`);
    return summaryParts.join(" · ") || "已识别函数图配置，可在独立图板中查看";
  }

  const objectCount = Array.isArray(spec?.objects) ? spec.objects.length : 0;
  return objectCount
    ? `${objectCount} 个几何对象 · 支持在独立图板中拖拽与观察联动`
    : "已识别动态几何配置，可在独立图板中查看";
}

const VISUALIZATION_PREVIEW_DIMENSIONS = Object.freeze({
  width: 640,
  height: 320,
  paddingX: 34,
  paddingY: 20,
});

function getVisualizationWorkspacePhaseStatus(kind, phase, detail = "") {
  if (phase === "ready") {
    if (detail) {
      return detail;
    }
    return kind === "graph"
      ? "交互图板已就绪，可缩放、平移与调节参数"
      : "交互图板已就绪，可拖拽点位并观察几何联动";
  }

  if (phase === "failed") {
    return detail || "图板加载失败，已保留默认参数预览，可重新加载图板";
  }

  return detail || "默认参数预览已就绪，正在切换到交互图板";
}

function getVisualizationPreviewMetaText(kind, spec) {
  const sliderCount = Array.isArray(spec?.sliders) ? spec.sliders.length : 0;
  if (sliderCount > 0) {
    return `默认参数 · ${sliderCount} 个可调参数`;
  }

  if (kind === "graph") {
    const drawableCount = Array.isArray(spec?.drawables)
      ? spec.drawables.filter((item) => item && item.hidden !== true).length
      : 0;
    return drawableCount ? `${drawableCount} 个可见图形对象` : "默认视图预览";
  }

  const objectCount = Array.isArray(spec?.objects)
    ? spec.objects.filter((item) => item && item.hidden !== true && !item.metaOnly).length
    : 0;
  return objectCount ? `${objectCount} 个几何对象` : "默认视图预览";
}

function getVisualizationDefaultSliderValues(spec) {
  const sliderValues = {};
  (Array.isArray(spec?.sliders) ? spec.sliders : []).forEach((slider) => {
    if (!slider || typeof slider.name !== "string") {
      return;
    }
    const fallbackValue = Number.isFinite(Number(slider.value)) ? Number(slider.value) : 0;
    sliderValues[slider.name] = fallbackValue;
  });
  return sliderValues;
}

function createVisualizationPreviewProjector(spec, options = {}) {
  const viewport = spec?.viewport && typeof spec.viewport === "object" ? spec.viewport : {};
  const width = Number(options.width) || VISUALIZATION_PREVIEW_DIMENSIONS.width;
  const height = Number(options.height) || VISUALIZATION_PREVIEW_DIMENSIONS.height;
  const paddingX = Number(options.paddingX) || VISUALIZATION_PREVIEW_DIMENSIONS.paddingX;
  const paddingY = Number(options.paddingY) || VISUALIZATION_PREVIEW_DIMENSIONS.paddingY;
  const xmin = Number.isFinite(Number(viewport.xmin)) ? Number(viewport.xmin) : -10;
  const xmax = Number.isFinite(Number(viewport.xmax)) ? Number(viewport.xmax) : 10;
  const ymin = Number.isFinite(Number(viewport.ymin)) ? Number(viewport.ymin) : -10;
  const ymax = Number.isFinite(Number(viewport.ymax)) ? Number(viewport.ymax) : 10;
  const safeXmax = xmax === xmin ? xmin + 1 : xmax;
  const safeYmax = ymax === ymin ? ymin + 1 : ymax;
  const plotLeft = paddingX;
  const plotTop = paddingY;
  const plotWidth = Math.max(width - paddingX * 2, 1);
  const plotHeight = Math.max(height - paddingY * 2, 1);

  return {
    width,
    height,
    paddingX,
    paddingY,
    plotLeft,
    plotTop,
    plotWidth,
    plotHeight,
    viewport: {
      xmin,
      xmax: safeXmax,
      ymin,
      ymax: safeYmax,
    },
    xScale: plotWidth / Math.max(safeXmax - xmin, 1e-6),
    yScale: plotHeight / Math.max(safeYmax - ymin, 1e-6),
    toX(value) {
      return plotLeft + ((Number(value) - xmin) / Math.max(safeXmax - xmin, 1e-6)) * plotWidth;
    },
    toY(value) {
      return plotTop + ((safeYmax - Number(value)) / Math.max(safeYmax - ymin, 1e-6)) * plotHeight;
    },
  };
}

function getNiceTickStep(min, max, targetCount = 6) {
  const range = Math.max(Math.abs(Number(max) - Number(min)), 1e-6);
  const roughStep = range / Math.max(targetCount, 2);
  const power = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / power;
  if (normalized <= 1.5) return power;
  if (normalized <= 3) return power * 2;
  if (normalized <= 7) return power * 5;
  return power * 10;
}

function createPreviewColor(value, fallback) {
  return escapeHtml(normalizeColor(value, fallback));
}

function buildPreviewGridSvg(projector, options = {}) {
  const parts = [];
  const viewport = projector.viewport;
  const showGrid = options.grid !== false;
  const showAxes = options.axes !== false;

  if (showGrid) {
    const xStep = getNiceTickStep(viewport.xmin, viewport.xmax, 8);
    const yStep = getNiceTickStep(viewport.ymin, viewport.ymax, 6);
    const xStart = Math.ceil(viewport.xmin / xStep) * xStep;
    const yStart = Math.ceil(viewport.ymin / yStep) * yStep;

    for (let x = xStart; x <= viewport.xmax + xStep * 0.25; x += xStep) {
      const pixelX = projector.toX(x);
      parts.push(
        `<line class="visual-card__preview-gridline${Math.abs(x) < xStep * 0.25 ? "" : " visual-card__preview-gridline--soft"}" x1="${formatSvgNumber(
          pixelX
        )}" y1="${formatSvgNumber(projector.plotTop)}" x2="${formatSvgNumber(pixelX)}" y2="${formatSvgNumber(
          projector.plotTop + projector.plotHeight
        )}" />`
      );
    }

    for (let y = yStart; y <= viewport.ymax + yStep * 0.25; y += yStep) {
      const pixelY = projector.toY(y);
      parts.push(
        `<line class="visual-card__preview-gridline${Math.abs(y) < yStep * 0.25 ? "" : " visual-card__preview-gridline--soft"}" x1="${formatSvgNumber(
          projector.plotLeft
        )}" y1="${formatSvgNumber(pixelY)}" x2="${formatSvgNumber(projector.plotLeft + projector.plotWidth)}" y2="${formatSvgNumber(
          pixelY
        )}" />`
      );
    }
  }

  if (showAxes) {
    if (viewport.ymin <= 0 && viewport.ymax >= 0) {
      const axisY = projector.toY(0);
      parts.push(
        `<line class="visual-card__preview-graph-axis" x1="${formatSvgNumber(projector.plotLeft)}" y1="${formatSvgNumber(
          axisY
        )}" x2="${formatSvgNumber(projector.plotLeft + projector.plotWidth)}" y2="${formatSvgNumber(axisY)}" />`
      );
    }

    if (viewport.xmin <= 0 && viewport.xmax >= 0) {
      const axisX = projector.toX(0);
      parts.push(
        `<line class="visual-card__preview-graph-axis" x1="${formatSvgNumber(axisX)}" y1="${formatSvgNumber(
          projector.plotTop
        )}" x2="${formatSvgNumber(axisX)}" y2="${formatSvgNumber(projector.plotTop + projector.plotHeight)}" />`
      );
    }
  }

  return parts.join("");
}

function buildPreviewLabel(label, x, y, className, options = {}) {
  const text = String(label || "").trim();
  if (!text) {
    return "";
  }
  const dx = Number(options.dx) || 0;
  const dy = Number(options.dy) || 0;
  return `<text class="${escapeHtml(className)}" x="${formatSvgNumber(Number(x) + dx)}" y="${formatSvgNumber(
    Number(y) + dy
  )}">${escapeHtml(text)}</text>`;
}

function buildPreviewPathFromPoints(points) {
  if (!Array.isArray(points) || points.length < 2) {
    return "";
  }
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${formatSvgNumber(point[0])} ${formatSvgNumber(point[1])}`)
    .join(" ");
}

function clipPreviewInfiniteLine(start, end, viewport) {
  const [x1, y1] = start;
  const [x2, y2] = end;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const intersections = [];

  const pushPoint = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return;
    }
    if (x < viewport.xmin - 1e-6 || x > viewport.xmax + 1e-6) {
      return;
    }
    if (y < viewport.ymin - 1e-6 || y > viewport.ymax + 1e-6) {
      return;
    }
    const duplicate = intersections.some(
      (item) => Math.abs(item[0] - x) < 1e-4 && Math.abs(item[1] - y) < 1e-4
    );
    if (!duplicate) {
      intersections.push([x, y]);
    }
  };

  if (Math.abs(dx) > 1e-9) {
    const tLeft = (viewport.xmin - x1) / dx;
    const tRight = (viewport.xmax - x1) / dx;
    pushPoint(viewport.xmin, y1 + tLeft * dy);
    pushPoint(viewport.xmax, y1 + tRight * dy);
  }

  if (Math.abs(dy) > 1e-9) {
    const tBottom = (viewport.ymin - y1) / dy;
    const tTop = (viewport.ymax - y1) / dy;
    pushPoint(x1 + tBottom * dx, viewport.ymin);
    pushPoint(x1 + tTop * dx, viewport.ymax);
  }

  if (intersections.length < 2) {
    return null;
  }

  let bestPair = [intersections[0], intersections[1]];
  let bestDistance = -1;
  for (let index = 0; index < intersections.length; index += 1) {
    for (let cursor = index + 1; cursor < intersections.length; cursor += 1) {
      const left = intersections[index];
      const right = intersections[cursor];
      const distance = (left[0] - right[0]) ** 2 + (left[1] - right[1]) ** 2;
      if (distance > bestDistance) {
        bestDistance = distance;
        bestPair = [left, right];
      }
    }
  }

  return bestPair;
}

function clipPreviewRay(start, through, viewport) {
  const clipped = clipPreviewInfiniteLine(start, through, viewport);
  if (!clipped) {
    return null;
  }

  const [candidateA, candidateB] = clipped;
  const direction = [through[0] - start[0], through[1] - start[1]];
  const project = (point) => (point[0] - start[0]) * direction[0] + (point[1] - start[1]) * direction[1];
  const points = [start, candidateA, candidateB].filter(
    (point) =>
      point[0] >= viewport.xmin - 1e-6 &&
      point[0] <= viewport.xmax + 1e-6 &&
      point[1] >= viewport.ymin - 1e-6 &&
      point[1] <= viewport.ymax + 1e-6 &&
      project(point) >= -1e-6
  );

  if (points.length < 2) {
    return null;
  }

  points.sort((left, right) => project(left) - project(right));
  return [points[0], points[points.length - 1]];
}

function interpolateIsoPoint(start, end, startValue, endValue) {
  if (!Number.isFinite(startValue) || !Number.isFinite(endValue)) {
    return null;
  }
  if (Math.abs(endValue - startValue) < 1e-9) {
    return [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
  }

  const t = Math.max(0, Math.min(1, (0 - startValue) / (endValue - startValue)));
  return [
    start[0] + (end[0] - start[0]) * t,
    start[1] + (end[1] - start[1]) * t,
  ];
}

function buildImplicitPreviewSegments(evaluator, projector, options = {}) {
  const columns = Number(options.columns) || 40;
  const rows = Number(options.rows) || 26;
  const { xmin, xmax, ymin, ymax } = projector.viewport;
  const dx = (xmax - xmin) / columns;
  const dy = (ymax - ymin) / rows;
  const segments = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x0 = xmin + column * dx;
      const x1 = x0 + dx;
      const y0 = ymin + row * dy;
      const y1 = y0 + dy;
      const p00 = [x0, y0];
      const p10 = [x1, y0];
      const p11 = [x1, y1];
      const p01 = [x0, y1];
      const v00 = evaluator(x0, y0);
      const v10 = evaluator(x1, y0);
      const v11 = evaluator(x1, y1);
      const v01 = evaluator(x0, y1);
      if (![v00, v10, v11, v01].every((value) => Number.isFinite(value))) {
        continue;
      }

      const intersections = [];
      if (v00 === 0 || v10 === 0 || v00 * v10 < 0) {
        const point = interpolateIsoPoint(p00, p10, v00, v10);
        if (point) intersections.push(point);
      }
      if (v10 === 0 || v11 === 0 || v10 * v11 < 0) {
        const point = interpolateIsoPoint(p10, p11, v10, v11);
        if (point) intersections.push(point);
      }
      if (v11 === 0 || v01 === 0 || v11 * v01 < 0) {
        const point = interpolateIsoPoint(p11, p01, v11, v01);
        if (point) intersections.push(point);
      }
      if (v01 === 0 || v00 === 0 || v01 * v00 < 0) {
        const point = interpolateIsoPoint(p01, p00, v01, v00);
        if (point) intersections.push(point);
      }

      if (intersections.length === 2) {
        segments.push(intersections);
      } else if (intersections.length >= 4) {
        segments.push([intersections[0], intersections[1]]);
        segments.push([intersections[2], intersections[3]]);
      }
    }
  }

  return segments;
}

function renderGraphPreviewSvg(spec) {
  const projector = createVisualizationPreviewProjector(spec);
  const sliderValues = getVisualizationDefaultSliderValues(spec);
  const context = createGraphEvaluationContext(spec, sliderValues);
  const viewport = projector.viewport;
  const parts = [
    buildPreviewGridSvg(projector, {
      grid: spec.axes?.grid,
      axes: spec.axes?.visible !== false,
    }),
  ];
  const pointCoordinates = new Map();
  let visibleCount = 0;

  (spec.drawables || [])
    .filter((drawable) => drawable?.kind === "point" && !drawable.hidden)
    .forEach((drawable, index) => {
      const coords = evaluateGraphCoordinatePair(drawable.coordinate, context);
      if (!coords) {
        return;
      }

      pointCoordinates.set(drawable.id, coords);
      const px = projector.toX(coords[0]);
      const py = projector.toY(coords[1]);
      const color = createPreviewColor(drawable.color, index === 0 ? "#2e7be9" : "#d97706");
      parts.push(
        `<circle class="visual-card__preview-graph-dot" cx="${formatSvgNumber(px)}" cy="${formatSvgNumber(
          py
        )}" r="5.5" style="fill:${color};stroke:${color};"></circle>`
      );
      parts.push(
        buildPreviewLabel(
          drawable.label || drawable.id || "",
          px,
          py,
          "visual-card__preview-graph-label",
          { dx: 10, dy: -8 }
        )
      );
      visibleCount += 1;
    });

  (spec.drawables || [])
    .filter((drawable) => drawable?.kind !== "point" && !drawable.hidden)
    .forEach((drawable) => {
      const strokeColor = createPreviewColor(drawable.color, "#3f6dc6");
      const strokeWidth = Number.isFinite(Number(drawable.lineWidth)) ? Number(drawable.lineWidth) : 2.4;
      const dash = drawable.style === "dashed" ? ' stroke-dasharray="8 7"' : "";
      const label = drawable.label || drawable.id || "";

      if (drawable.kind === "line-through") {
        const left = drawable.endpoints?.[0]?.ref
          ? pointCoordinates.get(drawable.endpoints[0].ref)
          : evaluateGraphCoordinatePair(drawable.endpoints?.[0]?.coordinate, context);
        const right = drawable.endpoints?.[1]?.ref
          ? pointCoordinates.get(drawable.endpoints[1].ref)
          : evaluateGraphCoordinatePair(drawable.endpoints?.[1]?.coordinate, context);
        if (!left || !right) {
          return;
        }

        const clipped = clipPreviewInfiniteLine(left, right, viewport);
        const points =
          drawable.lineType === "segment"
            ? [left, right]
            : drawable.lineType === "ray"
              ? clipPreviewRay(left, right, viewport)
              : clipped;
        if (!points) {
          return;
        }

        parts.push(
          `<path class="visual-card__preview-graph-curve" d="${buildPreviewPathFromPoints(
            points.map((point) => [projector.toX(point[0]), projector.toY(point[1])])
          )}" style="stroke:${strokeColor};stroke-width:${formatSvgNumber(
            Math.max(strokeWidth, 1.8)
          )};fill:none;"${dash}></path>`
        );
        if (label) {
          const midpoint = [
            (points[0][0] + points[points.length - 1][0]) / 2,
            (points[0][1] + points[points.length - 1][1]) / 2,
          ];
          parts.push(
            buildPreviewLabel(
              label,
              projector.toX(midpoint[0]),
              projector.toY(midpoint[1]),
              "visual-card__preview-graph-label",
              { dx: 8, dy: -8 }
            )
          );
        }
        visibleCount += 1;
        return;
      }

      if (drawable.kind === "polyline") {
        const points = (Array.isArray(drawable.points) ? drawable.points : [])
          .map((point) => evaluateGraphCoordinatePair(point, context))
          .filter(Boolean);
        if (points.length < 2) {
          return;
        }

        parts.push(
          `<path class="visual-card__preview-graph-curve" d="${buildPreviewPathFromPoints(
            points.map((point) => [projector.toX(point[0]), projector.toY(point[1])])
          )}" style="stroke:${strokeColor};stroke-width:${formatSvgNumber(
            Math.max(strokeWidth, 1.8)
          )};fill:none;"${dash}></path>`
        );

        if (label) {
          const anchor = points[Math.floor(points.length * 0.25)] || points[points.length - 1];
          parts.push(
            buildPreviewLabel(
              label,
              projector.toX(anchor[0]),
              projector.toY(anchor[1]),
              "visual-card__preview-graph-label",
              { dx: 8, dy: -8 }
            )
          );
        }
        visibleCount += 1;
        return;
      }

      if (drawable.kind === "vertical-line") {
        const xValue = evaluateGraphMathValue(drawable.expr, context);
        if (!Number.isFinite(xValue)) {
          return;
        }

        const px = projector.toX(xValue);
        parts.push(
          `<line class="visual-card__preview-graph-guide" x1="${formatSvgNumber(px)}" y1="${formatSvgNumber(
            projector.plotTop
          )}" x2="${formatSvgNumber(px)}" y2="${formatSvgNumber(projector.plotTop + projector.plotHeight)}" style="stroke:${strokeColor};stroke-width:${formatSvgNumber(
            Math.max(strokeWidth, 1.6)
          )};"${dash}></line>`
        );
        if (label) {
          parts.push(
            buildPreviewLabel(
              label,
              px,
              projector.toY(viewport.ymax),
              "visual-card__preview-graph-label",
              { dx: 8, dy: 16 }
            )
          );
        }
        visibleCount += 1;
        return;
      }

      if (drawable.kind === "function") {
        const compiled = buildCompiledMathExpression(drawable.expr);
        if (!compiled) {
          return;
        }

        const domainMin = Number.isFinite(Number(drawable.domain?.[0])) ? Number(drawable.domain[0]) : viewport.xmin;
        const domainMax = Number.isFinite(Number(drawable.domain?.[1])) ? Number(drawable.domain[1]) : viewport.xmax;
        const minX = Math.max(viewport.xmin, domainMin);
        const maxX = Math.min(viewport.xmax, domainMax);
        const samples = 120;
        const commands = [];
        let lastY = null;
        let segmentOpen = false;

        for (let cursor = 0; cursor <= samples; cursor += 1) {
          const x = minX + ((maxX - minX) * cursor) / Math.max(samples, 1);
          const y = evaluateCompiledValue(compiled, context.scope({ x }));
          const inRange =
            Number.isFinite(y) &&
            y >= viewport.ymin - (viewport.ymax - viewport.ymin) * 1.2 &&
            y <= viewport.ymax + (viewport.ymax - viewport.ymin) * 1.2;
          const jumpTooLarge =
            Number.isFinite(lastY) &&
            Number.isFinite(y) &&
            Math.abs(y - lastY) > Math.max(viewport.ymax - viewport.ymin, 1) * 1.25;

          if (!inRange || jumpTooLarge) {
            segmentOpen = false;
            lastY = y;
            continue;
          }

          commands.push(
            `${segmentOpen ? "L" : "M"} ${formatSvgNumber(projector.toX(x))} ${formatSvgNumber(
              projector.toY(y)
            )}`
          );
          segmentOpen = true;
          lastY = y;
        }

        if (!commands.length) {
          return;
        }

        parts.push(
          `<path class="visual-card__preview-graph-curve" d="${commands.join(
            " "
          )}" style="stroke:${strokeColor};stroke-width:${formatSvgNumber(
            Math.max(strokeWidth, 1.8)
          )};fill:none;"${dash}></path>`
        );

        if (label) {
          const anchorX = maxX;
          const anchorY = evaluateCompiledValue(compiled, context.scope({ x: anchorX }));
          parts.push(
            buildPreviewLabel(
              label,
              projector.toX(anchorX),
              projector.toY(Number.isFinite(anchorY) ? anchorY : (viewport.ymin + viewport.ymax) / 2),
              "visual-card__preview-graph-label",
              { dx: 8, dy: -8 }
            )
          );
        }
        visibleCount += 1;
        return;
      }

      if (drawable.kind === "implicit") {
        const evaluator = (x, y) => evaluateGraphMathValue(drawable.expr, context, { x, y });
        const segments = buildImplicitPreviewSegments(evaluator, projector);
        if (!segments.length) {
          return;
        }

        parts.push(
          ...segments.map(
            (segment) =>
              `<path class="visual-card__preview-graph-curve" d="${buildPreviewPathFromPoints(
                segment.map((point) => [projector.toX(point[0]), projector.toY(point[1])])
              )}" style="stroke:${strokeColor};stroke-width:${formatSvgNumber(
                Math.max(strokeWidth, 1.5)
              )};fill:none;"${dash}></path>`
          )
        );
        visibleCount += 1;
      }
    });

  return {
    svg: [
      `<svg class="visual-card__preview-scene visual-card__preview-scene--static visual-card__preview-scene--graph" viewBox="0 0 ${VISUALIZATION_PREVIEW_DIMENSIONS.width} ${VISUALIZATION_PREVIEW_DIMENSIONS.height}" role="img" aria-label="函数图默认参数预览">`,
      parts.join(""),
      "</svg>",
    ].join(""),
    visibleCount,
  };
}

function collectGeometryReferenceIds(input) {
  if (Array.isArray(input)) {
    return input.filter((item) => typeof item === "string");
  }
  return typeof input === "string" ? [input] : [];
}

function collectGeometryObjectReferenceIds(objectSpec) {
  if (
    !objectSpec ||
    objectSpec.type === "point" ||
    objectSpec.type === "text" ||
    objectSpec.type === "function" ||
    objectSpec.metaOnly
  ) {
    return [];
  }

  return Array.from(
    new Set(
      [
        ...collectGeometryReferenceIds(objectSpec.through),
        ...collectGeometryReferenceIds(objectSpec.endpoints),
        ...collectGeometryReferenceIds(objectSpec.points),
        ...collectGeometryReferenceIds(objectSpec.center),
        ...collectGeometryReferenceIds(objectSpec.line),
        ...collectGeometryReferenceIds(objectSpec.point),
        ...collectGeometryReferenceIds(objectSpec.focus),
        ...collectGeometryReferenceIds(objectSpec.directrix),
      ].filter(Boolean)
    )
  );
}

function getGeometryLinePointInputs(objectSpec) {
  if (Array.isArray(objectSpec?.endpoints) && objectSpec.endpoints.length) {
    return objectSpec.endpoints;
  }
  if (Array.isArray(objectSpec?.through) && objectSpec.through.length) {
    return objectSpec.through;
  }
  if (Array.isArray(objectSpec?.points) && objectSpec.points.length) {
    return objectSpec.points;
  }
  if (typeof objectSpec?.through === "string") {
    return [objectSpec.through];
  }
  if (typeof objectSpec?.points === "string") {
    return [objectSpec.points];
  }
  return [];
}

function resolveGeometryPreviewPoint(input, objectMap, sliderValues) {
  if (typeof input === "string") {
    const existing = objectMap.get(input);
    return existing?.coordinate || null;
  }
  return evaluateGeometryCoordinatePair(input, sliderValues);
}

function createGeometryPreviewObject(objectSpec, objectMap, sliderValues) {
  if (!objectSpec || objectSpec.hidden || objectSpec.metaOnly) {
    return null;
  }

  if (objectSpec.type === "point") {
    const coordinate = resolveGeometryPreviewPoint(
      objectSpec.coordinate || [objectSpec.x, objectSpec.y],
      objectMap,
      sliderValues
    );
    return coordinate
      ? {
          id: objectSpec.id,
          type: "point",
          coordinate,
          label: objectSpec.label || objectSpec.id || "",
          style: objectSpec.style || {},
        }
      : null;
  }

  if (objectSpec.type === "segment" || objectSpec.type === "line" || objectSpec.type === "ray") {
    if (objectSpec.equation) {
      const parsed = classifyGraphExpression(objectSpec.equation);
      if (parsed.kind === "vertical-line") {
        const x = evaluateMathValue(parsed.expr, createEvaluationScope(sliderValues));
        return Number.isFinite(x)
          ? {
              id: objectSpec.id,
              type: "vertical-line",
              x,
              label: objectSpec.label || objectSpec.id || "",
              style: objectSpec.style || {},
            }
          : null;
      }

      if (parsed.kind === "function" || parsed.kind === "implicit") {
        return {
          id: objectSpec.id,
          type: parsed.kind,
          expr: parsed.expr,
          label: objectSpec.label || objectSpec.id || "",
          style: objectSpec.style || {},
        };
      }
    }

    if (objectSpec.direction && objectSpec.through) {
      const anchor = resolveGeometryPreviewPoint(
        Array.isArray(objectSpec.through) && objectSpec.through.length === 1
          ? objectSpec.through[0]
          : objectSpec.through,
        objectMap,
        sliderValues
      );
      const direction = evaluateGeometryCoordinatePair(objectSpec.direction, sliderValues);
      if (anchor && direction) {
        return {
          id: objectSpec.id,
          type: objectSpec.type,
          p1: anchor,
          p2: [anchor[0] + direction[0], anchor[1] + direction[1]],
          label: objectSpec.label || objectSpec.id || "",
          style: objectSpec.style || {},
        };
      }
    }

    const points = getGeometryLinePointInputs(objectSpec)
      .map((item) => resolveGeometryPreviewPoint(item, objectMap, sliderValues))
      .filter(Boolean);
    if (points.length >= 2) {
      return {
        id: objectSpec.id,
        type: objectSpec.type,
        p1: points[0],
        p2: points[1],
        label: objectSpec.label || objectSpec.id || "",
        style: objectSpec.style || {},
      };
    }

    return null;
  }

  if (objectSpec.type === "ellipse") {
    const center = resolveGeometryPreviewPoint(
      objectSpec.center || [objectSpec.x, objectSpec.y],
      objectMap,
      sliderValues
    );
    const a = evaluateMathValue(
      objectSpec.a ?? objectSpec.radiusX ?? objectSpec.rx,
      createEvaluationScope(sliderValues)
    );
    const b = evaluateMathValue(
      objectSpec.b ?? objectSpec.radiusY ?? objectSpec.ry,
      createEvaluationScope(sliderValues)
    );
    if (!center || !Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
      return null;
    }
    return {
      id: objectSpec.id,
      type: "ellipse",
      center,
      radiusX: a,
      radiusY: b,
      label: objectSpec.label || objectSpec.id || "",
      style: objectSpec.style || {},
    };
  }

  if (objectSpec.type === "parallel") {
    const baseLine = objectMap.get(objectSpec.line);
    const point = resolveGeometryPreviewPoint(objectSpec.point, objectMap, sliderValues);
    if (baseLine?.p1 && baseLine?.p2 && point) {
      const dx = baseLine.p2[0] - baseLine.p1[0];
      const dy = baseLine.p2[1] - baseLine.p1[1];
      return {
        id: objectSpec.id,
        type: "line",
        p1: point,
        p2: [point[0] + dx, point[1] + dy],
        label: objectSpec.label || objectSpec.id || "",
        style: objectSpec.style || {},
      };
    }
    return null;
  }

  if (objectSpec.type === "circle") {
    const center = resolveGeometryPreviewPoint(objectSpec.center, objectMap, sliderValues);
    if (!center) {
      return null;
    }
    if (objectSpec.radius !== undefined && objectSpec.radius !== null) {
      const radius = evaluateMathValue(objectSpec.radius, createEvaluationScope(sliderValues));
      if (Number.isFinite(radius)) {
        return {
          id: objectSpec.id,
          type: "circle",
          center,
          radius,
          label: objectSpec.label || objectSpec.id || "",
          style: objectSpec.style || {},
        };
      }
    }
    const through = resolveGeometryPreviewPoint(objectSpec.through, objectMap, sliderValues);
    if (through) {
      return {
        id: objectSpec.id,
        type: "circle",
        center,
        radius: Math.hypot(through[0] - center[0], through[1] - center[1]),
        label: objectSpec.label || objectSpec.id || "",
        style: objectSpec.style || {},
      };
    }
    return null;
  }

  if (objectSpec.type === "polygon") {
    const points = (Array.isArray(objectSpec.points) ? objectSpec.points : [])
      .map((item) => resolveGeometryPreviewPoint(item, objectMap, sliderValues))
      .filter(Boolean);
    return points.length >= 3
      ? {
          id: objectSpec.id,
          type: "polygon",
          points,
          label: objectSpec.label || objectSpec.id || "",
          fillOpacity: Number.isFinite(Number(objectSpec.fillOpacity))
            ? Number(objectSpec.fillOpacity)
            : 0.18,
          style: objectSpec.style || {},
        }
      : null;
  }

  if (objectSpec.type === "text") {
    const at = resolveGeometryPreviewPoint(objectSpec.at, objectMap, sliderValues) || [0, 0];
    return {
      id: objectSpec.id,
      type: "text",
      at,
      value: String(objectSpec.value || ""),
      style: objectSpec.style || {},
    };
  }

  if (objectSpec.type === "function") {
    const expression = normalizeGraphMathExpression(
      objectSpec.expression || objectSpec.expr || objectSpec.equation,
      new Map()
    );
    return expression
      ? {
          id: objectSpec.id,
          type: "function",
          expr: expression,
          label: objectSpec.label || objectSpec.id || "",
          style: objectSpec.style || {},
        }
      : null;
  }

  if (objectSpec.type === "conic" || objectSpec.type === "parabola") {
    if (Array.isArray(objectSpec.coefficients) && objectSpec.coefficients.length === 6) {
      return {
        id: objectSpec.id,
        type: "implicit",
        evaluator(x, y) {
          const [a, c, f, b, d, e] = objectSpec.coefficients.map(Number);
          return a * x * x + 2 * b * x * y + c * y * y + 2 * d * x + 2 * e * y + f;
        },
        label: objectSpec.label || objectSpec.id || "",
        style: objectSpec.style || {},
      };
    }

    if (objectSpec.equation) {
      const parsed = classifyGraphExpression(objectSpec.equation);
      if (parsed.kind === "implicit") {
        return {
          id: objectSpec.id,
          type: "implicit",
          evaluator(x, y) {
            return evaluateMathValue(parsed.expr, createEvaluationScope(sliderValues, { x, y }));
          },
          label: objectSpec.label || objectSpec.id || "",
          style: objectSpec.style || {},
        };
      }
    }
  }

  return null;
}

function resolveGeometryPreviewObjects(spec) {
  const sliderValues = getVisualizationDefaultSliderValues(spec);
  const objectMap = new Map();
  const pending = Array.isArray(spec.objects) ? [...spec.objects] : [];
  const resolved = [];
  let safety = pending.length + 6;

  while (pending.length && safety > 0) {
    safety -= 1;
    const nextRound = [];
    let progress = false;

    pending.forEach((objectSpec) => {
      const dependencies = collectGeometryObjectReferenceIds(objectSpec);
      const ready = dependencies.filter(Boolean).every((id) => objectMap.has(id));
      if (!ready) {
        nextRound.push(objectSpec);
        return;
      }

      const descriptor = createGeometryPreviewObject(objectSpec, objectMap, sliderValues);
      if (descriptor) {
        resolved.push(descriptor);
        if (descriptor.id) {
          objectMap.set(descriptor.id, descriptor);
        }
      }
      progress = true;
    });

    if (!progress) {
      break;
    }

    pending.length = 0;
    pending.push(...nextRound);
  }

  return { resolved };
}

function renderGeometryPreviewSvg(spec) {
  const graphConvertible = shouldGeometryUseGraphRuntime(spec);
  const { resolved } = resolveGeometryPreviewObjects(spec);
  if (!resolved.length && graphConvertible) {
    return renderGraphPreviewSvg(convertGeometrySpecToGraphSpec(spec));
  }

  const projector = createVisualizationPreviewProjector(spec);
  const viewport = projector.viewport;
  const parts = [
    buildPreviewGridSvg(projector, {
      grid: spec.axes?.grid,
      axes: spec.axes?.visible !== false,
    }),
  ];
  let visibleCount = 0;

  resolved
    .filter((item) => item.type === "polygon")
    .forEach((item) => {
      const path = buildPreviewPathFromPoints(
        item.points.map((point) => [projector.toX(point[0]), projector.toY(point[1])])
      );
      if (!path) {
        return;
      }
      const stroke = createPreviewColor(item.style?.strokeColor, "#3f6dc6");
      const fill = createPreviewColor(item.style?.fillColor, "#d5e4ff");
      parts.push(
        `<path class="visual-card__preview-geometry-edge" d="${path} Z" style="fill:${fill};fill-opacity:${formatSvgNumber(
          Number.isFinite(Number(item.fillOpacity)) ? Number(item.fillOpacity) : 0.18
        )};stroke:${stroke};stroke-width:${formatSvgNumber(
          Math.max(Number(item.style?.lineWidth) || 2.2, 1.4)
        )};"></path>`
      );
      visibleCount += 1;
    });

  resolved
    .filter((item) => item.type !== "polygon")
    .forEach((item) => {
      const stroke = createPreviewColor(item.style?.strokeColor, "#3f6dc6");
      const fill = createPreviewColor(item.style?.fillColor, "#d5e4ff");
      const strokeWidth = formatSvgNumber(Math.max(Number(item.style?.lineWidth) || 2, 1.4));
      const dash = item.style?.lineStyle === "dashed" ? ' stroke-dasharray="8 7"' : "";

      if (item.type === "point") {
        const px = projector.toX(item.coordinate[0]);
        const py = projector.toY(item.coordinate[1]);
        parts.push(
          `<circle class="visual-card__preview-geometry-point" cx="${formatSvgNumber(px)}" cy="${formatSvgNumber(
            py
          )}" r="5.5" style="fill:${stroke};stroke:${stroke};"></circle>`
        );
        parts.push(
          buildPreviewLabel(item.label, px, py, "visual-card__preview-geometry-label", {
            dx: 10,
            dy: -8,
          })
        );
        visibleCount += 1;
        return;
      }

      if (item.type === "circle") {
        const cx = projector.toX(item.center[0]);
        const cy = projector.toY(item.center[1]);
        const rx = Math.abs(item.radius * projector.xScale);
        const ry = Math.abs(item.radius * projector.yScale);
        parts.push(
          `<ellipse class="visual-card__preview-geometry-ring" cx="${formatSvgNumber(cx)}" cy="${formatSvgNumber(
            cy
          )}" rx="${formatSvgNumber(rx)}" ry="${formatSvgNumber(ry)}" style="fill:${fill};fill-opacity:0.12;stroke:${stroke};stroke-width:${strokeWidth};"${dash}></ellipse>`
        );
        parts.push(
          buildPreviewLabel(item.label, cx + rx, cy, "visual-card__preview-geometry-label", {
            dx: 8,
            dy: -8,
          })
        );
        visibleCount += 1;
        return;
      }

      if (item.type === "ellipse") {
        const cx = projector.toX(item.center[0]);
        const cy = projector.toY(item.center[1]);
        const rx = Math.abs(item.radiusX * projector.xScale);
        const ry = Math.abs(item.radiusY * projector.yScale);
        parts.push(
          `<ellipse class="visual-card__preview-geometry-ring" cx="${formatSvgNumber(cx)}" cy="${formatSvgNumber(
            cy
          )}" rx="${formatSvgNumber(rx)}" ry="${formatSvgNumber(ry)}" style="fill:${fill};fill-opacity:0.12;stroke:${stroke};stroke-width:${strokeWidth};"${dash}></ellipse>`
        );
        parts.push(
          buildPreviewLabel(item.label, cx + rx, cy, "visual-card__preview-geometry-label", {
            dx: 8,
            dy: -8,
          })
        );
        visibleCount += 1;
        return;
      }

      if (item.type === "segment" || item.type === "line" || item.type === "ray") {
        const clipped =
          item.type === "segment"
            ? [item.p1, item.p2]
            : item.type === "ray"
              ? clipPreviewRay(item.p1, item.p2, viewport)
              : clipPreviewInfiniteLine(item.p1, item.p2, viewport);
        if (!clipped) {
          return;
        }
        const points = clipped.map((point) => [projector.toX(point[0]), projector.toY(point[1])]);
        parts.push(
          `<path class="visual-card__preview-geometry-edge" d="${buildPreviewPathFromPoints(
            points
          )}" style="fill:none;stroke:${stroke};stroke-width:${strokeWidth};"${dash}></path>`
        );
        parts.push(
          buildPreviewLabel(
            item.label,
            points[points.length - 1][0],
            points[points.length - 1][1],
            "visual-card__preview-geometry-label",
            { dx: 8, dy: -8 }
          )
        );
        visibleCount += 1;
        return;
      }

      if (item.type === "vertical-line") {
        const px = projector.toX(item.x);
        parts.push(
          `<line class="visual-card__preview-geometry-helper" x1="${formatSvgNumber(px)}" y1="${formatSvgNumber(
            projector.plotTop
          )}" x2="${formatSvgNumber(px)}" y2="${formatSvgNumber(projector.plotTop + projector.plotHeight)}" style="stroke:${stroke};stroke-width:${strokeWidth};"${dash}></line>`
        );
        parts.push(
          buildPreviewLabel(item.label, px, projector.plotTop + 18, "visual-card__preview-geometry-label", {
            dx: 8,
            dy: 0,
          })
        );
        visibleCount += 1;
        return;
      }

      if (item.type === "text") {
        const px = projector.toX(item.at[0]);
        const py = projector.toY(item.at[1]);
        parts.push(
          buildPreviewLabel(item.value, px, py, "visual-card__preview-geometry-label", {
            dx: 2,
            dy: -2,
          })
        );
        return;
      }

      if (item.type === "function") {
        const compiled = buildCompiledMathExpression(item.expr);
        if (!compiled) {
          return;
        }
        const commands = [];
        let segmentOpen = false;
        let lastY = null;
        const samples = 120;
        for (let cursor = 0; cursor <= samples; cursor += 1) {
          const x = viewport.xmin + ((viewport.xmax - viewport.xmin) * cursor) / Math.max(samples, 1);
          const y = evaluateCompiledValue(compiled, createEvaluationScope({}, { x }));
          const inRange =
            Number.isFinite(y) &&
            y >= viewport.ymin - (viewport.ymax - viewport.ymin) * 1.2 &&
            y <= viewport.ymax + (viewport.ymax - viewport.ymin) * 1.2;
          const jumpTooLarge =
            Number.isFinite(lastY) &&
            Number.isFinite(y) &&
            Math.abs(y - lastY) > Math.max(viewport.ymax - viewport.ymin, 1) * 1.25;
          if (!inRange || jumpTooLarge) {
            segmentOpen = false;
            lastY = y;
            continue;
          }
          commands.push(
            `${segmentOpen ? "L" : "M"} ${formatSvgNumber(projector.toX(x))} ${formatSvgNumber(
              projector.toY(y)
            )}`
          );
          segmentOpen = true;
          lastY = y;
        }
        if (!commands.length) {
          return;
        }
        parts.push(
          `<path class="visual-card__preview-graph-curve" d="${commands.join(
            " "
          )}" style="stroke:${stroke};stroke-width:${strokeWidth};fill:none;"${dash}></path>`
        );
        visibleCount += 1;
        return;
      }

      if (item.type === "implicit") {
        const evaluator =
          typeof item.evaluator === "function"
            ? item.evaluator
            : (x, y) => evaluateMathValue(item.expr, createEvaluationScope({}, { x, y }));
        const segments = buildImplicitPreviewSegments(evaluator, projector);
        if (!segments.length) {
          return;
        }
        parts.push(
          ...segments.map(
            (segment) =>
              `<path class="visual-card__preview-graph-curve" d="${buildPreviewPathFromPoints(
                segment.map((point) => [projector.toX(point[0]), projector.toY(point[1])])
              )}" style="stroke:${stroke};stroke-width:${strokeWidth};fill:none;"${dash}></path>`
          )
        );
        visibleCount += 1;
      }
    });

  return {
    svg: [
      `<svg class="visual-card__preview-scene visual-card__preview-scene--static visual-card__preview-scene--geometry" viewBox="0 0 ${VISUALIZATION_PREVIEW_DIMENSIONS.width} ${VISUALIZATION_PREVIEW_DIMENSIONS.height}" role="img" aria-label="动态几何默认参数预览">`,
      parts.join(""),
      "</svg>",
    ].join(""),
    visibleCount,
  };
}

function buildVisualizationThumbnail(kind, spec, options = {}) {
  const renderResult =
    kind === "geometry" ? renderGeometryPreviewSvg(spec) : renderGraphPreviewSvg(spec);
  const metaText = options.metaText || getVisualizationPreviewMetaText(kind, spec);
  const contextClass = options.workspace ? " visual-card__preview-shell--workspace" : "";
  const placeholder =
    renderResult.visibleCount > 0
      ? renderResult.svg
      : `<div class="visual-card__thumbnail-fallback">${escapeHtml(
          kind === "graph" ? "默认函数图预览已准备好" : "默认几何预览已准备好"
        )}</div>`;

  return [
    `<div class="visual-card__preview-shell visual-card__preview-shell--static visual-card__preview-shell--${kind}${contextClass}" aria-hidden="true">`,
    '<div class="visual-card__preview-meta">',
    '<span class="visual-card__preview-meta-badge">默认参数预览</span>',
    `<span class="visual-card__preview-meta-text">${escapeHtml(metaText)}</span>`,
    "</div>",
    placeholder,
    "</div>",
  ].join("");
}

function shouldPreferStaticGeometryWorkspace(spec) {
  if (!shouldGeometryUseGraphRuntime(spec)) {
    return false;
  }

  if ((spec?.sliders || []).length) {
    return false;
  }

  const objects = Array.isArray(spec?.objects) ? spec.objects : [];
  return !objects.some(
    (objectSpec) =>
      String(objectSpec?.type || "").toLowerCase() === "point" &&
      (objectSpec.draggable === true || objectSpec.fixed === false)
  );
}

function mountStaticVisualizationWorkspaceCard(descriptor, card) {
  const boardHost = card?.querySelector("[data-visualization-board]");
  const controlsHost = card?.querySelector("[data-visualization-controls]");
  if (!descriptor || !card || !boardHost || !controlsHost) {
    return {
      visibleCount: 0,
      statusText: "稳定预览未能完成初始化",
    };
  }

  const renderResult =
    descriptor.kind === "geometry"
      ? renderGeometryPreviewSvg(descriptor.spec)
      : renderGraphPreviewSvg(descriptor.spec);

  boardHost.innerHTML = buildVisualizationThumbnail(descriptor.kind, descriptor.spec, {
    workspace: true,
  });
  controlsHost.innerHTML =
    '<div class="visual-card__hint">当前以稳定预览模式展示完整构型，避免交互引擎卡顿。</div>';

  runtime.visualizationBoards.set(descriptor.id, {
    kind: "static",
    node: card,
    board: null,
    sliderValues: {},
    spec: descriptor.spec,
  });

  return {
    visibleCount: renderResult.visibleCount,
    statusText:
      renderResult.visibleCount > 0
        ? "已展示完整几何构型，当前以稳定预览模式查看"
        : "已切换为稳定预览模式，但当前几何配置没有可见对象",
  };
}

function renderVisualizationThumbnail(kind, spec, options = {}) {
  return buildVisualizationThumbnail(kind, spec, options);
}

function renderArtifactWorkspaceCard(descriptor) {
  const { kind, id, spec } = descriptor;
  return [
    `<div class="visual-card visual-card--workspace visual-card--${kind}" data-visualization-card="${id}" data-visualization-kind="${kind}" data-visualization-phase="booting" data-visualization-spec="${escapeHtml(
      encodeDataAttribute(spec)
    )}">`,
    '<div class="visual-card__body">',
    '<div class="visual-card__workspace-stage">',
    '<div class="visual-card__workspace-shell" data-visualization-shell>',
    renderVisualizationThumbnail(kind, spec, {
      workspace: true,
      metaText: getVisualizationPreviewMetaText(kind, spec),
    }),
    `<p class="visual-card__workspace-shell-copy" data-visualization-shell-copy>${escapeHtml(
      getVisualizationWorkspacePhaseStatus(kind, "booting")
    )}</p>`,
    '<div class="visual-card__workspace-shell-actions">',
    '<button class="visual-card__action visual-card__action--primary" type="button" data-visualization-action="retry-board" hidden>重新加载图板</button>',
    "</div>",
    "</div>",
    '<div class="visual-card__workspace-live" data-visualization-live>',
    '<div class="visual-card__surface"><div class="visual-card__board" data-visualization-board></div></div>',
    '<div class="visual-card__controls" data-visualization-controls></div>',
    "</div>",
    "</div>",
    `<div class="visual-card__status" data-visualization-status>${escapeHtml(
      getVisualizationWorkspacePhaseStatus(kind, "booting")
    )}</div>`,
    "</div>",
    "</div>",
  ].join("");
}

function renderVisualizationCard(kind, rawCode, options = {}) {
  if (options.streaming) {
    return renderVisualizationPreview(kind, rawCode);
  }

  const parsed = parseVisualizationSpec(kind, rawCode);
  if (!parsed.ok) {
    return renderVisualizationFallback(kind, rawCode, parsed.error);
  }

  const cardId = `${kind}-${hashString(rawCode)}`;
  const title = getVisualizationTitle(kind, parsed.spec);
  const subtitle = getVisualizationSubtitle(kind, "stub");
  const summary = summarizeVisualizationSpec(kind, parsed.spec);
  const paletteKey = getArtifactPaletteKey(options.messageId, kind);
  const messageIdAttr = options.messageId
    ? ` data-message-id="${escapeHtml(options.messageId)}"`
    : "";
  const transitionClass =
    options.transitionPhase === "resolved" ? " visual-card--revealing" : "";
  const compactClass = options.compact ? " visual-card--compact" : "";
  const outlineClass = options.context === "outline" ? " visual-card--outline" : "";
  const stubMeta = options.compact
    ? "先看默认参数预览，完整交互会单独展开。"
    : kind === "graph"
      ? "消息流里保留默认参数预览，展开后才切换到完整交互图板。"
      : "消息流里保留默认参数预览，展开后才切换到完整动态几何图板。";

  return [
    `<div class="visual-card visual-card--stub visual-card--resolved visual-card--${kind}${transitionClass}${compactClass}${outlineClass}" data-artifact-palette="${escapeHtml(
      paletteKey
    )}" data-visualization-card="${cardId}" data-visualization-kind="${kind}" data-visualization-spec="${escapeHtml(
      encodeDataAttribute(parsed.spec)
    )}"${messageIdAttr}>`,
    '<div class="visual-card__header">',
    `<div class="visual-card__title-group"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(
      subtitle
    )}</span></div>`,
    '<div class="visual-card__actions">',
    '<span class="visual-card__badge visual-card__badge--success">已生成</span>',
    '<button class="visual-card__action visual-card__action--primary" type="button" data-visualization-action="open-artifact" title="展开查看" aria-label="展开查看">展开查看</button>',
    '<button class="visual-card__action" type="button" data-visualization-action="copy-spec" title="复制图形配置" aria-label="复制图形配置">复制配置</button>',
    '</div>',
    '</div>',
    '<div class="visual-card__body">',
    '<div class="visual-card__surface visual-card__surface--stub">',
    renderVisualizationThumbnail(kind, parsed.spec, {
      metaText: getVisualizationPreviewMetaText(kind, parsed.spec),
    }),
    "</div>",
    `<p class="visual-card__summary">${escapeHtml(summary)}</p>`,
    `<p class="visual-card__stub-meta">${escapeHtml(stubMeta)}</p>`,
    '</div>',
    '</div>',
  ].join("");
}

function renderArtifactJobCard(messageId, kind, job, options = {}) {
  const title = kind === "graph" ? "交互函数图" : "动态几何图";
  const isGenerating = job?.status === "generating";
  const paletteKey = getArtifactPaletteKey(messageId, kind);
  const transitionClass =
    !isGenerating && getArtifactTransition(messageId, kind) === "error"
      ? " visual-card--revealing"
      : "";
  const compactClass = options.compact ? " visual-card--compact" : "";
  const outlineClass = options.context === "outline" ? " visual-card--outline" : "";
  const subtitle = isGenerating
    ? options.compact
      ? kind === "graph"
        ? "正在整理关键函数图"
        : "正在整理关键几何图"
      : kind === "graph"
        ? "正在基于当前回答生成可打开的函数图配置"
        : "正在基于当前回答生成可打开的动态几何配置"
    : options.compact
      ? kind === "graph"
        ? "函数图暂未生成，可在这里重试"
        : "几何图暂未生成，可在这里重试"
      : kind === "graph"
        ? "函数图生成失败，可直接在当前消息中重试"
        : "动态几何生成失败，可直接在当前消息中重试";
  const badge = isGenerating ? "生成中" : "生成失败";
  const body = isGenerating
    ? renderArtifactJobPreview(kind)
    : `<p class="visual-card__summary">${escapeHtml(job?.error || "这次生成没有成功，点击下方按钮即可重试。")}</p>`;

  const actions = isGenerating
    ? ""
    : [
        '<div class="visual-card__actions">',
        `<button class="visual-card__action visual-card__action--primary" type="button" data-action="retry-artifact-job" data-message-id="${messageId}" data-artifact-kind="${kind}">重试生成</button>`,
        "</div>",
      ].join("");

  return [
    `<div class="visual-card visual-card--job visual-card--preview visual-card--${kind} ${isGenerating ? "visual-card--generating" : "visual-card--error"}${transitionClass}${compactClass}${outlineClass}" data-artifact-palette="${escapeHtml(
      paletteKey
    )}">`,
    '<div class="visual-card__header">',
    `<div class="visual-card__title-group visual-card__title-group--job"><strong>${title}</strong><span>${escapeHtml(subtitle)}</span></div>`,
    `<span class="visual-card__badge${isGenerating ? " visual-card__badge--generating" : " visual-card__badge--danger"}">${badge}</span>`,
    "</div>",
    '<div class="visual-card__body">',
    `<div class="visual-card__surface visual-card__surface--preview${isGenerating ? ` visual-card__surface--loading visual-card__surface--loading-${kind}` : ""}">`,
    body,
    "</div>",
    actions,
    "</div>",
    "</div>",
  ].join("");
}

function renderArtifactJobPreview(kind) {
  if (kind === "geometry") {
    return [
      '<div class="visual-card__preview-shell visual-card__preview-shell--geometry" aria-hidden="true">',
      '<div class="visual-card__preview-copy visual-card__preview-copy--geometry">',
      "<strong>动态几何关系正在苏醒</strong>",
      "<span>拖拽点、辅助线与角度标记会在这里预演联动关系。</span>",
      "</div>",
      '<svg class="visual-card__preview-scene visual-card__preview-scene--geometry" viewBox="0 0 640 220" role="presentation" focusable="false" aria-hidden="true">',
      '<line class="visual-card__preview-gridline" x1="96" y1="164" x2="544" y2="164" />',
      '<line class="visual-card__preview-gridline visual-card__preview-gridline--soft" x1="202" y1="164" x2="202" y2="74" />',
      '<line class="visual-card__preview-gridline visual-card__preview-gridline--soft" x1="438" y1="164" x2="438" y2="74" />',
      '<line class="visual-card__preview-geometry-base" x1="160" y1="164" x2="480" y2="164" />',
      '<line class="visual-card__preview-geometry-edge" x1="320" y1="74" x2="160" y2="164">',
      '<animate attributeName="x1" values="320;282;344;320" dur="6.2s" repeatCount="indefinite" />',
      '<animate attributeName="y1" values="74;104;112;74" dur="6.2s" repeatCount="indefinite" />',
      "</line>",
      '<line class="visual-card__preview-geometry-edge" x1="320" y1="74" x2="480" y2="164">',
      '<animate attributeName="x1" values="320;282;344;320" dur="6.2s" repeatCount="indefinite" />',
      '<animate attributeName="y1" values="74;104;112;74" dur="6.2s" repeatCount="indefinite" />',
      "</line>",
      '<line class="visual-card__preview-geometry-helper" x1="320" y1="74" x2="320" y2="164">',
      '<animate attributeName="x1" values="320;282;344;320" dur="6.2s" repeatCount="indefinite" />',
      '<animate attributeName="x2" values="320;282;344;320" dur="6.2s" repeatCount="indefinite" />',
      '<animate attributeName="y1" values="74;104;112;74" dur="6.2s" repeatCount="indefinite" />',
      "</line>",
      '<path class="visual-card__preview-geometry-angle" d="M 298 92 A 20 20 0 0 1 326 96">',
      '<animateTransform attributeName="transform" type="translate" values="0 0;-38 30;24 38;0 0" dur="6.2s" repeatCount="indefinite" />',
      "</path>",
      '<circle class="visual-card__preview-geometry-ring" cx="320" cy="74" r="18">',
      '<animate attributeName="cx" values="320;282;344;320" dur="6.2s" repeatCount="indefinite" />',
      '<animate attributeName="cy" values="74;104;112;74" dur="6.2s" repeatCount="indefinite" />',
      '<animate attributeName="r" values="18;19.5;17.5;18" dur="6.2s" repeatCount="indefinite" />',
      "</circle>",
      '<circle class="visual-card__preview-geometry-point visual-card__preview-geometry-point--a" cx="320" cy="74" r="7.5">',
      '<animate attributeName="cx" values="320;282;344;320" dur="6.2s" repeatCount="indefinite" />',
      '<animate attributeName="cy" values="74;104;112;74" dur="6.2s" repeatCount="indefinite" />',
      "</circle>",
      '<circle class="visual-card__preview-geometry-point" cx="160" cy="164" r="6" />',
      '<circle class="visual-card__preview-geometry-point" cx="480" cy="164" r="6" />',
      '<text class="visual-card__preview-geometry-label" x="336" y="64">A</text>',
      '<text class="visual-card__preview-geometry-label" x="146" y="186">B</text>',
      '<text class="visual-card__preview-geometry-label" x="486" y="186">C</text>',
      '<text class="visual-card__preview-geometry-metric" x="330" y="126">h</text>',
      "</svg>",
      "</div>",
    ].join("");
  }

  return [
    '<div class="visual-card__preview-shell visual-card__preview-shell--graph" aria-hidden="true">',
    '<div class="visual-card__preview-copy visual-card__preview-copy--graph">',
    "<strong>函数图正在成型</strong>",
    "<span>坐标轴、曲线与参数点会先在这里做一次轻量预演。</span>",
    "</div>",
    '<svg class="visual-card__preview-scene visual-card__preview-scene--graph" viewBox="0 0 640 220" role="presentation" focusable="false" aria-hidden="true">',
    '<line class="visual-card__preview-gridline visual-card__preview-gridline--soft" x1="120" y1="56" x2="120" y2="182" />',
    '<line class="visual-card__preview-gridline visual-card__preview-gridline--soft" x1="316" y1="56" x2="316" y2="182" />',
    '<line class="visual-card__preview-gridline visual-card__preview-gridline--soft" x1="510" y1="56" x2="510" y2="182" />',
    '<line class="visual-card__preview-gridline visual-card__preview-gridline--soft" x1="74" y1="88" x2="566" y2="88" />',
    '<line class="visual-card__preview-gridline visual-card__preview-gridline--soft" x1="74" y1="150" x2="566" y2="150" />',
    '<line class="visual-card__preview-graph-axis" x1="74" y1="166" x2="568" y2="166" />',
    '<line class="visual-card__preview-graph-axis" x1="122" y1="42" x2="122" y2="180" />',
    '<path class="visual-card__preview-graph-curve" d="M 84 156 C 142 150 176 104 236 92 C 292 80 344 146 412 132 C 468 122 516 86 562 72" />',
    '<line class="visual-card__preview-graph-guide" x1="176" y1="166" x2="176" y2="104">',
    '<animate attributeName="x1" values="176;248;362;468;176" dur="4.8s" repeatCount="indefinite" />',
    '<animate attributeName="x2" values="176;248;362;468;176" dur="4.8s" repeatCount="indefinite" />',
    '<animate attributeName="y2" values="104;92;146;96;104" dur="4.8s" repeatCount="indefinite" />',
    "</line>",
    '<circle class="visual-card__preview-graph-dot" cx="176" cy="104" r="7">',
    '<animate attributeName="cx" values="176;248;362;468;176" dur="4.8s" repeatCount="indefinite" />',
    '<animate attributeName="cy" values="104;92;146;96;104" dur="4.8s" repeatCount="indefinite" />',
    "</circle>",
    '<text class="visual-card__preview-graph-label" x="494" y="60">f(x)</text>',
    '<text class="visual-card__preview-graph-label visual-card__preview-graph-label--secondary" x="198" y="92">k</text>',
    "</svg>",
    "</div>",
  ].join("");
}

function buildArtifactDescriptorFromParsed(messageId, kind, parsed, rawCode) {
  if (!parsed?.ok || !parsed.spec) {
    return null;
  }

  return {
    id: `${kind}-${hashString(rawCode)}`,
    messageId: messageId || "",
    kind,
    title: getVisualizationTitle(kind, parsed.spec),
    subtitle: getVisualizationSubtitle(kind, "workspace"),
    summary: summarizeVisualizationSpec(kind, parsed.spec),
    language: kind,
    source: String(rawCode || "").trim(),
    copyPayload: JSON.stringify(parsed.spec, null, 2),
    groupId: getArtifactGroupId(messageId || ""),
    groupTitle: messageId ? "这条回复中的内容" : "当前消息中的内容",
    order: 0,
    payload: parsed.spec,
    spec: parsed.spec,
  };
}

function buildArtifactDescriptorFromMessageArtifact(message, artifact) {
  if (!message || !artifact) {
    return null;
  }

  const parsed = parseVisualizationSpec(artifact.kind, artifact.rawCode);
  if (!parsed.ok) {
    return null;
  }

  return {
    ...buildArtifactDescriptorFromParsed(message.id, artifact.kind, parsed, artifact.rawCode),
    groupTitle: getMessageArtifactGroupTitle(message),
  };
}

function renderTableHtmlFromToken(token) {
  if (!token || token.type !== "table") {
    return "";
  }

  const headerCells = Array.isArray(token.header)
    ? token.header.map((cell) => extractMarkedTableCellText(cell))
    : [];
  const rowCells = Array.isArray(token.rows)
    ? token.rows.map((row) => (Array.isArray(row) ? row : []).map((cell) => extractMarkedTableCellText(cell)))
    : [];

  if (!headerCells.length && !rowCells.length) {
    return "";
  }

  return [
    "<table>",
    headerCells.length
      ? `<thead><tr>${headerCells
          .map((cell) => `<th>${escapeHtml(cell)}</th>`)
          .join("")}</tr></thead>`
      : "",
    rowCells.length
      ? `<tbody>${rowCells
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`
          )
          .join("")}</tbody>`
      : "",
    "</table>",
  ].join("");
}

function renderTableArtifactToolbar(descriptor, messageId) {
  if (!descriptor?.id || !messageId) {
    return "";
  }

  return [
    '<div class="table-wrap__toolbar">',
    `<button class="table-wrap__action" type="button" data-action="open-artifact" data-message-id="${escapeHtml(
      messageId
    )}" data-artifact-id="${escapeHtml(
      descriptor.id
    )}" title="展开查看" aria-label="展开查看">展开查看</button>`,
    "</div>",
  ].join("");
}

function renderCodeBlock(rawCode, language, options = {}) {
  const openArtifactAction =
    options.artifactDescriptor?.id && options.messageId
      ? `<button class="code-block__action" type="button" data-action="open-artifact" data-message-id="${escapeHtml(
          options.messageId
        )}" data-artifact-id="${escapeHtml(
          options.artifactDescriptor.id
        )}" title="展开查看" aria-label="展开查看">展开查看</button>`
      : "";

  return [
    '<div class="code-block">',
    '<div class="code-block__header">',
    `<span>${escapeHtml(language || "text")}</span>`,
    '<div class="code-block__actions">',
    openArtifactAction,
    `<button class="message-action message-action--icon" type="button" data-action="copy-code" data-tooltip="复制代码" aria-label="复制代码" title="复制代码">${renderMessageActionIcon(
      "copy"
    )}</button>`,
    "</div>",
    "</div>",
    `<pre><code class="language-${escapeHtml(language || "text")}">${escapeHtml(
      rawCode || ""
    )}</code></pre>`,
    "</div>",
  ].join("");
}

function renderMarkdown(markdown, options = {}) {
  const source = normalizeMarkdownForRender(markdown);
  if (!source.trim()) {
    return "";
  }

  const { protectedSource, placeholders } = options.skipMath
    ? { protectedSource: source, placeholders: [] }
    : protectMathDelimiters(source);

  if (!window.marked?.parse) {
    return decorateRenderedMessageHtmlWithCitations(
      restoreMathDelimiters(
        sanitizeRenderedHtml(renderMarkdownFallback(protectedSource, options)),
        placeholders
      ),
      options.sources
    );
  }

  const renderer = new window.marked.Renderer();
  const artifactContext = options.artifactContext || null;
  renderer.code = function codeRenderer(code, infoString) {
    const token = typeof code === "object" && code ? code : null;
    const rawCode = token ? token.text || "" : code || "";
    const rawLang = token ? token.lang || "" : infoString || "";
    const language = String(rawLang).trim() || "text";
    const visualizationKind = extractVisualizationKind(language);

    if (visualizationKind) {
      return renderVisualizationCard(visualizationKind, rawCode, options);
    }

    return renderCodeBlock(rawCode, language, {
      messageId: options.messageId || "",
      artifactDescriptor: artifactContext?.takeNextRenderableArtifact("code") || null,
    });
  };
  renderer.table = function tableRenderer(header, body) {
    const token = typeof header === "object" && header ? header : null;
    let tableHtml = "";

    if (token) {
      tableHtml = renderTableHtmlFromToken(token);
    } else {
      tableHtml = [
        "<table>",
        `<thead>${header || ""}</thead>`,
        `<tbody>${body || ""}</tbody>`,
        "</table>",
      ].join("");
    }

    const descriptor = artifactContext?.takeNextRenderableArtifact("table") || null;
    return [
      '<div class="table-wrap">',
      renderTableArtifactToolbar(descriptor, options.messageId || ""),
      tableHtml,
      "</div>",
    ].join("");
  };
  renderer.link = function linkRenderer(href, title, text) {
    const token = typeof href === "object" && href ? href : null;
    const nextHref = token ? token.href || "" : href || "";
    const nextTitle = token ? token.title || "" : title || "";
    const nextText = token ? token.text || "" : text || "";
    const safeHref = escapeHtml(nextHref);
    const titleAttr = nextTitle ? ` title="${escapeHtml(nextTitle)}"` : "";
    return `<a href="${safeHref}" target="_blank" rel="noreferrer"${titleAttr}>${nextText}</a>`;
  };

  const html = window.marked.parse(protectedSource, {
    renderer,
    gfm: true,
    breaks: true,
    headerIds: false,
    mangle: false,
  });

  return decorateRenderedMessageHtmlWithCitations(
    restoreMathDelimiters(
      sanitizeRenderedHtml(
        String(html)
          .replace(/&lt;br\s*\/?&gt;/gi, "<br>")
      ),
      placeholders
    ),
    options.sources
  );
}

function scheduleVisualizationRetry() {
  if (runtime.visualizationRetryId) {
    return;
  }

  runtime.visualizationRetryId = window.setTimeout(() => {
    runtime.visualizationRetryId = null;
    syncArtifactWorkspace();
  }, 240);
}

function isVisualizationRuntimeReady() {
  return Boolean(window.JXG?.JSXGraph && window.math?.compile);
}

function getVisualizationState(cardId) {
  if (!runtime.visualizationCardState.has(cardId)) {
    runtime.visualizationCardState.set(cardId, {
      expanded: true,
      bbox: null,
      sliderValues: {},
      workspacePhase: "idle",
      workspaceError: "",
      workspaceMounting: false,
      workspaceMountToken: 0,
    });
  }

  return runtime.visualizationCardState.get(cardId);
}

function isVisualizationBoundingBoxReasonable(bbox, spec) {
  if (!Array.isArray(bbox) || bbox.length !== 4 || !spec?.viewport) {
    return false;
  }

  const numericBox = bbox.map((value) => Number(value));
  if (numericBox.some((value) => !Number.isFinite(value))) {
    return false;
  }

  const specWidth = Math.max(
    Math.abs(Number(spec.viewport.xmax) - Number(spec.viewport.xmin)) || 0,
    1
  );
  const specHeight = Math.max(
    Math.abs(Number(spec.viewport.ymax) - Number(spec.viewport.ymin)) || 0,
    1
  );
  const boxWidth = Math.abs(numericBox[2] - numericBox[0]);
  const boxHeight = Math.abs(numericBox[1] - numericBox[3]);
  const widthRatio = boxWidth / specWidth;
  const heightRatio = boxHeight / specHeight;

  if (!Number.isFinite(widthRatio) || !Number.isFinite(heightRatio)) {
    return false;
  }

  if (widthRatio > 24 || heightRatio > 24) {
    return false;
  }

  const specCenterX = (Number(spec.viewport.xmin) + Number(spec.viewport.xmax)) / 2;
  const specCenterY = (Number(spec.viewport.ymin) + Number(spec.viewport.ymax)) / 2;
  const boxCenterX = (numericBox[0] + numericBox[2]) / 2;
  const boxCenterY = (numericBox[1] + numericBox[3]) / 2;
  const driftX = Math.abs(boxCenterX - specCenterX);
  const driftY = Math.abs(boxCenterY - specCenterY);

  return driftX <= specWidth * 12 && driftY <= specHeight * 12;
}

function snapshotVisualizationState(cardId, entry) {
  const stateSnapshot = getVisualizationState(cardId);
  if (entry?.board?.getBoundingBox) {
    stateSnapshot.bbox = entry.board.getBoundingBox();
  }

  if (entry?.sliderValues) {
    stateSnapshot.sliderValues = { ...entry.sliderValues };
  }
}

function destroyVisualizationCard(cardId) {
  const entry = runtime.visualizationBoards.get(cardId);
  if (!entry) {
    return;
  }

  snapshotVisualizationState(cardId, entry);

  if (entry.board && window.JXG?.JSXGraph) {
    try {
      window.JXG.JSXGraph.freeBoard(entry.board);
    } catch (error) {
      // Ignore teardown errors from stale boards.
    }
  }

  runtime.visualizationBoards.delete(cardId);
}

function applyVisualizationWorkspacePhase(card, phase, detail = "") {
  if (!card) {
    return;
  }

  const kind = card.getAttribute("data-visualization-kind") || "graph";
  card.dataset.visualizationPhase = phase;
  const shellCopy = card.querySelector("[data-visualization-shell-copy]");
  if (shellCopy) {
    shellCopy.textContent = getVisualizationWorkspacePhaseStatus(kind, phase, detail);
  }

  const retryButton = card.querySelector('[data-visualization-action="retry-board"]');
  if (retryButton) {
    retryButton.hidden = phase !== "failed";
  }

  renderVisualizationStatus(
    card,
    getVisualizationWorkspacePhaseStatus(kind, phase, detail),
    phase === "failed" ? "error" : ""
  );
}

function waitForVisualizationMountReady(card, boardHost, cardId, timeout = 2800) {
  return new Promise((resolve, reject) => {
    const startedAt = performance.now();
    let stableFrames = 0;
    let lastWidth = 0;
    let lastHeight = 0;

    const tick = () => {
      const descriptor = state.artifactWorkspace.active;
      const isCurrentCard = state.artifactWorkspace.open && descriptor?.id === cardId;
      const workspaceElement = elements.artifactWorkspace;
      const panelVisible = Boolean(
        workspaceElement &&
          (workspaceElement.classList.contains("is-open") ||
            workspaceElement.classList.contains("panel--opening") ||
            workspaceElement.classList.contains("artifact-workspace--docked-open") ||
            (workspaceElement.classList.contains("artifact-workspace--docked") &&
              state.artifactWorkspace.open))
      );
      const width = Number(boardHost?.clientWidth || 0);
      const height = Number(boardHost?.clientHeight || 0);
      const sizeStable =
        Math.abs(width - lastWidth) <= 1 && Math.abs(height - lastHeight) <= 1;

      if (card?.isConnected && boardHost?.isConnected && isCurrentCard && panelVisible && width > 80 && height > 80) {
        stableFrames = sizeStable ? stableFrames + 1 : 0;
        if (stableFrames >= 3) {
          resolve({ width, height });
          return;
        }
      } else {
        stableFrames = 0;
      }

      lastWidth = width;
      lastHeight = height;

      if (performance.now() - startedAt > timeout) {
        reject(new Error("图板容器未稳定，暂时保留默认参数预览"));
        return;
      }

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  });
}

function waitForAnimationFrames(frameCount = 2) {
  return new Promise((resolve) => {
    let remaining = Math.max(Number(frameCount) || 0, 0);
    const step = () => {
      if (remaining <= 0) {
        resolve();
        return;
      }
      remaining -= 1;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

async function settleVisualizationWorkspaceFirstFrame(descriptor, card, mountToken) {
  if (!descriptor || !card) {
    return null;
  }

  let renderResult = null;
  for (let pass = 0; pass < 2; pass += 1) {
    await waitForAnimationFrames(2);
    if (
      getVisualizationState(descriptor.id).workspaceMountToken !== mountToken ||
      state.artifactWorkspace.active?.id !== descriptor.id
    ) {
      return renderResult;
    }

    const boardHost = card.querySelector("[data-visualization-board]");
    const entry = runtime.visualizationBoards.get(descriptor.id);
    if (!boardHost?.isConnected || !entry?.board) {
      break;
    }

    const width = Math.max(boardHost.clientWidth || 0, 1);
    const height = Math.max(boardHost.clientHeight || 0, 1);
    entry.board.resizeContainer(width, height, true);
    entry.board.fullUpdate?.();
    entry.board.update?.();

    if (entry.kind === "graph") {
      renderResult = refreshMountedGraphCard(descriptor.id);
    } else if (entry.kind === "geometry") {
      renderResult = refreshMountedGeometryCard(descriptor.id);
    }
  }

  return renderResult;
}

async function finalizeVisualizationWorkspaceReadyFrame(descriptor, card, mountToken) {
  if (!descriptor || !card) {
    return;
  }

  await waitForAnimationFrames(2);
  if (
    getVisualizationState(descriptor.id).workspaceMountToken !== mountToken ||
    state.artifactWorkspace.active?.id !== descriptor.id
  ) {
    return;
  }

  const boardHost = card.querySelector("[data-visualization-board]");
  const entry = runtime.visualizationBoards.get(descriptor.id);
  if (!boardHost?.isConnected || !entry?.board) {
    return;
  }

  const width = Math.max(boardHost.clientWidth || 0, 1);
  const height = Math.max(boardHost.clientHeight || 0, 1);
  entry.board.resizeContainer(width, height, true);
  entry.board.fullUpdate?.();
  entry.board.update?.();

  if (Array.isArray(entry.renderedObjects)) {
    entry.renderedObjects.forEach((object) => {
      try {
        object?.update?.();
      } catch (error) {
        // Ignore individual object update failures during post-ready stabilization.
      }
    });
  }
}

function createVisualizationBoard(element, spec, options = {}) {
  const cardId = element.closest("[data-visualization-card]")?.getAttribute("data-visualization-card");
  const boardElementId = `visual-board-${cardId || createId("visual")}`;
  element.id = boardElementId;
  element.classList.add("jxgbox");
  element.style.position = "relative";
  element.style.overflow = "hidden";
  element.style.touchAction = "none";

  const viewport = spec.viewport || {};
  const xmin = Number.isFinite(viewport.xmin) ? viewport.xmin : -10;
  const xmax = Number.isFinite(viewport.xmax) ? viewport.xmax : 10;
  const ymin = Number.isFinite(viewport.ymin) ? viewport.ymin : -10;
  const ymax = Number.isFinite(viewport.ymax) ? viewport.ymax : 10;

  const board = window.JXG.JSXGraph.initBoard(boardElementId, {
    boundingbox: [xmin, ymax, xmax, ymin],
    axis: options.axis ?? spec.axes?.visible !== false,
    showNavigation: false,
    showCopyright: false,
    keepaspectratio: false,
    pan: { enabled: true, needTwoFingers: false },
    zoom: { wheel: true, needShift: false, pinch: true },
  });

  const syncBoardSize = () => {
    try {
      const width = Math.max(element.clientWidth || 0, 1);
      const height = Math.max(element.clientHeight || 0, 1);
      board.resizeContainer(width, height, true);
      board.fullUpdate?.();
      board.update?.();
    } catch (error) {
      // Ignore transient resize errors during the first mount.
    }
  };

  requestAnimationFrame(() => requestAnimationFrame(syncBoardSize));
  return board;
}

function normalizeColor(value, fallback) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function readGraphSliderState(spec, cardState) {
  const nextState = {};
  (spec.sliders || []).forEach((slider) => {
    if (!slider || typeof slider.name !== "string") {
      return;
    }

    const fallbackValue = Number.isFinite(Number(slider.value)) ? Number(slider.value) : 0;
    const existingValue = cardState.sliderValues[slider.name];
    nextState[slider.name] = Number.isFinite(Number(existingValue))
      ? Number(existingValue)
      : fallbackValue;
  });
  return nextState;
}

function renderVisualizationStatus(card, text, kind = "") {
  const node = card.querySelector("[data-visualization-status]");
  if (!node) {
    return;
  }

  node.textContent = text;
  node.classList.toggle("is-error", kind === "error");
}

function attachVisualizationRenderableStyle(renderable, style = {}) {
  if (!renderable || typeof renderable !== "object") {
    return renderable;
  }
  renderable.__visualStyle = { ...style };
  applyVisualizationRenderableStyle(renderable);
  return renderable;
}

function applyVisualizationRenderableStyle(renderable) {
  const style = renderable?.__visualStyle;
  if (!style) {
    return;
  }

  const nodes = [
    renderable?.rendNode,
    renderable?.rendNodeStroke,
    renderable?.rendNodeFill,
  ].filter((node, index, collection) => node?.nodeType === 1 && collection.indexOf(node) === index);

  nodes.forEach((node) => {
    if (style.strokeColor) {
      node.setAttribute("stroke", style.strokeColor);
    }
    if (Number.isFinite(Number(style.strokeWidth))) {
      node.setAttribute("stroke-width", String(style.strokeWidth));
    }
    if (Number.isFinite(Number(style.strokeOpacity))) {
      node.setAttribute("stroke-opacity", String(style.strokeOpacity));
    }

    const currentFill = (node.getAttribute("fill") || "").toLowerCase();
    if (style.fillColor && currentFill !== "none") {
      node.setAttribute("fill", style.fillColor);
    }
    if (
      Number.isFinite(Number(style.fillOpacity)) &&
      currentFill !== "none" &&
      style.fillColor
    ) {
      node.setAttribute("fill-opacity", String(style.fillOpacity));
    }
  });

  const labelNode = renderable?.label?.rendNode;
  if (labelNode?.nodeType === 1 && style.labelColor) {
    labelNode.setAttribute("fill", style.labelColor);
  }
}

function createGraphEvaluationContext(spec, sliderValues) {
  const functionScope = {};
  const context = {
    sliderValues,
    scope(extra = {}) {
      return {
        ...functionScope,
        ...sliderValues,
        ...extra,
      };
    },
  };

  (spec.definitions || []).forEach((definition) => {
    if (!definition?.safeName || typeof definition.expr !== "string" || !definition.expr.trim()) {
      return;
    }

    const compiled = buildCompiledMathExpression(definition.expr);
    if (!compiled) {
      return;
    }

    functionScope[definition.safeName] = (...args) => {
      const argValue = args.length ? args[0] : undefined;
      return evaluateCompiledValue(compiled, context.scope({ [definition.argName || "x"]: argValue }));
    };
  });

  return context;
}

function evaluateGraphMathValue(expression, context, extra = {}) {
  if (typeof expression === "number") {
    return Number.isFinite(expression) ? expression : NaN;
  }

  if (typeof expression !== "string") {
    return NaN;
  }

  const compiled = buildCompiledMathExpression(expression);
  const directValue = evaluateCompiledValue(compiled, context.scope(extra));
  if (Number.isFinite(directValue)) {
    return directValue;
  }

  const latexLike = convertLatexToMath(expression, {
    functionNames: Object.keys(context.scope()),
  });
  if (!latexLike || latexLike === expression) {
    return NaN;
  }

  return evaluateCompiledValue(buildCompiledMathExpression(latexLike), context.scope(extra));
}

function evaluateGraphCoordinatePair(pair, context) {
  if (!Array.isArray(pair) || pair.length < 2) {
    return null;
  }

  const x = evaluateGraphMathValue(pair[0], context);
  const y = evaluateGraphMathValue(pair[1], context);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }

  return [x, y];
}

function inferConicCoefficientsFromEvaluator(evaluate) {
  const samples = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 0],
    [0, 2],
  ];
  const matrix = [];
  const vector = [];

  for (const [x, y] of samples) {
    const value = evaluate(x, y);
    if (!Number.isFinite(value)) {
      return null;
    }
    matrix.push([x * x, x * y, y * y, x, y, 1]);
    vector.push(value);
  }

  const solved = solveLinearSystem(matrix, vector);
  if (!solved || solved.some((value) => !Number.isFinite(value))) {
    return null;
  }

  const [a, b, c, d, e, f] = solved;
  return [a, c, f, b / 2, d / 2, e / 2];
}

function clearGraphRenderableObjects(entry) {
  if (!entry?.board) {
    return;
  }

  (entry.renderedObjects || []).forEach((object) => {
    try {
      entry.board.removeObject(object);
    } catch (error) {
      // Ignore stale JSXGraph objects during refresh.
    }
  });

  entry.renderedObjects = [];
  entry.pointElements = new Map();
}

function createHiddenAnchorPoint(board, coords) {
  return board.create("point", coords, {
    visible: false,
    withLabel: false,
    fixed: true,
    size: 0,
  });
}

function resolveGraphEndpoint(endpoint, context, pointElements) {
  if (!endpoint) {
    return null;
  }

  if (endpoint.ref) {
    return pointElements.get(endpoint.ref) || null;
  }

  if (Array.isArray(endpoint.coordinate)) {
    const coords = evaluateGraphCoordinatePair(endpoint.coordinate, context);
    return coords ? { coords } : null;
  }

  return null;
}

function refreshMountedGraphCard(cardId) {
  const entry = runtime.visualizationBoards.get(cardId);
  if (!entry?.board || entry.kind !== "graph") {
    return {
      visibleCount: 0,
      statusText: "图板还未完成初始化",
    };
  }

  const { board, spec, sliderValues, node } = entry;
  const context = createGraphEvaluationContext(spec, sliderValues);
  const palette = ["#2e7be9", "#d97706", "#16a34a", "#7c3aed", "#dc2626"];
  let visibleCount = 0;

  clearGraphRenderableObjects(entry);
  const pointElements = new Map();
  entry.pointElements = pointElements;

  (spec.drawables || [])
    .filter((drawable) => drawable?.kind === "point" && !drawable.hidden)
    .forEach((drawable, index) => {
      const coords = evaluateGraphCoordinatePair(drawable.coordinate, context);
      if (!coords) {
        return;
      }

      const jsxPoint = board.create("point", coords, {
        name: drawable.label || drawable.id || `P${index + 1}`,
        size: 4,
        fixed: !drawable.draggable,
        strokeColor: normalizeColor(drawable.color, palette[index % palette.length]),
        fillColor: normalizeColor(drawable.color, palette[index % palette.length]),
        strokeOpacity: 0.98,
        fillOpacity: 0.96,
      });
      attachVisualizationRenderableStyle(jsxPoint, {
        strokeColor: normalizeColor(drawable.color, palette[index % palette.length]),
        fillColor: normalizeColor(drawable.color, palette[index % palette.length]),
        strokeWidth: 2.4,
        strokeOpacity: 0.98,
        fillOpacity: 0.96,
        labelColor: normalizeColor(drawable.color, palette[index % palette.length]),
      });
      entry.renderedObjects.push(jsxPoint);
      pointElements.set(drawable.id, jsxPoint);
      visibleCount += 1;

      if (drawable.draggable && drawable.drag) {
        jsxPoint.on("up", () => {
          if (typeof drawable.drag.horizontal === "string") {
            const nextX = jsxPoint.X();
            sliderValues[drawable.drag.horizontal] = nextX;
            getVisualizationState(cardId).sliderValues[drawable.drag.horizontal] = nextX;
          }
          if (typeof drawable.drag.vertical === "string") {
            const nextY = jsxPoint.Y();
            sliderValues[drawable.drag.vertical] = nextY;
            getVisualizationState(cardId).sliderValues[drawable.drag.vertical] = nextY;
          }
          refreshMountedGraphCard(cardId);
        });
      }
    });

  (spec.drawables || [])
    .filter((drawable) => drawable?.kind !== "point" && !drawable.hidden)
    .forEach((drawable, index) => {
      const strokeColor = normalizeColor(drawable.color, palette[index % palette.length]);
      const strokeWidth = Number.isFinite(Number(drawable.lineWidth))
        ? Number(drawable.lineWidth)
        : drawable.kind === "function" || drawable.kind === "implicit"
          ? 3.6
          : 2.8;
      const dash = drawable.style === "dashed" ? 2 : 0;
      const label = drawable.label || drawable.id || "";

      try {
        if (drawable.kind === "line-through") {
          const first = resolveGraphEndpoint(drawable.endpoints?.[0], context, pointElements);
          const second = resolveGraphEndpoint(drawable.endpoints?.[1], context, pointElements);
          if (!first || !second) {
            return;
          }

          const anchorA = "coords" in first ? createHiddenAnchorPoint(board, first.coords) : first;
          const anchorB = "coords" in second ? createHiddenAnchorPoint(board, second.coords) : second;
          if ("coords" in first) {
            entry.renderedObjects.push(anchorA);
          }
          if ("coords" in second) {
            entry.renderedObjects.push(anchorB);
          }
          const line = board.create(drawable.lineType === "segment" ? "segment" : "line", [anchorA, anchorB], {
            strokeColor,
            strokeWidth,
            strokeOpacity: 0.92,
            highlightStrokeColor: strokeColor,
            highlightStrokeOpacity: 1,
            highlightStrokeWidth: Math.max(strokeWidth, 3.2),
            dash,
            name: label,
            withLabel: Boolean(label),
            ...(drawable.lineType === "ray"
              ? { straightFirst: false, straightLast: true }
              : drawable.lineType === "segment"
                ? { straightFirst: false, straightLast: false }
                : {}),
          });
          attachVisualizationRenderableStyle(line, {
            strokeColor,
            strokeWidth,
            strokeOpacity: 0.92,
            labelColor: strokeColor,
          });
          entry.renderedObjects.push(line);
          visibleCount += 1;
          return;
        }

        if (drawable.kind === "function") {
          const compiled = buildCompiledMathExpression(drawable.expr);
          if (!compiled) {
            return;
          }
          const [domainMin, domainMax] = Array.isArray(drawable.domain) ? drawable.domain : [];
          const args = [(x) => evaluateCompiledValue(compiled, context.scope({ x }))];
          if (Number.isFinite(domainMin) && Number.isFinite(domainMax)) {
            args.push(domainMin, domainMax);
          }
          const graph = board.create("functiongraph", args, {
            strokeColor,
            strokeWidth,
            strokeOpacity: 0.98,
            highlightStrokeColor: strokeColor,
            highlightStrokeOpacity: 1,
            highlightStrokeWidth: Math.max(strokeWidth, 4),
            dash,
            name: label,
            withLabel: Boolean(label),
          });
          attachVisualizationRenderableStyle(graph, {
            strokeColor,
            strokeWidth: Math.max(strokeWidth, 4),
            strokeOpacity: 0.98,
            labelColor: strokeColor,
          });
          entry.renderedObjects.push(graph);
          visibleCount += 1;
          return;
        }

        if (drawable.kind === "polyline") {
          const points = (Array.isArray(drawable.points) ? drawable.points : [])
            .map((point) => evaluateGraphCoordinatePair(point, context))
            .filter(Boolean);
          if (points.length < 2) {
            return;
          }

          const curve = board.create(
            "curve",
            [points.map((point) => point[0]), points.map((point) => point[1])],
            {
              strokeColor,
              strokeWidth,
              strokeOpacity: 0.96,
              highlightStrokeColor: strokeColor,
              highlightStrokeOpacity: 1,
              highlightStrokeWidth: Math.max(strokeWidth, 4),
              dash,
              name: label,
              withLabel: Boolean(label),
            }
          );
          attachVisualizationRenderableStyle(curve, {
            strokeColor,
            strokeWidth: Math.max(strokeWidth, 4),
            strokeOpacity: 0.96,
            labelColor: strokeColor,
          });
          entry.renderedObjects.push(curve);
          visibleCount += 1;
          return;
        }

        if (drawable.kind === "vertical-line") {
          const xValue = evaluateGraphMathValue(drawable.expr, context);
          if (!Number.isFinite(xValue)) {
            return;
          }
          const anchorA = createHiddenAnchorPoint(board, [xValue, spec.viewport?.ymin ?? -10]);
          const anchorB = createHiddenAnchorPoint(board, [xValue, spec.viewport?.ymax ?? 10]);
          entry.renderedObjects.push(anchorA, anchorB);
          const line = board.create("line", [anchorA, anchorB], {
            strokeColor,
            strokeWidth,
            strokeOpacity: 0.88,
            highlightStrokeColor: strokeColor,
            highlightStrokeOpacity: 0.96,
            highlightStrokeWidth: Math.max(strokeWidth, 3.2),
            dash,
            name: label,
            withLabel: Boolean(label),
          });
          attachVisualizationRenderableStyle(line, {
            strokeColor,
            strokeWidth,
            strokeOpacity: 0.88,
            labelColor: strokeColor,
          });
          entry.renderedObjects.push(line);
          visibleCount += 1;
          return;
        }

        if (drawable.kind === "implicit") {
          const evaluator = (x, y) => evaluateGraphMathValue(drawable.expr, context, { x, y });
          try {
            const curve = board.create("implicitcurve", [evaluator], {
              strokeColor,
              strokeWidth,
              strokeOpacity: 0.96,
              highlightStrokeColor: strokeColor,
              highlightStrokeOpacity: 1,
              highlightStrokeWidth: Math.max(strokeWidth, 4),
              dash,
              name: label,
              withLabel: Boolean(label),
              resolution_outer: 1,
              resolution_inner: 1,
              h_max: 0.08,
            });
            attachVisualizationRenderableStyle(curve, {
              strokeColor,
              strokeWidth: Math.max(strokeWidth, 4),
              strokeOpacity: 0.96,
              labelColor: strokeColor,
            });
            entry.renderedObjects.push(curve);
            visibleCount += 1;
            return;
          } catch (implicitError) {
            const coefficients = inferConicCoefficientsFromEvaluator(evaluator);
            if (!coefficients) {
              return;
            }
            const conic = board.create("conic", coefficients, {
              strokeColor,
              strokeWidth,
              strokeOpacity: 0.96,
              highlightStrokeColor: strokeColor,
              highlightStrokeOpacity: 1,
              highlightStrokeWidth: Math.max(strokeWidth, 4),
              dash,
              name: label,
              withLabel: Boolean(label),
            });
            attachVisualizationRenderableStyle(conic, {
              strokeColor,
              strokeWidth: Math.max(strokeWidth, 4),
              strokeOpacity: 0.96,
              labelColor: strokeColor,
            });
            entry.renderedObjects.push(conic);
            visibleCount += 1;
          }
        }
      } catch (error) {
        // Ignore one malformed drawable and continue rendering the rest.
      }
    });

  board.fullUpdate?.();
  board.update?.();
  entry.renderedObjects.forEach((object) => {
    applyVisualizationRenderableStyle(object);
  });
  const statusText = visibleCount
    ? `已绘制 ${visibleCount} 个可见图形对象${spec.sliders?.length ? "，可拖动滑块观察参数变化" : ""}`
    : "已识别图卡，但当前这组表达式仍有部分格式不受支持";
  renderVisualizationStatus(node, statusText);
  return {
    visibleCount,
    statusText,
  };
}

function mountGraphCard(card, cardId, spec) {
  const boardHost = card.querySelector("[data-visualization-board]");
  const controlsHost = card.querySelector("[data-visualization-controls]");
  if (!boardHost || !controlsHost) {
    return;
  }

  const cardState = getVisualizationState(cardId);
  const sliderValues = readGraphSliderState(spec, cardState);
  const board = createVisualizationBoard(boardHost, spec, { axis: true });

  if (spec.axes?.grid) {
    try {
      board.create("grid", []);
    } catch (error) {
      // Grid is optional; continue if unavailable.
    }
  }

  controlsHost.innerHTML = "";
  if (Array.isArray(spec.sliders) && spec.sliders.length) {
    const fragment = document.createDocumentFragment();
    spec.sliders.forEach((slider) => {
      if (!slider || typeof slider.name !== "string") {
        return;
      }

      const min = Number.isFinite(Number(slider.min)) ? Number(slider.min) : -10;
      const max = Number.isFinite(Number(slider.max)) ? Number(slider.max) : 10;
      const step = Number.isFinite(Number(slider.step)) ? Number(slider.step) : 0.1;
      const value = sliderValues[slider.name];
      const control = document.createElement("label");
      control.className = "visual-card__slider";
      control.innerHTML = [
        `<span class="visual-card__slider-name">${escapeHtml(slider.label || slider.name)}</span>`,
        `<input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-slider-name="${escapeHtml(
          slider.name
        )}" />`,
        `<span class="visual-card__slider-value" data-slider-value="${escapeHtml(
          slider.name
        )}">${Number(value).toFixed(step >= 1 ? 0 : 2)}</span>`,
      ].join("");

      const input = control.querySelector("input");
      const valueNode = control.querySelector("[data-slider-value]");
      input?.addEventListener("input", () => {
        const nextValue = Number(input.value);
        sliderValues[slider.name] = nextValue;
        cardState.sliderValues[slider.name] = nextValue;
        if (valueNode) {
          valueNode.textContent = Number(nextValue).toFixed(step >= 1 ? 0 : 2);
        }
        refreshMountedGraphCard(cardId);
      });

      fragment.appendChild(control);
    });
    controlsHost.appendChild(fragment);
  }

  if (isVisualizationBoundingBoxReasonable(cardState.bbox, spec)) {
    board.setBoundingBox(cardState.bbox, false);
  }

  runtime.visualizationBoards.set(cardId, {
    kind: "graph",
    node: card,
    board,
    sliderValues,
    spec,
    renderedObjects: [],
    pointElements: new Map(),
  });

  const renderResult = refreshMountedGraphCard(cardId);
  if (!renderResult?.visibleCount) {
    destroyVisualizationCard(cardId);
    throw new Error(renderResult?.statusText || "图板首帧绘制失败");
  }

  return renderResult;
}

function buildGeometryVisualProps(objectSpec, extra = {}) {
  const style = objectSpec.style || {};
  const shapeType = String(objectSpec.type || "").toLowerCase();
  const isPointLike = shapeType === "point";
  const isPolygonLike = shapeType === "polygon";
  const isCircleLike = shapeType === "circle";
  const allowFill = isPolygonLike || isCircleLike || isPointLike;
  const props = {
    strokeColor: normalizeColor(style.strokeColor, "#2e7be9"),
    fillColor: allowFill
      ? normalizeColor(style.fillColor, style.strokeColor || "#d5e4ff")
      : "transparent",
    visible: objectSpec.hidden !== true,
    ...extra,
  };

  if (Number.isFinite(Number(style.lineWidth))) {
    props.strokeWidth = Number(style.lineWidth);
  } else if (!Number.isFinite(Number(props.strokeWidth))) {
    props.strokeWidth = isPointLike ? 2.4 : isPolygonLike || isCircleLike ? 2.8 : 3;
  }

  if (style.lineStyle === "dashed" || (Array.isArray(style.lineDash) && style.lineDash.length)) {
    props.dash = 2;
  } else if (style.lineStyle === "dotted") {
    props.dash = 1;
  }

  if (!allowFill) {
    props.fillOpacity = 0;
    props.highlightFillOpacity = 0;
  } else if (!Number.isFinite(Number(props.fillOpacity))) {
    props.fillOpacity = isPointLike ? 1 : 0.18;
  }

  if (!Number.isFinite(Number(props.strokeOpacity))) {
    props.strokeOpacity = isPointLike ? 0.98 : 0.94;
  }

  if (objectSpec.label) {
    props.name = objectSpec.label;
    props.withLabel = true;
  }

  return props;
}

function classifyGeometryObjectForGraphRuntime(objectSpec) {
  const type = String(objectSpec?.type || "").toLowerCase();
  if (type === "slider" || objectSpec?.metaOnly) {
    return "meta";
  }
  if (type === "point" || type === "function") {
    return "convertible";
  }
  if ((type === "line" || type === "segment" || type === "ray") && getGeometryLinePointInputs(objectSpec).length >= 2) {
    return "convertible";
  }
  if ((type === "line" || type === "segment" || type === "ray") && objectSpec?.equation) {
    return "convertible";
  }
  if (type === "circle") {
    const center = normalizeGeometryCoordinatePair(objectSpec.center);
    const through = normalizeGeometryCoordinatePair(objectSpec.through);
    return center && (objectSpec.radius !== undefined || through) ? "convertible" : "native";
  }
  if (type === "ellipse") {
    const center = normalizeGeometryCoordinatePair(objectSpec.center || [objectSpec.x, objectSpec.y]);
    const hasA = objectSpec.a !== undefined || objectSpec.radiusX !== undefined || objectSpec.rx !== undefined;
    const hasB = objectSpec.b !== undefined || objectSpec.radiusY !== undefined || objectSpec.ry !== undefined;
    return center && hasA && hasB ? "convertible" : "native";
  }
  return "native";
}

function normalizeGeometryGraphEndpoint(endpoint) {
  if (typeof endpoint === "string") {
    return { ref: endpoint };
  }

  const coordinate = normalizeGeometryCoordinatePair(endpoint);
  return coordinate ? { coordinate } : null;
}

function buildGeometryGraphPolylinePoints(centerX, centerY, radiusX, radiusY, samples = 96) {
  const points = [];
  const total = Math.max(24, samples);
  for (let index = 0; index <= total; index += 1) {
    const theta = (Math.PI * 2 * index) / total;
    points.push([
      `(${centerX}) + ((${radiusX}) * cos(${theta}))`,
      `(${centerY}) + ((${radiusY}) * sin(${theta}))`,
    ]);
  }
  return points;
}

function normalizeGeometryObjectToGraphDrawable(objectSpec) {
  const type = String(objectSpec?.type || "").toLowerCase();
  if (type === "point") {
    return {
      kind: "point",
      id: objectSpec.id,
      label: objectSpec.label || objectSpec.id || "",
      color: objectSpec.style?.strokeColor,
      hidden: Boolean(objectSpec.hidden),
      draggable: Boolean(objectSpec.draggable),
      coordinate: objectSpec.coordinate || [objectSpec.x, objectSpec.y],
    };
  }

  if (type === "circle") {
    const center = normalizeGeometryCoordinatePair(objectSpec.center);
    if (!center) {
      return null;
    }

    const centerX = center[0];
    const centerY = center[1];
    let radiusExpression = "";
    if (objectSpec.radius !== undefined && objectSpec.radius !== null) {
      radiusExpression = `${objectSpec.radius}`;
    } else {
      const through = normalizeGeometryCoordinatePair(objectSpec.through);
      if (!through) {
        return null;
      }
      radiusExpression = `sqrt(((((${through[0]})-(${centerX}))^2) + (((${through[1]})-(${centerY}))^2)))`;
    }

    return {
      kind: "polyline",
      id: objectSpec.id,
      label: objectSpec.label || objectSpec.id || "",
      color: objectSpec.style?.strokeColor,
      hidden: Boolean(objectSpec.hidden),
      style: normalizeGraphLineStyle(objectSpec.style?.lineStyle),
      lineWidth: Number.isFinite(Number(objectSpec.style?.lineWidth))
        ? Number(objectSpec.style.lineWidth)
        : null,
      points: buildGeometryGraphPolylinePoints(centerX, centerY, radiusExpression, radiusExpression),
    };
  }

  if (type === "ellipse") {
    const center = normalizeGeometryCoordinatePair(objectSpec.center || [objectSpec.x, objectSpec.y]);
    if (!center) {
      return null;
    }

    const radiusX = objectSpec.a ?? objectSpec.radiusX ?? objectSpec.rx;
    const radiusY = objectSpec.b ?? objectSpec.radiusY ?? objectSpec.ry;
    if (radiusX === undefined || radiusY === undefined) {
      return null;
    }

    return {
      kind: "polyline",
      id: objectSpec.id,
      label: objectSpec.label || objectSpec.id || "",
      color: objectSpec.style?.strokeColor,
      hidden: Boolean(objectSpec.hidden),
      style: normalizeGraphLineStyle(objectSpec.style?.lineStyle),
      lineWidth: Number.isFinite(Number(objectSpec.style?.lineWidth))
        ? Number(objectSpec.style.lineWidth)
        : null,
      points: buildGeometryGraphPolylinePoints(center[0], center[1], radiusX, radiusY),
    };
  }

  if ((type === "line" || type === "segment" || type === "ray") && getGeometryLinePointInputs(objectSpec).length >= 2) {
    const endpoints = getGeometryLinePointInputs(objectSpec)
      .slice(0, 2)
      .map((endpoint) => normalizeGeometryGraphEndpoint(endpoint))
      .filter(Boolean);
    if (endpoints.length >= 2) {
      return {
        kind: "line-through",
        id: objectSpec.id,
        label: objectSpec.label || objectSpec.id || "",
        color: objectSpec.style?.strokeColor,
        hidden: Boolean(objectSpec.hidden),
        style: normalizeGraphLineStyle(objectSpec.style?.lineStyle),
        lineWidth: Number.isFinite(Number(objectSpec.style?.lineWidth))
          ? Number(objectSpec.style.lineWidth)
          : null,
        endpoints,
        lineType: type,
      };
    }
  }

  const rawExpression = type === "function"
    ? objectSpec.expression || objectSpec.expr || objectSpec.equation
    : objectSpec.equation;
  const normalizedExpression = normalizeGraphMathExpression(rawExpression, new Map());
  if (!normalizedExpression) {
    return null;
  }

  const explicitX = normalizedExpression.match(/^x\s*=\s*(.+)$/i);
  if (explicitX) {
    return {
      kind: "vertical-line",
      id: objectSpec.id,
      label: objectSpec.label || objectSpec.id || "",
      color: objectSpec.style?.strokeColor,
      hidden: Boolean(objectSpec.hidden),
      style: normalizeGraphLineStyle(objectSpec.style?.lineStyle),
      lineWidth: Number.isFinite(Number(objectSpec.style?.lineWidth)) ? Number(objectSpec.style.lineWidth) : null,
      expr: explicitX[1].trim(),
    };
  }

  const explicitY = normalizedExpression.match(/^y\s*=\s*(.+)$/i);
  const hasEquation = normalizedExpression.includes("=");
  return {
    kind: hasEquation && !explicitY ? "implicit" : "function",
    id: objectSpec.id,
    label: objectSpec.label || objectSpec.id || "",
    color: objectSpec.style?.strokeColor,
    hidden: Boolean(objectSpec.hidden),
    style: normalizeGraphLineStyle(objectSpec.style?.lineStyle),
    lineWidth: Number.isFinite(Number(objectSpec.style?.lineWidth)) ? Number(objectSpec.style.lineWidth) : null,
    expr: explicitY ? explicitY[1].trim() : hasEquation ? `(${normalizedExpression.split("=")[0].trim()})-(${normalizedExpression.split("=").slice(1).join("=").trim()})` : normalizedExpression,
  };
}

function shouldGeometryUseGraphRuntime(spec) {
  const objects = Array.isArray(spec?.objects) ? spec.objects : [];
  if (!objects.length) {
    return false;
  }

  let convertibleCount = 0;
  for (const objectSpec of objects) {
    const classification = classifyGeometryObjectForGraphRuntime(objectSpec);
    if (classification === "native") {
      return false;
    }
    if (classification === "convertible") {
      convertibleCount += 1;
    }
  }

  return convertibleCount > 0;
}

function convertGeometrySpecToGraphSpec(spec) {
  return {
    version: 1,
    title: spec.title || "交互函数图",
    viewport: spec.viewport,
    axes: spec.axes,
    sliders: Array.isArray(spec.sliders) ? spec.sliders : [],
    definitions: [],
    drawables: (Array.isArray(spec.objects) ? spec.objects : [])
      .filter((objectSpec) => classifyGeometryObjectForGraphRuntime(objectSpec) === "convertible")
      .map((objectSpec) => normalizeGeometryObjectToGraphDrawable(objectSpec))
      .filter(Boolean),
  };
}

function evaluateGeometryCoordinatePair(pair, sliderValues) {
  const normalized = normalizeGeometryCoordinatePair(pair);
  if (!normalized) {
    return null;
  }

  const scope = createEvaluationScope(sliderValues);
  const x = evaluateMathValue(normalized[0], scope);
  const y = evaluateMathValue(normalized[1], scope);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }

  return [x, y];
}

function resolveGeometryPointInput(board, input, objectMap, tempPoints, sliderValues) {
  if (typeof input === "string") {
    return objectMap.get(input) || null;
  }

  const coordinate = evaluateGeometryCoordinatePair(input, sliderValues);
  if (!coordinate) {
    return null;
  }

  const key = JSON.stringify(coordinate);
  if (tempPoints.has(key)) {
    return tempPoints.get(key);
  }

  const point = board.create("point", coordinate, {
    visible: false,
    withLabel: false,
    fixed: true,
    size: 1,
    strokeOpacity: 0,
    fillOpacity: 0,
  });
  tempPoints.set(key, point);
  return point;
}

function createGeometryObject(board, objectSpec, objectMap, sliderValues, tempPoints) {
  if (objectSpec.metaOnly) {
    return null;
  }

  if (objectSpec.type === "point") {
    const coordinate = evaluateGeometryCoordinatePair(objectSpec.coordinate || [objectSpec.x, objectSpec.y], sliderValues);
    if (!coordinate) {
      throw new Error(`点 ${objectSpec.id || ""} 缺少有效坐标`);
    }

    const point = board.create("point", coordinate, buildGeometryVisualProps(objectSpec, {
      fixed: objectSpec.fixed === true || objectSpec.draggable === false,
      size: Number.isFinite(Number(objectSpec.style?.radius)) ? Number(objectSpec.style.radius) : 3,
    }));

    if (objectSpec.lockX || objectSpec.lockY) {
      const lockedX = point.X();
      const lockedY = point.Y();
      point.on("drag", () => {
        const nextX = objectSpec.lockX ? lockedX : point.X();
        const nextY = objectSpec.lockY ? lockedY : point.Y();
        point.moveTo([nextX, nextY], 0);
      });
    }

    return point;
  }

  if (objectSpec.type === "segment" || objectSpec.type === "line" || objectSpec.type === "ray") {
    if (objectSpec.equation) {
      const parsed = classifyGraphExpression(objectSpec.equation);
      if (parsed.kind === "vertical-line") {
        const x = evaluateMathValue(parsed.expr, createEvaluationScope(sliderValues));
        if (Number.isFinite(x)) {
          const p1 = resolveGeometryPointInput(board, [x, 0], objectMap, tempPoints, sliderValues);
          const p2 = resolveGeometryPointInput(board, [x, 1], objectMap, tempPoints, sliderValues);
          return board.create("line", [p1, p2], buildGeometryVisualProps(objectSpec));
        }
      }
      if (parsed.kind === "function") {
        const expression = normalizeGraphMathExpression(parsed.expr, new Map());
        return board.create("functiongraph", [
          (x) => evaluateMathValue(expression, createEvaluationScope(sliderValues, { x })),
        ], buildGeometryVisualProps(objectSpec));
      }
    }

    if (objectSpec.direction && objectSpec.through) {
      const throughValue = Array.isArray(objectSpec.through) && objectSpec.through.length === 1
        ? objectSpec.through[0]
        : objectSpec.through;
      const anchor = resolveGeometryPointInput(board, throughValue, objectMap, tempPoints, sliderValues);
      const direction = evaluateGeometryCoordinatePair(objectSpec.direction, sliderValues);
      if (anchor && direction) {
        const target = board.create("point", [
          () => anchor.X() + direction[0],
          () => anchor.Y() + direction[1],
        ], {
          visible: false,
          withLabel: false,
          fixed: true,
          size: 1,
          strokeOpacity: 0,
          fillOpacity: 0,
        });
        return board.create(
          "line",
          [anchor, target],
          buildGeometryVisualProps(objectSpec, objectSpec.type === "ray"
            ? { straightFirst: false, straightLast: true }
            : objectSpec.type === "segment"
              ? { straightFirst: false, straightLast: false }
              : {})
        );
      }
    }

    const points = getGeometryLinePointInputs(objectSpec)
      .map((item) => resolveGeometryPointInput(board, item, objectMap, tempPoints, sliderValues))
      .filter(Boolean);
    if (points.length >= 2) {
      return board.create(
        objectSpec.type === "segment" ? "segment" : "line",
        points.slice(0, 2),
        buildGeometryVisualProps(objectSpec, objectSpec.type === "ray"
          ? { straightFirst: false, straightLast: true }
          : objectSpec.type === "segment"
            ? { straightFirst: false, straightLast: false }
            : {})
      );
    }
  }

  if (objectSpec.type === "ellipse") {
    const center = resolveGeometryPointInput(
      board,
      objectSpec.center || [objectSpec.x, objectSpec.y],
      objectMap,
      tempPoints,
      sliderValues
    );
    const a = evaluateMathValue(
      objectSpec.a ?? objectSpec.radiusX ?? objectSpec.rx,
      createEvaluationScope(sliderValues)
    );
    const b = evaluateMathValue(
      objectSpec.b ?? objectSpec.radiusY ?? objectSpec.ry,
      createEvaluationScope(sliderValues)
    );
    if (!center || !Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
      throw new Error(`椭圆 ${objectSpec.id || ""} 缺少有效参数`);
    }
    return board.create(
      "curve",
      [
        (t) => center.X() + a * Math.cos(t),
        (t) => center.Y() + b * Math.sin(t),
        0,
        Math.PI * 2,
      ],
      buildGeometryVisualProps(objectSpec, {
        fillOpacity: 0,
      })
    );
  }

  if (objectSpec.type === "parallel") {
    const line = objectMap.get(objectSpec.line);
    const point = resolveGeometryPointInput(board, objectSpec.point, objectMap, tempPoints, sliderValues);
    if (line && point) {
      return board.create("parallel", [line, point], buildGeometryVisualProps(objectSpec));
    }
  }

  if (objectSpec.type === "circle") {
    const center = resolveGeometryPointInput(board, objectSpec.center, objectMap, tempPoints, sliderValues);
    if (!center) {
      throw new Error(`圆 ${objectSpec.id || ""} 缺少有效圆心`);
    }

    if (objectSpec.radius !== undefined && objectSpec.radius !== null) {
      const radius = evaluateMathValue(objectSpec.radius, createEvaluationScope(sliderValues));
      if (Number.isFinite(radius)) {
        return board.create("circle", [center, radius], buildGeometryVisualProps(objectSpec));
      }
    }

    const through = resolveGeometryPointInput(board, objectSpec.through, objectMap, tempPoints, sliderValues);
    if (through) {
      return board.create("circle", [center, through], buildGeometryVisualProps(objectSpec));
    }
  }

  if (objectSpec.type === "polygon") {
    const points = (Array.isArray(objectSpec.points) ? objectSpec.points : [])
      .map((item) => resolveGeometryPointInput(board, item, objectMap, tempPoints, sliderValues))
      .filter(Boolean);
    if (points.length >= 3) {
      return board.create("polygon", points, {
        ...buildGeometryVisualProps(objectSpec, {
          fillColor: normalizeColor(objectSpec.style?.fillColor, "rgba(59, 130, 246, 0.12)"),
          fillOpacity: Number.isFinite(Number(objectSpec.fillOpacity)) ? Number(objectSpec.fillOpacity) : 0.18,
        }),
      });
    }
  }

  if (objectSpec.type === "text") {
    const position = evaluateGeometryCoordinatePair(objectSpec.at, sliderValues) || [0, 0];
    return board.create("text", [position[0], position[1], String(objectSpec.value || "")], buildGeometryVisualProps(objectSpec));
  }

  if (objectSpec.type === "conic") {
    if (Array.isArray(objectSpec.coefficients) && objectSpec.coefficients.length === 6) {
      return board.create("conic", objectSpec.coefficients.map(Number), buildGeometryVisualProps(objectSpec));
    }

    if (Array.isArray(objectSpec.points) && objectSpec.points.length >= 5) {
      const points = objectSpec.points
        .slice(0, 5)
        .map((item) => resolveGeometryPointInput(board, item, objectMap, tempPoints, sliderValues))
        .filter(Boolean);
      if (points.length >= 5) {
        return board.create("conic", points, buildGeometryVisualProps(objectSpec));
      }
    }

    if (objectSpec.equation) {
      const classified = classifyGraphExpression(objectSpec.equation);
      if (classified.kind === "implicit") {
        const coefficients = inferConicCoefficients(classified.expr, sliderValues);
        if (coefficients) {
          return board.create("conic", coefficients, buildGeometryVisualProps(objectSpec));
        }
      }
    }
  }

  if (objectSpec.type === "parabola") {
    const focus = resolveGeometryPointInput(board, objectSpec.focus, objectMap, tempPoints, sliderValues);
    const directrix = objectMap.get(objectSpec.directrix);
    if (focus && directrix) {
      return board.create("parabola", [focus, directrix], buildGeometryVisualProps(objectSpec));
    }
  }

  if (objectSpec.type === "function") {
    const expression = normalizeGraphMathExpression(objectSpec.expression || objectSpec.expr || objectSpec.equation, new Map());
    if (expression) {
      return board.create("functiongraph", [
        (x) => evaluateMathValue(expression, createEvaluationScope(sliderValues, { x })),
      ], buildGeometryVisualProps(objectSpec));
    }
  }

  return null;
}

function refreshMountedGeometryCard(cardId) {
  const entry = runtime.visualizationBoards.get(cardId);
  if (!entry || entry.kind !== "geometry" || !entry.node?.isConnected) {
    return {
      visibleCount: 0,
      statusText: "图板还未完成初始化",
    };
  }

  const sliderValues = { ...entry.sliderValues };
  const spec = entry.spec;
  const node = entry.node;
  destroyVisualizationCard(cardId);
  const stateSnapshot = getVisualizationState(cardId);
  stateSnapshot.sliderValues = { ...sliderValues };
  return mountGeometryCard(node, cardId, spec);
}

function mountGeometryCard(card, cardId, spec) {
  const boardHost = card.querySelector("[data-visualization-board]");
  const controlsHost = card.querySelector("[data-visualization-controls]");
  if (!boardHost || !controlsHost) {
    return;
  }

  const cardState = getVisualizationState(cardId);
  const board = createVisualizationBoard(boardHost, spec, { axis: true });
  if (spec.axes?.grid) {
    try {
      board.create("grid", []);
    } catch (error) {
      // Ignore optional grid failures.
    }
  }

  const sliderValues = readGraphSliderState(spec, cardState);
  const objectMap = new Map();
  const tempPoints = new Map();
  const pendingObjects = Array.isArray(spec.objects) ? [...spec.objects] : [];
  let visibleCount = 0;
  let safety = pendingObjects.length + 4;

  while (pendingObjects.length && safety > 0) {
    safety -= 1;
    const nextRound = [];
    let progress = false;

    pendingObjects.forEach((objectSpec) => {
      if (!objectSpec || typeof objectSpec !== "object") {
        return;
      }

      const dependencies = collectGeometryObjectReferenceIds(objectSpec);
      const ready = dependencies.filter(Boolean).every((id) => objectMap.has(id));

      if (!ready) {
        nextRound.push(objectSpec);
        return;
      }

      const element = createGeometryObject(board, objectSpec, objectMap, sliderValues, tempPoints);
      if (objectSpec.id && element) {
        objectMap.set(objectSpec.id, element);
      }
      if (element) {
        visibleCount += 1;
      }
      progress = true;
    });

    if (!progress && nextRound.length) {
      throw new Error("几何配置中存在无法解析的对象引用");
    }

    pendingObjects.length = 0;
    pendingObjects.push(...nextRound);
  }

  if ((spec.sliders || []).length) {
    const fragment = document.createDocumentFragment();
    spec.sliders.forEach((slider) => {
      const min = Number.isFinite(Number(slider.min)) ? Number(slider.min) : -10;
      const max = Number.isFinite(Number(slider.max)) ? Number(slider.max) : 10;
      const step = Number.isFinite(Number(slider.step)) ? Number(slider.step) : 0.1;
      const value = sliderValues[slider.name];
      const control = document.createElement("label");
      control.className = "visual-card__slider";
      control.innerHTML = [
        `<span class="visual-card__slider-name">${escapeHtml(slider.label || slider.name)}</span>`,
        `<input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-slider-name="${escapeHtml(
          slider.name
        )}" />`,
        `<span class="visual-card__slider-value" data-slider-value="${escapeHtml(
          slider.name
        )}">${Number(value).toFixed(step >= 1 ? 0 : 2)}</span>`,
      ].join("");

      const input = control.querySelector("input");
      const valueNode = control.querySelector("[data-slider-value]");
      input?.addEventListener("input", () => {
        const nextValue = Number(input.value);
        sliderValues[slider.name] = nextValue;
        cardState.sliderValues[slider.name] = nextValue;
        if (valueNode) {
          valueNode.textContent = Number(nextValue).toFixed(step >= 1 ? 0 : 2);
        }
        try {
          refreshMountedGeometryCard(cardId);
        } catch (error) {
          renderVisualizationStatus(
            card,
            error instanceof Error ? error.message : "图板刷新失败",
            "error"
          );
        }
      });

      fragment.appendChild(control);
    });
    controlsHost.innerHTML = "";
    controlsHost.appendChild(fragment);
  } else {
    controlsHost.innerHTML =
      '<div class="visual-card__hint">拖动基础点可实时观察图形关系与结论变化。</div>';
  }

  if (isVisualizationBoundingBoxReasonable(cardState.bbox, spec)) {
    board.setBoundingBox(cardState.bbox, false);
  }

  const statusText = visibleCount
    ? "已加载动态几何图，可拖拽点位与缩放视图"
    : "几何图首帧未绘制出可见对象";
  renderVisualizationStatus(card, statusText);

  runtime.visualizationBoards.set(cardId, {
    kind: "geometry",
    node: card,
    board,
    sliderValues,
    spec,
  });

  if (!visibleCount) {
    destroyVisualizationCard(cardId);
    throw new Error(statusText);
  }

  return {
    visibleCount,
    statusText,
  };
}

function applyVisualizationExpandedState(card, expanded) {
  card.classList.toggle("visual-card--collapsed", !expanded);
  const toggleButton = card.querySelector('[data-visualization-action="toggle"]');
  if (toggleButton) {
    toggleButton.textContent = expanded ? "收起" : "展开";
  }
}

function syncVisualizationCards() {
  const cards = Array.from(document.querySelectorAll("[data-visualization-card]")).filter(
    (card) => !card.classList.contains("visual-card--workspace")
  );

  runtime.visualizationBoards.forEach((entry, cardId) => {
    if (
      cardId !== runtime.activeArtifactCardId &&
      !cards.some((card) => card.getAttribute("data-visualization-card") === cardId)
    ) {
      destroyVisualizationCard(cardId);
    }
  });

  if (!cards.length) {
    return;
  }

  if (!isVisualizationRuntimeReady()) {
    scheduleVisualizationRetry();
    return;
  }

  cards.forEach((card) => {
    const cardId = card.getAttribute("data-visualization-card");
    const kind = card.getAttribute("data-visualization-kind");
    const encodedSpec = card.getAttribute("data-visualization-spec");
    if (!cardId || !kind || !encodedSpec) {
      return;
    }

    const stateSnapshot = getVisualizationState(cardId);
    applyVisualizationExpandedState(card, stateSnapshot.expanded !== false);

    const existing = runtime.visualizationBoards.get(cardId);
    if (existing?.node === card && existing.node.isConnected) {
      return;
    }

    destroyVisualizationCard(cardId);

    try {
      const spec = decodeDataAttribute(encodedSpec);
      if (kind === "graph") {
        mountGraphCard(card, cardId, spec);
      } else if (kind === "geometry") {
        mountGeometryCard(card, cardId, spec);
      }
    } catch (error) {
      renderVisualizationStatus(
        card,
        error instanceof Error ? error.message : "图形渲染失败",
        "error"
      );
    }
  });
}

function formatSvgNumber(value) {
  const rounded = Math.round(Number(value) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function buildPixelRectGroup(cells, options = {}) {
  const size = Number(options.size ?? 1.74);
  const rx = Number(options.rx ?? 0.28);
  const offset = Number(options.offset ?? 0.13);

  return [
    "<g>",
    ...cells.map((cell) => {
      const [x, y, width = size, height = size] = cell;
      const xPos = Number(x) + offset;
      const yPos = Number(y) + offset;
      const rectRx = Math.min(rx, Number(width) / 3, Number(height) / 3);
      return `<rect x="${formatSvgNumber(xPos)}" y="${formatSvgNumber(yPos)}" width="${formatSvgNumber(
        width
      )}" height="${formatSvgNumber(height)}" rx="${formatSvgNumber(rectRx)}"></rect>`;
    }),
    "</g>",
  ].join("");
}

function buildRoundedRectPath(x, y, width, height, radius) {
  const right = Number(x) + Number(width);
  const bottom = Number(y) + Number(height);
  const innerRight = right - Number(radius);
  const innerBottom = bottom - Number(radius);
  const innerLeft = Number(x) + Number(radius);
  const innerTop = Number(y) + Number(radius);

  return [
    `M${formatSvgNumber(innerLeft)} ${formatSvgNumber(y)}`,
    `H${formatSvgNumber(innerRight)}`,
    `A${formatSvgNumber(radius)} ${formatSvgNumber(radius)} 0 0 1 ${formatSvgNumber(right)} ${formatSvgNumber(
      innerTop
    )}`,
    `V${formatSvgNumber(innerBottom)}`,
    `A${formatSvgNumber(radius)} ${formatSvgNumber(radius)} 0 0 1 ${formatSvgNumber(innerRight)} ${formatSvgNumber(
      bottom
    )}`,
    `H${formatSvgNumber(innerLeft)}`,
    `A${formatSvgNumber(radius)} ${formatSvgNumber(radius)} 0 0 1 ${formatSvgNumber(x)} ${formatSvgNumber(
      innerBottom
    )}`,
    `V${formatSvgNumber(innerTop)}`,
    `A${formatSvgNumber(radius)} ${formatSvgNumber(radius)} 0 0 1 ${formatSvgNumber(innerLeft)} ${formatSvgNumber(y)}`,
    "Z",
  ].join(" ");
}

const COPY_ICON_IDLE_PARTS = [
  {
    className: "icon-part--rear",
    markup:
      '<path d="M14.55 7.15V6.15A2.15 2.15 0 0 0 12.4 4H8.05A2.15 2.15 0 0 0 5.9 6.15v7.55a2.15 2.15 0 0 0 2.15 2.15h1.05"></path>',
  },
  {
    className: "icon-part--front",
    markup: '<rect x="9.35" y="8.45" width="8.95" height="10.95" rx="2.1"></rect>',
  },
];

const COPY_ICON_STORY_A_PARTS = [
  {
    className: "icon-part--copy-segment icon-part--copy-a-front",
    attributes: 'pathLength="1"',
    markup: `<path d="${buildRoundedRectPath(6.1, 5.2, 8.7, 10.9, 2.05)}"></path>`,
  },
  {
    className: "icon-part--copy-segment icon-part--copy-a-back",
    attributes: 'pathLength="1"',
    markup:
      '<path d="M13.1 8.1H15.85A2.05 2.05 0 0 1 17.9 10.15V16.95A2.05 2.05 0 0 1 15.85 19H11.25A2.05 2.05 0 0 1 9.2 16.95V16.25"></path>',
  },
];

const COPY_ICON_STORY_B_PARTS = [
  {
    className: "icon-part--copy-segment icon-part--copy-b-front",
    attributes: 'pathLength="1"',
    markup: `<path d="${buildRoundedRectPath(9.2, 8.1, 8.7, 10.9, 2.05)}"></path>`,
  },
  {
    className: "icon-part--copy-segment icon-part--copy-b-back",
    attributes: 'pathLength="1"',
    markup:
      '<path d="M10.15 5.2H12.75A2.05 2.05 0 0 1 14.8 7.25V15.95A2.05 2.05 0 0 1 12.75 18H8.15A2.05 2.05 0 0 1 6.1 15.95V10.55"></path>',
  },
];

const FAVORITE_ICON_STANDARD_PATH =
  "M12 4.4 13.94 9.33 19.23 9.65 15.14 13.02 16.47 18.15 12 15.3 7.53 18.15 8.86 13.02 4.77 9.65 10.06 9.33Z";

const FAVORITE_ICON_STANDARD_PARTS = [
  {
    className: "icon-part--favorite-star",
    markup: `<path d="${FAVORITE_ICON_STANDARD_PATH}"></path>`,
  },
];

const REGENERATE_ICON_PARTS = [
  {
    className: "icon-part--arc icon-part--arc-bottom",
    attributes: 'pathLength="1"',
    markup: '<path d="M5.25 13.8a7.1 7.1 0 0 0 12.15 3.55"></path>',
  },
  {
    className: "icon-part--arrow icon-part--arrow-bottom",
    attributes: 'pathLength="1"',
    markup: '<path d="m17.45 20.05 2-2.3-2.95-.18"></path>',
  },
  {
    className: "icon-part--arc icon-part--arc-top",
    attributes: 'pathLength="1"',
    markup: '<path d="M18.75 10.2a7.1 7.1 0 0 0-12.15-3.55"></path>',
  },
  {
    className: "icon-part--arrow icon-part--arrow-top",
    attributes: 'pathLength="1"',
    markup: '<path d="m6.55 3.95-2 2.3 2.95.18"></path>',
  },
];

const REGENERATE_ICON_SPIN_PARTS = [
  {
    className: "icon-part--arc icon-part--arc-bottom",
    markup: '<path d="M5.25 13.8a7.1 7.1 0 0 0 12.15 3.55"></path>',
  },
  {
    className: "icon-part--arrow icon-part--arrow-bottom",
    markup: '<path d="m17.45 20.05 2-2.3-2.95-.18"></path>',
  },
];

const MESSAGE_ACTION_ICON_REGISTRY = {
  copy: {
    strokeWidth: 1.86,
    animationProfile: "copy-story",
    layers: [
      {
        className: "icon-layer--copy-idle",
        stroke: "currentColor",
        fill: "none",
        parts: COPY_ICON_IDLE_PARTS,
      },
      {
        className: "icon-layer--copy-blur-a",
        stroke: "currentColor",
        fill: "none",
        parts: COPY_ICON_STORY_A_PARTS,
      },
      {
        className: "icon-layer--copy-crisp-a",
        stroke: "currentColor",
        fill: "none",
        parts: COPY_ICON_STORY_A_PARTS,
      },
      {
        className: "icon-layer--copy-crisp-b",
        stroke: "currentColor",
        fill: "none",
        parts: COPY_ICON_STORY_B_PARTS,
      },
    ],
  },
  regenerate: {
    strokeWidth: 1.85,
    animationProfile: "regenerate-story",
    layers: [
      {
        className: "icon-layer--regenerate-idle",
        stroke: "currentColor",
        fill: "none",
        parts: REGENERATE_ICON_PARTS,
      },
      {
        className: "icon-layer--regenerate-crisp",
        stroke: "currentColor",
        fill: "none",
        parts: REGENERATE_ICON_PARTS,
      },
      {
        className: "icon-layer--regenerate-spin",
        stroke: "currentColor",
        fill: "none",
        parts: REGENERATE_ICON_SPIN_PARTS,
      },
    ],
  },
  followup: {
    strokeWidth: 1.82,
    pixelGrid: 2,
    parts: [
      {
        className: "icon-part--bubble",
        markup:
          '<path d="M6.15 9.1V7.2A2.2 2.2 0 0 1 8.35 5h8.55a2.2 2.2 0 0 1 2.2 2.2v6.15a2.2 2.2 0 0 1-2.2 2.2H12.9l-3.75 3v-3H8.35a2.2 2.2 0 0 1-2.2-2.2v-.75"></path>',
      },
      {
        className: "icon-part--plus icon-part--plus-horizontal",
        markup: '<path d="M8.2 9.2h6.1"></path>',
      },
      {
        className: "icon-part--plus icon-part--plus-vertical",
        markup: '<path d="M11.25 6.15v6.1"></path>',
      },
    ],
    pixelParts: [
      {
        className: "icon-pixel-part icon-pixel-part--bubble",
        markup: buildPixelRectGroup([
          [8, 8],
          [10, 6],
          [12, 6],
          [14, 6],
          [16, 8],
          [16, 10],
          [16, 12],
          [14, 14],
          [12, 14],
          [10, 14],
          [10, 16],
          [8, 14],
          [8, 12],
          [8, 10],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--plus-h",
        markup: buildPixelRectGroup([
          [10, 10],
          [12, 10],
          [14, 10],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--plus-v",
        markup: buildPixelRectGroup([
          [12, 8],
          [12, 10],
          [12, 12],
        ]),
      },
    ],
  },
  summary: {
    strokeWidth: 1.82,
    pixelGrid: 2,
    parts: [
      {
        className: "icon-part--sheet",
        markup:
          '<path d="M8.05 4.4h5.25L17.7 8.75v9.1A1.75 1.75 0 0 1 15.95 19.6H8.05A1.75 1.75 0 0 1 6.3 17.85V6.15A1.75 1.75 0 0 1 8.05 4.4Z"></path>',
      },
      {
        className: "icon-part--sheet-fold",
        markup: '<path d="M13.15 4.55V8.9h4.35"></path>',
      },
      {
        className: "icon-part--summary-line icon-part--summary-line-1",
        markup: '<path d="M9.25 12.2h5.65"></path>',
      },
      {
        className: "icon-part--summary-line icon-part--summary-line-2",
        markup: '<path d="M10.15 14.95h3.9"></path>',
      },
      {
        className: "icon-part--summary-line icon-part--summary-line-3",
        markup: '<path d="M10.95 17.7h2.35"></path>',
      },
    ],
    pixelParts: [
      {
        className: "icon-pixel-part icon-pixel-part--sheet",
        markup: buildPixelRectGroup([
          [8, 6],
          [10, 6],
          [12, 6],
          [14, 6],
          [16, 8],
          [16, 10],
          [16, 12],
          [16, 14],
          [16, 16],
          [8, 8],
          [8, 10],
          [8, 12],
          [8, 14],
          [8, 16],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--fold",
        markup: buildPixelRectGroup([
          [14, 8],
          [16, 8],
          [14, 10],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--line-1",
        markup: buildPixelRectGroup([
          [10, 12],
          [12, 12],
          [14, 12],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--line-2",
        markup: buildPixelRectGroup([
          [10, 14],
          [12, 14],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--line-3",
        markup: buildPixelRectGroup([[10, 16]]),
      },
    ],
  },
  keypoints: {
    strokeWidth: 1.82,
    pixelGrid: 2,
    parts: [
      {
        className: "icon-part--key-line icon-part--key-line-1",
        markup: '<path d="M6.35 7.35h6.65"></path>',
      },
      {
        className: "icon-part--key-line icon-part--key-line-2",
        markup: '<path d="M6.35 12h9.15"></path>',
      },
      {
        className: "icon-part--key-line icon-part--key-line-3",
        markup: '<path d="M6.35 16.65h4.85"></path>',
      },
      {
        className: "icon-part--lead",
        markup: '<path d="M13.95 12h5.15"></path>',
      },
      {
        className: "icon-part--arrow",
        markup: '<path d="M16.05 9.15 19.05 12l-3 2.85"></path>',
      },
    ],
    pixelParts: [
      {
        className: "icon-pixel-part icon-pixel-part--line-1",
        markup: buildPixelRectGroup([
          [6, 8],
          [8, 8],
          [10, 8],
          [12, 8],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--line-2",
        markup: buildPixelRectGroup([
          [6, 12],
          [8, 12],
          [10, 12],
          [12, 12],
          [14, 12],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--line-3",
        markup: buildPixelRectGroup([
          [6, 16],
          [8, 16],
          [10, 16],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--arrow",
        markup: buildPixelRectGroup([
          [16, 10],
          [18, 12],
          [16, 14],
        ]),
      },
    ],
  },
  favorite: {
    strokeWidth: 1.84,
    animationProfile: "favorite-story",
    layers: [
      {
        className: "icon-layer--favorite-idle",
        stroke: "currentColor",
        fill: "none",
        parts: FAVORITE_ICON_STANDARD_PARTS,
      },
      {
        className: "icon-layer--favorite-blur",
        stroke: "currentColor",
        fill: "none",
        parts: FAVORITE_ICON_STANDARD_PARTS,
      },
      {
        className: "icon-layer--favorite-crisp",
        stroke: "currentColor",
        fill: "none",
        parts: FAVORITE_ICON_STANDARD_PARTS,
      },
    ],
  },
  edit: {
    strokeWidth: 1.84,
    pixelGrid: 2,
    parts: [
      {
        className: "icon-part--slash",
        markup: '<path d="M6.15 17.95 8.95 17.35 17.25 9.05"></path>',
      },
      {
        className: "icon-part--bridge",
        markup: '<path d="M14.75 6.55 17.25 9.05"></path>',
      },
      {
        className: "icon-part--nib",
        markup: '<path d="M13.95 5.75 15.75 3.95 18.35 6.55 16.55 8.35"></path>',
      },
      {
        className: "icon-part--baseline",
        markup: '<path d="M10.7 19.2h6.7"></path>',
      },
    ],
    pixelParts: [
      {
        className: "icon-pixel-part icon-pixel-part--slash",
        markup: buildPixelRectGroup([
          [8, 16],
          [10, 14],
          [12, 12],
          [14, 10],
          [16, 8],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--bridge",
        markup: buildPixelRectGroup([
          [14, 8],
          [16, 8],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--nib",
        markup: buildPixelRectGroup([
          [16, 6],
          [18, 8],
          [16, 10],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--baseline",
        markup: buildPixelRectGroup([
          [12, 18],
          [14, 18],
          [16, 18],
        ]),
      },
    ],
  },
  retry: {
    strokeWidth: 1.84,
    pixelGrid: 2,
    parts: [
      {
        className: "icon-part--loop",
        attributes: 'pathLength="1"',
        markup: '<path d="M19.05 11.65a7.45 7.45 0 1 0-3.05 6.1"></path>',
      },
      {
        className: "icon-part--arrow",
        markup: '<path d="M14.9 17.75h4.15V13.6"></path>',
      },
    ],
    pixelParts: [
      {
        className: "icon-pixel-part icon-pixel-part--loop",
        markup: buildPixelRectGroup([
          [8, 6],
          [10, 6],
          [12, 6],
          [14, 8],
          [16, 10],
          [16, 12],
          [14, 14],
          [12, 16],
          [10, 16],
          [8, 16],
          [6, 14],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--arrow",
        markup: buildPixelRectGroup([
          [16, 14],
          [18, 14],
          [18, 12],
        ]),
      },
    ],
  },
  graph: {
    strokeWidth: 1.82,
    pixelGrid: 2,
    parts: [
      {
        className: "icon-part--axis icon-part--axis-x",
        markup: '<path d="M4.9 18.6h14.6"></path>',
      },
      {
        className: "icon-part--axis icon-part--axis-y",
        markup: '<path d="M5.4 18.6V5.4"></path>',
      },
      {
        className: "icon-part--curve",
        attributes: 'pathLength="1"',
        markup: '<path d="M7.5 15.55c1.15-2.55 2.7-4.05 4.55-4.05 1.3 0 2.35.62 4.05 2.75"></path>',
      },
      {
        className: "icon-part--tip",
        markup: '<path d="M15.95 14.25h2.35V11.9"></path>',
      },
    ],
    pixelParts: [
      {
        className: "icon-pixel-part icon-pixel-part--axis-x",
        markup: buildPixelRectGroup([
          [5, 18],
          [7, 18],
          [9, 18],
          [11, 18],
          [13, 18],
          [15, 18],
          [17, 18],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--axis-y",
        markup: buildPixelRectGroup([
          [5, 6],
          [5, 8],
          [5, 10],
          [5, 12],
          [5, 14],
          [5, 16],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--curve",
        markup: buildPixelRectGroup([
          [7, 16],
          [9, 14],
          [11, 12],
          [13, 12],
          [15, 13],
          [17, 15],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--tip",
        markup: buildPixelRectGroup([
          [17, 13],
          [19, 11],
        ]),
      },
    ],
  },
  geometry: {
    strokeWidth: 1.82,
    pixelGrid: 2,
    parts: [
      {
        className: "icon-part--edge icon-part--frame",
        attributes: 'pathLength="1"',
        markup: '<path d="M7 17.5 12 6.35 17 17.5"></path>',
      },
      {
        className: "icon-part--edge icon-part--base",
        attributes: 'pathLength="1"',
        markup: '<path d="M8.9 17.5h6.2"></path>',
      },
      {
        className: "icon-part--edge icon-part--guide",
        attributes: 'pathLength="1"',
        markup: '<path d="M12 6.35v3.1"></path>',
      },
      {
        className: "icon-part--node icon-part--node-left",
        markup: '<circle cx="7" cy="17.5" r="1.4"></circle>',
      },
      {
        className: "icon-part--node icon-part--node-top",
        markup: '<circle cx="12" cy="6.35" r="1.4"></circle>',
      },
      {
        className: "icon-part--node icon-part--node-right",
        markup: '<circle cx="17" cy="17.5" r="1.4"></circle>',
      },
    ],
    pixelParts: [
      {
        className: "icon-pixel-part icon-pixel-part--frame",
        markup: buildPixelRectGroup([
          [7, 18],
          [9, 14],
          [11, 10],
          [12, 8],
          [13, 10],
          [15, 14],
          [17, 18],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--base",
        markup: buildPixelRectGroup([
          [9, 18],
          [11, 18],
          [13, 18],
          [15, 18],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--guide",
        markup: buildPixelRectGroup([
          [12, 8],
          [12, 10],
        ]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--node-left",
        markup: buildPixelRectGroup([[6, 17, 2.16, 2.16]]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--node-top",
        markup: buildPixelRectGroup([[11, 5, 2.16, 2.16]]),
      },
      {
        className: "icon-pixel-part icon-pixel-part--node-right",
        markup: buildPixelRectGroup([[16, 17, 2.16, 2.16]]),
      },
    ],
  },
};

function injectSvgPartAttributes(markup, attributes) {
  const attributeString = (attributes || []).filter(Boolean).join(" ");
  if (!attributeString) {
    return markup;
  }

  return String(markup || "").replace(/^<([a-z]+)(\s|>)/i, (match, tagName, separator) => {
    return `<${tagName} ${attributeString}${separator}`;
  });
}

function renderIconPart(part) {
  if (typeof part === "string") {
    return part;
  }

  if (!part || typeof part !== "object") {
    return "";
  }

  const attributes = [];
  const className = ["icon-part", part.className].filter(Boolean).join(" ");

  if (className) {
    attributes.push(`class="${escapeHtml(className)}"`);
  }
  if (part.attributes) {
    attributes.push(part.attributes);
  }
  if (part.style) {
    attributes.push(`style="${escapeHtml(part.style)}"`);
  }

  return injectSvgPartAttributes(part.markup || "", attributes);
}

function normalizeIconPartCollection(partsOrBody) {
  if (Array.isArray(partsOrBody)) {
    return partsOrBody;
  }
  if (typeof partsOrBody === "string" && partsOrBody) {
    return [{ markup: partsOrBody }];
  }
  if (partsOrBody && typeof partsOrBody === "object" && partsOrBody.markup) {
    return [partsOrBody];
  }
  return [];
}

function renderIconLayer(layerClassName, parts, options = {}) {
  const normalizedParts = normalizeIconPartCollection(parts);
  if (!normalizedParts.length) {
    return "";
  }

  const attributes = [`class="icon-layer ${escapeHtml(layerClassName)}"`];
  if (options.stroke) {
    attributes.push(`stroke="${escapeHtml(options.stroke)}"`);
  }
  if (options.fill) {
    attributes.push(`fill="${escapeHtml(options.fill)}"`);
  }
  if (options.extraAttributes) {
    attributes.push(options.extraAttributes);
  }

  return `<g ${attributes.join(" ")}>${normalizedParts.map((part) => renderIconPart(part)).join("")}</g>`;
}

function renderConfiguredIconLayer(layer) {
  if (!layer || typeof layer !== "object") {
    return "";
  }

  return renderIconLayer(layer.className || "", layer.parts || layer.body || layer.markup, {
    stroke: layer.stroke,
    fill: layer.fill,
    extraAttributes: layer.extraAttributes,
  });
}

function renderInlineIcon(definition, iconName = "") {
  if (!definition) {
    return "";
  }

  if (definition.alias) {
    return renderInlineIcon(MESSAGE_ACTION_ICON_REGISTRY[definition.alias], iconName || definition.alias);
  }

  const vectorParts = normalizeIconPartCollection(
    Array.isArray(definition.parts)
      ? definition.parts
      : Array.isArray(definition.body)
        ? definition.body.map((markup) => ({ markup }))
        : [{ markup: String(definition.body || "") }]
  );
  const pixelParts = normalizeIconPartCollection(definition.pixelParts);
  const ghostParts = normalizeIconPartCollection(definition.ghostParts);
  const styleChunks = [];
  if (definition.strokeWidth) {
    styleChunks.push(`--icon-stroke-width:${definition.strokeWidth}`);
  }
  if (definition.pixelGrid) {
    styleChunks.push(`--icon-pixel-grid:${definition.pixelGrid}`);
  }
  if (definition.style) {
    styleChunks.push(definition.style);
  }

  const renderedLayers = Array.isArray(definition.layers) && definition.layers.length
    ? definition.layers.map((layer) => renderConfiguredIconLayer(layer)).join("")
    : [
        renderIconLayer("icon-layer--vector", vectorParts),
        renderIconLayer("icon-layer--ghost", ghostParts, { fill: "none", stroke: "currentColor" }),
        renderIconLayer("icon-layer--pixel", pixelParts, { fill: "currentColor", stroke: "none" }),
      ].join("");

  return [
    `<svg viewBox="${escapeHtml(definition.viewBox || "0 0 24 24")}" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="${escapeHtml(
      definition.strokeLinecap || "round"
    )}" stroke-linejoin="${escapeHtml(definition.strokeLinejoin || "round")}" class="message-icon"${
      iconName ? ` data-icon="${escapeHtml(iconName)}"` : ""
    }${
      definition.animationProfile ? ` data-animation-profile="${escapeHtml(definition.animationProfile)}"` : ""
    }${
      styleChunks.length ? ` style="${escapeHtml(styleChunks.join(";"))}"` : ""
    }>`,
    renderedLayers,
    "</svg>",
  ].join("");
}

function renderMessageActionIcon(icon) {
  return renderInlineIcon(MESSAGE_ACTION_ICON_REGISTRY[icon], icon);
}

function renderIconActionButton(action, messageId, label, icon, extraClass = "", options = {}) {
  const className = ["message-action", "message-action--icon", extraClass]
    .filter(Boolean)
    .join(" ");
  const disabled = Boolean(options.disabled);
  const artifactKindAttr = options.artifactKind
    ? ` data-artifact-kind="${escapeHtml(options.artifactKind)}"`
    : "";
  return [
    `<button class="${className}" type="button" data-action="${action}" data-message-id="${messageId}"${artifactKindAttr} data-tooltip="${escapeHtml(label)}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"${disabled ? ' disabled aria-disabled="true"' : ""}>`,
    renderMessageActionIcon(icon),
    `<span class="sr-only">${escapeHtml(label)}</span>`,
    "</button>",
  ].join("");
}

function renderInlineEditButton(messageId) {
  return [
    `<button class="message-inline-action" type="button" data-action="edit-user" data-message-id="${messageId}" data-tooltip="编辑并重发" aria-label="编辑并重发" title="编辑并重发">`,
    renderMessageActionIcon("edit"),
    '<span class="sr-only">编辑并重发</span>',
    "</button>",
  ].join("");
}

function renderUserInlineActions(messageId, canEdit) {
  return [
    '<div class="message-inline-actions">',
    canEdit ? renderInlineEditButton(messageId) : "",
    `<button class="message-inline-action" type="button" data-action="copy-message" data-message-id="${messageId}" data-tooltip="复制" aria-label="复制" title="复制">`,
    renderMessageActionIcon("copy"),
    '<span class="sr-only">复制</span>',
    "</button>",
    "</div>",
  ].join("");
}
function renderInsightPanel(messageId) {
  const insight = state.insightPanels[messageId];
  if (!insight) return "";
  const variant = String(insight.variant || insight.mode || "default").replace(/[^a-z0-9_-]/gi, "");
  const items = Array.isArray(insight.items) ? insight.items.filter((item) => item?.text) : [];
  const bodyMarkup = insight.body
    ? `<div class="message__insight-body">${renderMarkdown(insight.body, { messageId })}</div>`
    : "";
  const itemsMarkup = items.length
    ? [
        '<ul class="message__insight-list">',
        ...items.map((item, index) =>
          [
            '<li class="message__insight-item">',
            `<span class="message__insight-label">${escapeHtml(
              item.label || `要点 ${index + 1}`
            )}</span>`,
            `<div class="message__insight-text">${renderMarkdown(item.text, { messageId })}</div>`,
            "</li>",
          ].join("")
        ),
        "</ul>",
      ].join("")
    : "";
  const copyButton = insight.copyText
    ? [
        `<button class="message__insight-copy" type="button" data-action="copy-insight" data-message-id="${escapeHtml(
          messageId
        )}">`,
        "复制",
        "</button>",
      ].join("")
    : "";

  return [
    `<div class="message__insight message__insight--${escapeHtml(variant)}">`,
    '<div class="message__insight-head">',
    "<div>",
    insight.eyebrow
      ? `<span class="message__insight-eyebrow">${escapeHtml(insight.eyebrow)}</span>`
      : "",
    `<h4>${escapeHtml(insight.title)}</h4>`,
    "</div>",
    copyButton,
    "</div>",
    bodyMarkup,
    itemsMarkup,
    "</div>",
  ].join("");
}

function renderThinkingIcon() {
  return [
    '<span class="message__thinking-icon" aria-hidden="true">',
    '<span class="message__thinking-icon-mark"></span>',
    "</span>",
  ].join("");
}

function renderThinkingStatus(statusText, animated = false) {
  if (!statusText) {
    return "";
  }

  return [
    `<div class="message__thinking-status${animated ? " message__thinking-status--active" : ""}">`,
    '<span class="message__thinking-status-icon" aria-hidden="true"><span class="message__thinking-status-mark"></span></span>',
    `<span class="message__thinking-status-text">${escapeHtml(statusText)}</span>`,
    animated
      ? [
          '<span class="message__thinking-status-flow" aria-hidden="true">',
          '<span class="message__thinking-status-flow-dot"></span>',
          '<span class="message__thinking-status-flow-dot"></span>',
          '<span class="message__thinking-status-flow-dot"></span>',
          "</span>",
        ].join("")
      : "",
    "</div>",
  ].join("");
}

function renderThinkingSkeleton() {
  return [
    '<div class="thinking-skeleton" aria-hidden="true">',
    '<span class="thinking-skeleton__line thinking-skeleton__line--short"></span>',
    '<span class="thinking-skeleton__line"></span>',
    '<span class="thinking-skeleton__line thinking-skeleton__line--medium"></span>',
    "</div>",
  ].join("");
}

function renderThinkingWorkspace({
  title,
  statusText = "",
  contentHtml = "",
  isAwakening = false,
  isStreaming = false,
  isLoading = false,
  live = false,
}) {
  const rootClasses = [
    "message__thinking",
    isLoading || isStreaming ? "message__thinking--active" : "",
    isAwakening ? "message__thinking--awakening" : "",
    contentHtml ? "message__thinking--with-body" : "",
    isLoading ? "message__thinking--loading" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const headerClasses = [
    "message__thinking-header",
    isAwakening ? "message__thinking-header--intro" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const bodyClasses = [
    "message__thinking-body",
    isStreaming ? "message__thinking-body--streaming" : "",
    isLoading ? "message__thinking-body--loading" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return [
    `<div class="${rootClasses}"${live ? ' aria-live="polite"' : ""}>`,
    `<div class="${headerClasses}">`,
    renderThinkingIcon(),
    `<span class="message__thinking-title">${escapeHtml(title)}</span>`,
    "</div>",
    contentHtml
      ? [
          `<div class="${bodyClasses}">`,
          renderThinkingStatus(statusText, isLoading || isStreaming),
          `<div class="message__thinking-content">${contentHtml}</div>`,
          "</div>",
        ].join("")
      : "",
    "</div>",
  ].join("");
}

function renderThinkingPanel(message) {
  if (message.role !== "assistant") {
    return "";
  }

  const shouldHideCompletedProblemThinking =
    message.composerMode === "problem" &&
    message.messageKind === "standard" &&
    !message.thinkingActive &&
    message.status !== "streaming";

  if (shouldHideCompletedProblemThinking) {
    return "";
  }

  if (getMessageSearchPanelState(message)) {
    return "";
  }

  const transitionState = getHomeTransitionMessageState(message);
  const isAwakening = Boolean(transitionState?.assistantAwakening);
  const shouldHideAnimationOnlyPanel =
    message.thinkingMode === "animation-only" &&
    !message.thinkingSummary &&
    Boolean(message.content);

  if (shouldHideAnimationOnlyPanel) {
    return "";
  }

  if (message.thinkingActive) {
    if (message.thinkingSummary) {
      return renderThinkingWorkspace({
        title: "思考中",
        statusText: "正在整理思路",
        contentHtml: `<div class="message__thinking-stream" data-thinking-stream-id="${message.id}">${renderStreamingMarkdownPreview(message.thinkingSummary)}</div>`,
        isAwakening,
        isStreaming: true,
        live: true,
      });
    }

    return renderThinkingWorkspace({
      title: "思考中",
      statusText: "正在组织回答",
      contentHtml: renderThinkingSkeleton(),
      isAwakening,
      isLoading: true,
      live: true,
    });
  }

  if (!message.thinkingSummary) {
    return "";
  }

  const useStreamingPreview = message.status === "streaming";
  return renderThinkingWorkspace({
    title: useStreamingPreview ? "思考中" : "思考过程",
    contentHtml: useStreamingPreview
      ? `<div class="message__thinking-stream" data-thinking-stream-id="${message.id}">${renderStreamingMarkdownPreview(message.thinkingSummary)}</div>`
      : `<div class="message__thinking-rendered">${renderMarkdown(message.thinkingSummary)}</div>`,
    isAwakening,
    isStreaming: useStreamingPreview,
  });
}

function renderProblemPlanActionButton(action, messageId, label, options = {}) {
  const className = [
    "message-action",
    "message-action--problem-plan",
    options.primary ? "message-action--problem-plan-primary" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const disabled = Boolean(options.disabled);
  return [
    `<button class="${className}" type="button" data-action="${action}" data-message-id="${messageId}"${disabled ? ' disabled aria-disabled="true"' : ""}>`,
    escapeHtml(label),
    "</button>",
  ].join("");
}

function renderProblemPlanCard(conversation, message) {
  const planState = getProblemPlanState(conversation, message.id);
  const isPending = Boolean(planState?.pending);
  const isRetryable = Boolean(planState?.retryable);
  const isUsed = Boolean(planState?.used);
  const insightOutline =
    message.status === "streaming"
      ? { ok: false, entries: [], diagramCount: 0 }
      : parseProblemPlanInsightOutline(message.content);
  const structuredBodyHtml = insightOutline.ok
    ? renderProblemPlanInsightOutline(message, insightOutline)
    : "";
  const bodyHtml = message.content
    ? message.status === "streaming"
      ? renderStreamingStructuredContent(message.content, { field: "content", sources: [] })
      : renderMarkdown(message.content, { messageId: message.id })
    : "";
  const footerNote =
    message.status === "error"
      ? "题眼生成失败后，可以直接重试这张卡片。"
      : isRetryable
        ? "上次问题链未完成，可以基于这张题眼卡重试。"
      : isUsed
        ? planState?.hasAnswer
          ? "已基于这张题眼卡继续展开正式解答"
          : planState?.hasBlueprint
            ? "已基于这张题眼卡生成问题链"
            : "已按这张题眼卡继续展开正式解答"
        : "先抓住这题本质，再进入问题链。";

  if (isUsed && message.status !== "error" && message.status !== "streaming") {
    return renderProblemPlanStageReceipt(message, planState, insightOutline);
  }

  return [
    '<section class="problem-plan-card problem-plan-card--strategy">',
    '<header class="problem-plan-card__header">',
    '<div class="problem-plan-card__eyebrow">题目模式</div>',
    '<h3 class="problem-plan-card__title">我先帮你抓题眼：</h3>',
    "</header>",
    structuredBodyHtml
      ? `<div class="problem-plan-card__body problem-plan-card__body--structured problem-plan-card__body--insight">${structuredBodyHtml}</div>`
      : bodyHtml
        ? `<div class="problem-plan-card__body"><div class="message__markdown${message.status === "streaming" ? " message__markdown--streaming" : ""}">${bodyHtml}</div></div>`
        : message.status === "streaming"
          ? `<div class="problem-plan-card__body">${renderThinkingSkeleton()}</div>`
          : "",
    '<footer class="problem-plan-card__footer">',
    `<p class="problem-plan-card__hint">${escapeHtml(footerNote)}</p>`,
    isUsed
      ? `<div class="problem-plan-card__status"><span class="status-pill">${escapeHtml(
          planState?.hasAnswer ? "已继续" : planState?.hasBlueprint ? "已生成问题链" : "已继续"
        )}</span></div>`
      : message.status === "error"
        ? `<div class="problem-plan-card__actions">${renderProblemPlanActionButton("replan-problem", message.id, "重试题眼", { primary: true, disabled: Boolean(state.streamingTask) })}</div>`
        : (isPending || isRetryable) && message.status !== "streaming"
          ? `<div class="problem-plan-card__actions">${renderProblemPlanActionButton("continue-problem-plan", message.id, isRetryable ? "重试问题链" : "查看问题链", { primary: true, disabled: Boolean(state.streamingTask) })}${isPending ? renderProblemPlanActionButton("replan-problem", message.id, "换个题眼", { disabled: Boolean(state.streamingTask) }) : ""}</div>`
          : "",
    "</footer>",
    "</section>",
  ].join("");
}

function renderProblemBlueprintCard(conversation, message) {
  const blueprintState = getProblemBlueprintState(conversation, message.id);
  const isPending = Boolean(blueprintState?.pending);
  const isRetryable = Boolean(blueprintState?.retryable);
  const isUsed = Boolean(blueprintState?.used);
  const artifactContext =
    message.status === "streaming" ? null : createMessageArtifactContext(message);
  const cleanContent = artifactContext
    ? artifactContext.cleanContent
    : getMessageArtifacts(message.content).cleanContent;
  const outline =
    message.status === "streaming" ? { ok: false, entries: [], diagramCount: 0 } : parseProblemBlueprintOutline(cleanContent);
  const structuredBodyHtml =
    outline.ok && artifactContext ? renderProblemBlueprintOutline(message, outline, artifactContext) : "";
  const fallbackBodyHtml = cleanContent
    ? message.status === "streaming"
      ? renderStreamingStructuredContent(cleanContent, { field: "content", sources: [] })
      : renderMarkdown(cleanContent, { messageId: message.id })
    : "";
  const artifactCards = outline.ok ? "" : renderMessageArtifactCards(message);
  const footerNote =
    message.status === "error"
      ? "问题链生成失败后，可以直接重试这张卡片。"
      : isRetryable
        ? "上次正式解答未完成，可以沿着这条问题链继续重试。"
        : isUsed
          ? "已按这条问题链继续展开正式解答"
          : "先把关键问题拆清，再进入正式解答。";
  const subHint =
    outline.ok && outline.diagramCount >= 2 && message.status !== "error"
      ? "本题会穿插多张图，但这里只预览最关键的观察图。"
      : "";

  if (isUsed && message.status !== "error" && message.status !== "streaming") {
    return renderProblemBlueprintStageReceipt(
      message,
      blueprintState,
      outline,
      artifactContext
    );
  }

  return [
    '<section class="problem-plan-card problem-plan-card--blueprint">',
    '<header class="problem-plan-card__header">',
    '<div class="problem-plan-card__eyebrow">题目模式</div>',
    '<h3 class="problem-plan-card__title">我会先把题目拆成这几个问题：</h3>',
    "</header>",
    structuredBodyHtml
      ? `<div class="problem-plan-card__body problem-plan-card__body--structured">${structuredBodyHtml}</div>`
      : fallbackBodyHtml
        ? `<div class="problem-plan-card__body"><div class="message__markdown${message.status === "streaming" ? " message__markdown--streaming" : ""}">${fallbackBodyHtml}</div></div>`
        : message.status === "streaming"
          ? `<div class="problem-plan-card__body">${renderThinkingSkeleton()}</div>`
          : "",
    artifactCards
      ? `<div class="problem-plan-card__artifacts">${artifactCards}</div>`
      : "",
    '<footer class="problem-plan-card__footer">',
    `<p class="problem-plan-card__hint">${escapeHtml(footerNote)}</p>`,
    subHint ? `<p class="problem-plan-card__subhint">${escapeHtml(subHint)}</p>` : "",
    isUsed
      ? '<div class="problem-plan-card__status"><span class="status-pill">已继续</span></div>'
      : message.status === "error"
        ? `<div class="problem-plan-card__actions">${renderProblemPlanActionButton("retry-problem-blueprint", message.id, "重试问题链", { primary: true, disabled: Boolean(state.streamingTask) })}</div>`
        : (isPending || isRetryable) && message.status !== "streaming"
          ? `<div class="problem-plan-card__actions">${renderProblemPlanActionButton("continue-problem-blueprint", message.id, isRetryable ? "重试解答" : "继续解答", { primary: true, disabled: Boolean(state.streamingTask) })}</div>`
          : "",
    "</footer>",
    "</section>",
  ].join("");
}

function renderMessageArtifactCards(message) {
  if (message.role !== "assistant") {
    return "";
  }

  const { artifacts } = getMessageArtifacts(message.content);
  const artifactByKind = new Map(artifacts.map((artifact) => [artifact.kind, artifact]));
  const orderedKinds = [...artifacts.map((artifact) => artifact.kind)];

  VISUALIZATION_KINDS.forEach((kind) => {
    const job = getArtifactJob(message.id, kind);
    if (job && !orderedKinds.includes(kind)) {
      orderedKinds.push(kind);
    }
  });

  const cards = orderedKinds
    .map((kind) => {
      const job = getArtifactJob(message.id, kind);
      if (job) {
        return renderArtifactJobCard(message.id, kind, job);
      }

      const artifact = artifactByKind.get(kind);
      if (!artifact) {
        return "";
      }

      return renderVisualizationCard(kind, artifact.rawCode, {
        messageId: message.id,
        transitionPhase: getArtifactTransition(message.id, kind),
      });
    })
    .filter(Boolean)
    .join("");

  if (!cards) {
    return "";
  }

  return `<div class="message__artifacts">${cards}</div>`;
}

function sanitizeDownloadFileName(value) {
  return String(value || "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim();
}

function getAttachmentDownloadFileName(attachment, index = 0) {
  const mimeType =
    typeof attachment?.mimeType === "string" && attachment.mimeType.trim()
      ? attachment.mimeType.trim().toLowerCase()
      : "";
  const extension = IMAGE_DOWNLOAD_EXTENSION_BY_MIME_TYPE[mimeType] || ".png";
  const fallbackBase = `nano-banana-${index + 1}`;
  const rawName =
    typeof attachment?.name === "string" && attachment.name.trim()
      ? attachment.name.trim()
      : fallbackBase;
  const safeName = sanitizeDownloadFileName(rawName) || fallbackBase;

  if (/\.[a-z0-9]{2,5}$/i.test(safeName)) {
    return safeName;
  }

  return `${safeName}${extension}`;
}

function renderAttachmentDownloadIcon() {
  return [
    '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">',
    '<path d="M12 4.75v9"></path>',
    '<path d="m8.5 10.75 3.5 3.5 3.5-3.5"></path>',
    '<path d="M5.75 17.25h12.5"></path>',
    "</svg>",
  ].join("");
}

function renderSearchPanelIcon(phase) {
  const isActive = phase === "searching" || phase === "reading";
  return [
    `<span class="message__search-panel-icon-shell${isActive ? " is-active" : ""}" aria-hidden="true">`,
    '<svg class="message__search-panel-icon" viewBox="0 0 24 24" focusable="false" aria-hidden="true">',
    '<path d="M10.75 5.5a5.25 5.25 0 1 0 0 10.5a5.25 5.25 0 0 0 0-10.5Z"></path>',
    '<path d="m15.1 15.1 3.9 3.9"></path>',
    "</svg>",
    isActive
      ? '<span class="message__search-panel-activity" aria-hidden="true"><span></span><span></span><span></span></span>'
      : "",
    "</span>",
  ].join("");
}

function renderSearchPanelExternalIcon() {
  return [
    '<svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">',
    '<path d="M6 4.5h5.5V10"></path>',
    '<path d="m11.5 4.5-7 7"></path>',
    "</svg>",
  ].join("");
}

function normalizeSearchPanelQuery(query) {
  return String(query || "")
    .replace(/^search the web for\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getSearchPanelSummaryText(panelState) {
  const count = panelState.sources.length;

  if (panelState.query) {
    const prefix =
      panelState.phase === "fallback"
        ? "联网核对未完成"
        : panelState.phase === "complete" || count
          ? "已联网核对"
          : "正在联网核对";
    return `${prefix} · ${panelState.query}`;
  }

  if (panelState.phase === "fallback") {
    return "联网核对未完成";
  }

  if (count) {
    return `已联网核对 ${count} 个来源`;
  }

  return "正在联网核对来源";
}

function getSearchPanelStatusText(panelState) {
  const count = panelState.sources.length;

  if (panelState.phase === "searching") {
    return panelState.detailMessage || "正在搜索公开网页来源";
  }

  if (panelState.phase === "reading") {
    return panelState.detailMessage || "正在筛选结果并整理可引用信息";
  }

  if (panelState.phase === "fallback") {
    return panelState.detailMessage || "未拿到可靠网页来源，答案已回退到模型知识回答";
  }

  if (count) {
    return `已读取并整理 ${count} 个网页来源`;
  }

  return "";
}

function getSearchPanelMoreLabel(hiddenCount, expanded) {
  if (expanded) {
    return "收起";
  }

  return `+其他 ${hiddenCount} 个`;
}

function getMessageSearchPanelState(message) {
  const sources = normalizeMessageSources(message.sources);
  const searchStatus = normalizeMessageSearchStatus(message.searchStatus);
  const searchMeta = getMessageSearchMeta(message.id);
  const rawPhase = searchStatus?.phase || searchMeta?.phase || (sources.length ? "complete" : "");
  const phase = rawPhase ? rawPhase.replace(/[^a-z-]/gi, "").toLowerCase() : "";
  const query = normalizeSearchPanelQuery(searchStatus?.query || searchMeta?.query || "");
  const detailMessage = searchStatus?.message || searchMeta?.message || "";

  if (!phase && !sources.length) {
    return null;
  }

  return {
    phase: phase || (sources.length ? "complete" : ""),
    sources,
    query,
    detailMessage,
  };
}

function renderSearchSourceItem(source) {
  const faviconMarkup =
    source.faviconUrl
      ? `<img class="message-source__favicon" src="${escapeHtml(source.faviconUrl)}" alt="" loading="lazy" />`
      : `<span class="message-source__favicon-fallback" aria-hidden="true">${escapeHtml(
          (source.domain || source.title || "S").slice(0, 1).toUpperCase()
        )}</span>`;
  const secondary = source.domain || deriveSourceDomain(source.url);
  const tooltip = buildCitationTooltip(source);

  return [
    `<a class="message-source" href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer" role="listitem"`,
    tooltip ? ` title="${escapeHtml(tooltip)}"` : "",
    ` aria-label="${escapeHtml(tooltip || source.title)}">`,
    `<span class="message-source__favicon-shell">${faviconMarkup}</span>`,
    '<span class="message-source__copy">',
    '<span class="message-source__line">',
    `<span class="message-source__title">${escapeHtml(source.title)}</span>`,
    secondary ? '<span class="message-source__separator" aria-hidden="true">·</span>' : "",
    secondary ? `<span class="message-source__domain">${escapeHtml(secondary)}</span>` : "",
    "</span>",
    "</span>",
    buildSearchPopoverMarkup(source, "message-source__popover"),
    "</a>",
  ].join("");
}

function renderMessageSearchPanel(message) {
  if (message.role !== "assistant") {
    return "";
  }

  const panelState = getMessageSearchPanelState(message);
  if (!panelState) {
    return "";
  }

  const previewLimit = runtime.searchSourcesPreviewLimit || getSearchSourcesPreviewLimit();
  const showToggle = panelState.sources.length > previewLimit;
  const expanded = showToggle && isSearchSourcesExpanded(message.id);
  const hiddenCount = Math.max(0, panelState.sources.length - previewLimit);
  const summaryText = getSearchPanelSummaryText(panelState);
  const statusText = getSearchPanelStatusText(panelState);
  const phaseClass = panelState.phase ? ` message__search-panel--${panelState.phase}` : "";

  return [
    `<section class="message__search-panel${phaseClass}" aria-label="联网搜索结果">`,
    '<div class="message__search-panel-rail" aria-hidden="true"></div>',
    '<div class="message__search-panel-node">',
    renderSearchPanelIcon(panelState.phase),
    '<div class="message__search-panel-copy">',
    `<strong class="message__search-panel-summary">${escapeHtml(summaryText)}</strong>`,
    statusText
      ? `<span class="message__search-panel-status${panelState.phase === "searching" || panelState.phase === "reading" ? " message__search-panel-status--active" : ""}">${escapeHtml(
          statusText
        )}</span>`
      : "",
    "</div>",
    "</div>",
    panelState.sources.length
      ? [
          `<div class="message__search-panel-list" data-expanded="${expanded ? "true" : "false"}" role="list" aria-label="参考来源">`,
          ...panelState.sources.map((source) => renderSearchSourceItem(source)),
          "</div>",
        ].join("")
      : "",
    showToggle
      ? `<button class="message__search-panel-more" type="button" data-action="toggle-search-sources" data-message-id="${escapeHtml(
          message.id
        )}" aria-expanded="${expanded ? "true" : "false"}">${escapeHtml(
          getSearchPanelMoreLabel(hiddenCount, expanded)
        )}</button>`
      : "",
    "</section>",
  ].join("");
}

function renderMessageAttachmentGallery(message) {
  const imageAttachments = (message.attachments || []).filter((attachment) => attachment.kind === "image");
  if (!imageAttachments.length) {
    return "";
  }

  return [
    '<div class="message__attachments-gallery">',
    ...imageAttachments.map((attachment, index) => {
      const previewUrl = attachment.previewUrl || attachment.url || attachment.dataUrl || "";
      if (!previewUrl) {
        return "";
      }

      const downloadUrl = attachment.url || attachment.previewUrl || attachment.dataUrl || "";
      const downloadFileName = downloadUrl ? getAttachmentDownloadFileName(attachment, index) : "";
      const downloadLabel = downloadFileName ? `下载 ${downloadFileName}` : "下载图片";

      return [
        '<figure class="message-attachment-card">',
        '<div class="message-attachment-card__media">',
        downloadUrl
          ? `<a class="message-attachment-card__download" href="${escapeHtml(
              downloadUrl
            )}" download="${escapeHtml(downloadFileName)}" aria-label="${escapeHtml(
              downloadLabel
            )}" title="${escapeHtml(downloadLabel)}">${renderAttachmentDownloadIcon()}</a>`
          : "",
        `<img class="message-attachment-card__image" src="${escapeHtml(previewUrl)}" alt="${escapeHtml(
          attachment.name || "图片"
        )}" loading="lazy" />`,
        "</div>",
        attachment.name
          ? `<figcaption class="message-attachment-card__caption">${escapeHtml(attachment.name)}</figcaption>`
          : "",
        "</figure>",
      ].join("");
    }),
    "</div>",
  ].join("");
}

function renderComposerAttachments() {
  if (!elements.composerAttachments) {
    return;
  }

  if (!state.composerAttachments.length) {
    elements.composerAttachments.hidden = true;
    elements.composerAttachments.innerHTML = "";
    return;
  }

  elements.composerAttachments.hidden = false;
  elements.composerAttachments.innerHTML = state.composerAttachments
    .map((attachment) => {
      const metaParts = [];
      if (attachment.sizeBytes) {
        metaParts.push(formatFileSize(attachment.sizeBytes));
      }

      if (attachment.kind === "image" && attachment.width && attachment.height) {
        metaParts.push(`${attachment.width} × ${attachment.height}`);
      }

      if (attachment.kind === "video" && attachment.durationSeconds) {
        metaParts.push(formatVideoDuration(attachment.durationSeconds));
      }

      const secondaryLabel =
        attachment.kind === "video"
          ? metaParts.join(" • ")
          : attachment.source === "persisted"
            ? "会随本次编辑一起保留"
            : metaParts.join(" • ");

      return [
        `<div class="composer-attachment composer-attachment--${attachment.kind}" data-draft-attachment-id="${escapeHtml(
          attachment.draftId
        )}">`,
        attachment.kind === "image"
          ? `<img class="composer-attachment__thumb" src="${escapeHtml(
              attachment.previewUrl
            )}" alt="${escapeHtml(attachment.name)}" />`
          : `<video class="composer-attachment__thumb composer-attachment__thumb--video" src="${escapeHtml(
              attachment.previewUrl
            )}" muted playsinline preload="metadata"></video>`,
        '<div class="composer-attachment__meta">',
        `<strong>${escapeHtml(attachment.name)}</strong>`,
        secondaryLabel ? `<span>${escapeHtml(secondaryLabel)}</span>` : "",
        attachment.kind === "video"
          ? '<span class="composer-attachment__support">预览已导入，发送前需先移除</span>'
          : "",
        "</div>",
        `<button class="composer-attachment__remove" type="button" data-action="remove-draft-attachment" data-draft-attachment-id="${escapeHtml(
          attachment.draftId
        )}" aria-label="移除附件" title="移除附件">×</button>`,
        "</div>",
      ].join("");
    })
    .join("");
}

function renderMessageActions(conversation, message) {
  if (message.role === "user") {
    return "";
  }

  if (isProblemPlanMessage(message)) {
    return "";
  }

  if (message.status === "error") {
    return [
      '<div class="message__actions">',
      renderIconActionButton("retry-message", message.id, "重试", "retry", "message-action--primary"),
      "</div>",
    ].join("");
  }

  const latestAssistant = getLatestAssistantMessage(conversation);
  const canRegenerate = latestAssistant && latestAssistant.id === message.id && !state.streamingTask;
  const favoriteLabel = conversation.isFavorited ? "取消收藏" : "加入收藏";
  const favoriteClass = conversation.isFavorited ? "message-action--active" : "";
  const graphJob = getArtifactJob(message.id, "graph");
  const geometryJob = getArtifactJob(message.id, "geometry");
  const allowVisualizationActions = shouldOfferVisualizationActions(conversation, message);
  const isProblemStandardAnswer =
    normalizeComposerModeValue(message.composerMode) === "problem" &&
    normalizeMessageKind(message.messageKind) === "standard";
  const cleanContent = getMessageArtifacts(message.content || "").cleanContent;
  const suppressProblemSolutionAction =
    isProblemStandardAnswer && parseProblemAnswerSections(cleanContent)?.ok;
  const solutionDescriptor = getMessageArtifactDescriptors(message).find(
    (descriptor) => descriptor.kind === "solution-sheet"
  );

  return [
    '<div class="message__actions">',
    solutionDescriptor && !suppressProblemSolutionAction
      ? `<button class="message-action message-action--solution-sheet" type="button" data-action="open-solution-sheet" data-message-id="${escapeHtml(
          message.id
        )}" data-artifact-id="${escapeHtml(solutionDescriptor.id)}">展开完整解法</button>`
      : "",
    renderIconActionButton("copy-message", message.id, "复制", "copy"),
    renderIconActionButton("toggle-favorite-conversation", message.id, favoriteLabel, "favorite", favoriteClass),
    canRegenerate
      ? renderIconActionButton("regenerate-message", message.id, "重新生成", "regenerate")
      : "",
    allowVisualizationActions
      ? renderIconActionButton(
          "generate-graph",
          message.id,
          graphJob?.status === "generating" ? "函数图生成中" : "生成函数图",
          "graph",
          "",
          { disabled: graphJob?.status === "generating", artifactKind: "graph" }
        )
      : "",
    allowVisualizationActions
      ? renderIconActionButton(
          "generate-geometry",
          message.id,
          geometryJob?.status === "generating" ? "动态几何生成中" : "生成动态几何",
          "geometry",
          "",
          { disabled: geometryJob?.status === "generating", artifactKind: "geometry" }
        )
      : "",
    renderIconActionButton("learning-summary", message.id, "总结要点", "summary"),
    renderIconActionButton("learning-keypoints", message.id, "提炼重点", "keypoints"),
    "</div>",
  ].join("");
}

function renderConversationMenuIcon() {
  return [
    '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">',
    '<circle cx="12" cy="5" r="1.8"></circle>',
    '<circle cx="12" cy="12" r="1.8"></circle>',
    '<circle cx="12" cy="19" r="1.8"></circle>',
    "</svg>",
  ].join("");
}

function renderSidebarRecentEmptyState() {
  const hasFilters =
    Boolean(state.historyQuery) ||
    state.historyScope === "favorites" ||
    state.historyFolderId !== "all" ||
    Boolean(state.historyTagId);
  const hasBootstrapError = !hasFilters && Boolean(runtime.bootstrapLastError);
  const title = hasBootstrapError
    ? "会话暂时没有加载出来"
    : hasFilters
      ? "没有匹配的会话"
      : "还没有会话记录";
  const description = hasBootstrapError
    ? "刚才读取历史会话时出了点问题，可以直接重新加载，不会影响现有数据。"
    : hasFilters
      ? "可以调整搜索、收藏、文件夹或标签筛选。"
      : "发送第一条问题后，会话会同时出现在侧栏和历史页里。";
  const action = hasBootstrapError
    ? "reload-workspace"
    : hasFilters
      ? "open-history"
      : "new-chat";
  const actionLabel = hasBootstrapError
    ? "重新加载会话"
    : hasFilters
      ? "查看历史筛选"
      : "开始新对话";
  return [
    '<div class="sidebar__empty">',
    `<strong>${title}</strong>`,
    `<span>${description}</span>`,
    `<button class="sidebar__empty-action" type="button" data-sidebar-empty-action="${action}">${actionLabel}</button>`,
    "</div>",
  ].join("");
}

function renderSidebarConversationItems(conversations) {
  return conversations
    .map((conversation) => {
      const isSelected = state.activeConversationId === conversation.id;
      const isMenuOpen =
        state.contextMenu.open &&
        state.contextMenu.conversationId === conversation.id;
      const modeLabel = getConversationModeLabel(getConversationPrimaryMode(conversation));
      const timeLabel = formatHistoryTimestamp(conversation.updatedAt);
      const preview = buildSidebarConversationPreview(conversation) || "继续推进这个主题";
      return `
        <article class="conversation-item${isSelected ? " is-selected" : ""}${isMenuOpen ? " is-menu-open" : ""}">
          <button
            class="conversation-item__button"
            type="button"
            data-conversation-id="${conversation.id}"
            aria-current="${isSelected ? "page" : "false"}"
            title="${escapeHtml(conversation.title)}"
          >
            <span class="conversation-item__content">
              <span class="conversation-item__meta-row">
                <span class="conversation-item__meta conversation-item__meta--mode">${escapeHtml(modeLabel)}</span>
                ${timeLabel ? `<span class="conversation-item__meta conversation-item__meta--time">${escapeHtml(timeLabel)}</span>` : ""}
              </span>
              <span class="conversation-item__title">${escapeHtml(conversation.title)}</span>
              <span class="conversation-item__preview">${escapeHtml(preview)}</span>
            </span>
          </button>
          <button
            class="conversation-item__more"
            type="button"
            data-conversation-menu="${conversation.id}"
            aria-label="会话更多操作"
            aria-haspopup="menu"
            aria-expanded="${isMenuOpen ? "true" : "false"}"
            title="会话更多操作"
          >
            ${renderConversationMenuIcon()}
          </button>
        </article>
      `;
    })
    .join("");
}

function renderSidebar() {
  const visibleConversations = getHistoryVisibleConversations();
  const isPromptView = Boolean(state.promptPanelOpen);
  const isHistoryView = state.workspaceView === "history";
  const isFavoritesView = isHistoryView && state.historyScope === "favorites";
  const isMoreMenuOpen = Boolean(state.sidebarMoreMenuOpen);
  const showHistoryActive = !isPromptView && isHistoryView && !isFavoritesView;
  const showFavoritesActive = !isPromptView && isFavoritesView;

  elements.historyButton?.classList.toggle("is-active", showHistoryActive);
  elements.historyButton?.setAttribute("aria-current", showHistoryActive ? "page" : "false");
  elements.favoritesButton.classList.toggle("is-active", showFavoritesActive);
  elements.promptLibraryButton.classList.toggle("is-active", isPromptView);
  elements.sidebarMoreButton?.classList.toggle("is-active", isMoreMenuOpen);
  elements.sidebarMoreButton?.setAttribute(
    "aria-expanded",
    String(isMoreMenuOpen)
  );
  elements.historySectionTitle.textContent = "历史";
  elements.conversationCount.textContent = visibleConversations.length
    ? `${visibleConversations.length} 条`
    : "";
  if (elements.sidebarHistoryFilters) {
    elements.sidebarHistoryFilters.hidden = true;
  }
  elements.sidebarFolderTree.innerHTML = "";
  elements.sidebarTagFilters.innerHTML = "";

  if (!visibleConversations.length) {
    elements.conversationGroups.innerHTML = renderSidebarRecentEmptyState();
    return;
  }

  elements.conversationGroups.innerHTML = groupConversations(visibleConversations)
    .map(
      ([label, conversations]) => `
        <section class="conversation-group" aria-label="${escapeHtml(label)}">
          <p class="conversation-group__label">${escapeHtml(label)} · ${conversations.length}</p>
          <div class="conversation-group__list conversation-group__list--history">
            ${renderSidebarConversationItems(conversations)}
          </div>
        </section>
      `
    )
    .join("");
}

function renderHistoryPage() {
  if (!elements.historyPage || !elements.historyPageList) {
    return;
  }

  const isHistoryView = state.workspaceView === "history";
  elements.historyPage.hidden = !isHistoryView;

  if (!isHistoryView) {
    return;
  }

  const folderOptions = getHistoryFolderOptions();
  const tagOptions = [
    { id: "", label: "全部标签" },
    ...((state.organization?.tags || []).map((tag) => ({
      id: tag.id,
      label: tag.name,
    }))),
  ];
  const visibleConversations = getHistoryVisibleConversations();

  if (elements.historySearchInput && elements.historySearchInput.value !== state.historyQuery) {
    elements.historySearchInput.value = state.historyQuery;
  }

  if (elements.historyFolderMenuLabel) {
    elements.historyFolderMenuLabel.textContent = getHistoryFolderLabel(state.historyFolderId);
  }

  if (elements.historyFolderMenuButton) {
    elements.historyFolderMenuButton.setAttribute(
      "aria-expanded",
      String(Boolean(state.historyFolderMenuOpen))
    );
  }

  if (elements.historyFolderMenu) {
    const isFolderMenuOpen = Boolean(state.historyFolderMenuOpen);
    elements.historyFolderMenu.hidden = !isFolderMenuOpen;
    elements.historyFolderMenu.classList.toggle("is-present", isFolderMenuOpen);
    elements.historyFolderMenu.classList.toggle("is-open", isFolderMenuOpen);
    elements.historyFolderMenu.classList.remove("menu--opening", "menu--closing");
    elements.historyFolderMenu.innerHTML = [
      ...folderOptions.map((option) => {
        const active = option.id === state.historyFolderId;
        return `
          <button
            class="menu__item${active ? " menu__item--active" : ""}"
            type="button"
            role="menuitemradio"
            aria-checked="${active ? "true" : "false"}"
            data-history-folder-option="${escapeHtml(option.id)}"
          >
            <span class="menu__item-text">
              <strong>${escapeHtml(option.label)}</strong>
              <span>${active ? "当前文件夹" : "切换这个文件夹范围"}</span>
            </span>
          </button>
        `;
      }),
      '<div class="history-page__folder-menu-divider" role="presentation"></div>',
      `
        <button
          class="menu__item"
          type="button"
          role="menuitem"
          data-history-folder-create="true"
        >
          <span class="menu__item-text">
            <strong>新建文件夹</strong>
            <span>创建后立即切换到新文件夹</span>
          </span>
        </button>
      `,
    ].join("");
  }

  if (elements.historyTagSelect) {
    elements.historyTagSelect.innerHTML = tagOptions
      .map(
        (option) =>
          `<option value="${escapeHtml(option.id)}">${escapeHtml(option.label)}</option>`
      )
      .join("");
    elements.historyTagSelect.value = state.historyTagId || "";
  }

  if (elements.historySortSelect) {
    elements.historySortSelect.value = state.historySort;
  }

  elements.historyScopeButtons
    ?.querySelectorAll("[data-history-scope]")
    .forEach((button) => {
      const scope = button.getAttribute("data-history-scope") || "all";
      const active = scope === state.historyScope;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
  });

  const scopeLabel = state.historyScope === "favorites" ? "收藏" : "全部";
  elements.historyPageSummary.textContent = `共 ${visibleConversations.length} 条 · ${scopeLabel}`;

  if (!visibleConversations.length) {
    elements.historyPageList.innerHTML = [
      '<div class="history-page__empty">',
      "<strong>没有匹配的历史记录</strong>",
      "<span>可以调整搜索词、标签、文件夹或收藏筛选。</span>",
      '<button class="history-page__empty-action" type="button" data-history-empty-action="reset">重置筛选</button>',
      "</div>",
    ].join("");
    return;
  }

  elements.historyPageList.innerHTML = visibleConversations
    .map((conversation) => {
      const isSelected = state.activeConversationId === conversation.id;
      const isMenuOpen =
        state.contextMenu.open && state.contextMenu.conversationId === conversation.id;
      return `
        <article class="history-entry${isSelected ? " is-selected" : ""}${isMenuOpen ? " is-menu-open" : ""}">
          <div class="history-entry__main">
            <button
              class="history-entry__open"
              type="button"
              data-conversation-id="${conversation.id}"
            >
              <strong class="history-entry__title">${escapeHtml(conversation.title)}</strong>
              <span class="history-entry__preview">${escapeHtml(
                conversation.lastMessagePreview || "暂无摘要"
              )}</span>
            </button>
            <div class="history-entry__meta">
              <span class="history-entry__time">${escapeHtml(
                formatHistoryTimestamp(conversation.updatedAt)
              )}</span>
            </div>
          </div>
          <button
            class="history-entry__more"
            type="button"
            data-conversation-menu="${conversation.id}"
            aria-label="会话更多操作"
            aria-haspopup="menu"
            aria-expanded="${isMenuOpen ? "true" : "false"}"
            title="会话更多操作"
          >
            ${renderConversationMenuIcon()}
          </button>
        </article>
      `;
    })
    .join("");
}

function renderSidebarMoreMenu() {
  if (!elements.sidebarMoreMenu) {
    return;
  }

  if (!state.sidebarMoreMenuOpen) {
    elements.sidebarMoreMenu.innerHTML = "";
    return;
  }

  elements.sidebarMoreMenu.innerHTML = [
    '<button class="menu__item" type="button" role="menuitem" data-sidebar-more-action="organization">',
    '<span class="menu__item-text"><strong>组织管理</strong><span>整理文件夹和标签</span></span>',
    "</button>",
    '<button class="menu__item" type="button" role="menuitem" data-sidebar-more-action="overview">',
    '<span class="menu__item-text"><strong>工作台说明</strong><span>查看当前版本范围与使用方式</span></span>',
    "</button>",
  ].join("");
}

function renderModelMenuItems(activeModelId) {
  return models
    .map(
      (model) => `
        <button
          class="menu__item${model.id === activeModelId ? " menu__item--active" : ""}"
          type="button"
          role="menuitemradio"
          aria-checked="${model.id === activeModelId ? "true" : "false"}"
          data-model-id="${model.id}"
        >
          <span class="menu__item-text">
            <strong>${escapeHtml(model.label)}</strong>
            <span>${escapeHtml(model.description)}</span>
          </span>
        </button>
      `
    )
    .join("");
}

function shouldUseTopbarModelMenu() {
  // Keep model selection unified in the composer to avoid duplicate shell controls.
  return false;
}

function renderTopbar() {
  const activeConversation = getActiveConversation();
  const isHistoryView = state.workspaceView === "history";
  const isEmptyHome = !activeConversation && !isHistoryView;
  const isQuietDesktopHome = isEmptyHome && window.innerWidth > 767;
  const effectiveModelId = getEffectiveModelId();
  const effectiveModelLabel = getModelLabel(effectiveModelId);
  const showTopbarModelMenu = shouldUseTopbarModelMenu();
  const historyCount = isHistoryView ? getHistoryVisibleConversations().length : 0;
  const session = state.session || defaultState.session;
  const showSessionBadge = Boolean(session.authRequired);

  if (elements.topbarEyebrow) {
    elements.topbarEyebrow.textContent = isHistoryView
      ? `记录中心 · ${historyCount} 条`
      : activeConversation
        ? buildConversationTopbarMeta(activeConversation)
        : "";
    elements.topbarEyebrow.hidden = isEmptyHome;
  }

  if (elements.topbarTitleGroup) {
    elements.topbarTitleGroup.hidden =
      (isHistoryView && window.innerWidth > 767) || isQuietDesktopHome;
    elements.topbarTitleGroup.classList.toggle("topbar__title-group--quiet", isEmptyHome);
  }

  if (elements.sidebarToggle) {
    elements.sidebarToggle.hidden = isQuietDesktopHome;
  }

  elements.conversationTitle.textContent = isHistoryView
    ? "历史"
    : activeConversation
      ? activeConversation.title
      : "新对话";
  elements.conversationTitle.title = isHistoryView
    ? "历史"
    : activeConversation
      ? activeConversation.title
      : "新对话";
  elements.activeModelLabel.textContent = effectiveModelLabel;
  elements.composerActiveModelLabel.textContent = effectiveModelLabel;
  elements.modelMenuButton.setAttribute(
    "aria-expanded",
    String(Boolean(state.modelMenuOpen && showTopbarModelMenu))
  );
  elements.composerModelButton.setAttribute(
    "aria-expanded",
    String(Boolean(state.modelMenuOpen && !showTopbarModelMenu))
  );
  elements.userMenuButton.setAttribute("aria-expanded", String(Boolean(state.userMenuOpen)));

  if (elements.sessionBadge) {
    elements.sessionBadge.hidden = !showSessionBadge;
    elements.sessionBadge.textContent = session.authenticated ? "本地已保护" : "等待解锁";
    elements.sessionBadge.classList.toggle("is-authenticated", Boolean(session.authenticated));
    elements.sessionBadge.classList.toggle("is-locked", !session.authenticated);
  }

  elements.modelMenuContainer.hidden = !showTopbarModelMenu;
  elements.modelMenu.innerHTML = renderModelMenuItems(effectiveModelId);
  elements.composerModelMenu.innerHTML = renderModelMenuItems(effectiveModelId);
  elements.userMenu.innerHTML = [
    '<button class="menu__item" type="button" role="menuitem" data-user-action="overview"><span class="menu__item-text"><strong>工作台说明</strong><span>查看当前版本的能力边界与优化方向</span></span></button>',
    '<button class="menu__item" type="button" role="menuitem" data-user-action="prompt-library"><span class="menu__item-text"><strong>提示词模板</strong><span>打开提示词库，快速开始一段对话</span></span></button>',
    showSessionBadge
      ? `<button class="menu__item" type="button" role="menuitem" data-user-action="logout"><span class="menu__item-text"><strong>${
          session.authenticated ? "退出工作台" : "重新输入口令"
        }</strong><span>${
          session.authenticated ? "清除当前访问会话并重新锁定工作台" : "显示访问保护面板"
        }</span></span></button>`
      : "",
  ]
    .filter(Boolean)
    .join("");
}

function renderAuthGate() {
  if (!elements.authGate) {
    return;
  }

  const visible = isAuthGateVisible();
  const session = state.session || defaultState.session;
  elements.authGate.hidden = !visible;
  elements.authGate.classList.toggle("is-open", visible);
  elements.appShell?.classList.toggle("app-shell--auth-locked", visible);

  if (elements.authGateDescription) {
    elements.authGateDescription.textContent = session.pending
      ? "正在校验访问口令，请稍候。"
      : "当前实例已启用访问保护。输入口令后，历史会话、附件和联网核对结果才会加载。";
  }

  if (elements.authGateError) {
    const errorText = typeof session.error === "string" ? session.error.trim() : "";
    elements.authGateError.hidden = !errorText;
    elements.authGateError.textContent = errorText;
  }

  if (elements.authPasswordInput) {
    if (elements.authPasswordInput.value !== (session.password || "")) {
      elements.authPasswordInput.value = session.password || "";
    }
    elements.authPasswordInput.disabled = Boolean(session.pending);
  }

  if (elements.authSubmitButton) {
    elements.authSubmitButton.disabled = Boolean(session.pending) || !String(session.password || "").trim();
    elements.authSubmitButton.textContent = session.pending ? "正在验证..." : "进入工作台";
  }

  if (visible && !session.pending) {
    requestAnimationFrame(() => {
      if (elements.authPasswordInput && document.activeElement !== elements.authPasswordInput) {
        elements.authPasswordInput.focus();
      }
    });
  }
}

function syncLayerPhase(name, isOpen) {
  const currentPhase = runtime.layerPhases[name] || "closed";
  const nextOpen = Boolean(isOpen);
  const transitionDuration = runtime.prefersReducedMotion ? 0 : 220;

  if (runtime.layerTimers[name]) {
    window.clearTimeout(runtime.layerTimers[name]);
    runtime.layerTimers[name] = null;
  }

  if (nextOpen) {
    if (currentPhase === "open" || currentPhase === "opening") {
      return;
    }

    runtime.layerPhases[name] = "opening";
    requestAnimationFrame(() => {
      if (runtime.layerPhases[name] !== "opening") {
        return;
      }
      runtime.layerPhases[name] = "open";
      applyTransientLayerClasses();
    });
    return;
  }

  if (currentPhase === "closed" || currentPhase === "closing") {
    return;
  }

  runtime.layerPhases[name] = "closing";
  runtime.layerTimers[name] = window.setTimeout(() => {
    if (runtime.layerPhases[name] !== "closing") {
      return;
    }
    runtime.layerPhases[name] = "closed";
    runtime.layerTimers[name] = null;
    applyTransientLayerClasses();
  }, transitionDuration);
}

function setFloatingLayerState(element, phase, kind = "menu") {
  if (!element) return;

  const isPresent = phase !== "closed";
  const isOpen = phase === "open";
  const isOpening = phase === "opening";
  const isClosing = phase === "closing";
  const openingClass =
    kind === "panel"
      ? "panel--opening"
      : kind === "backdrop"
        ? "backdrop--opening"
        : kind === "sidebar"
          ? "sidebar--opening"
          : "menu--opening";
  const closingClass =
    kind === "panel"
      ? "panel--closing"
      : kind === "backdrop"
        ? "backdrop--closing"
        : kind === "sidebar"
          ? "sidebar--closing"
          : "menu--closing";

  element.hidden = !isPresent;
  element.classList.toggle("is-present", isPresent);
  element.classList.toggle("is-open", isOpen);
  element.classList.toggle(openingClass, isOpening);
  element.classList.toggle(closingClass, isClosing);
}

function applyTransientLayerClasses() {
    const isMobile = window.innerWidth <= 767;
    const dockedArtifactWorkspace = shouldDockArtifactWorkspace(state.artifactWorkspace.active);
    const useTopbarModelMenu = shouldUseTopbarModelMenu();
    const wantsMobileSidebar = isMobile && state.mobileSidebarOpen;
    const wantsPromptPanel = Boolean(state.promptPanelOpen);
    const wantsWorkbenchPanel = Boolean(state.workbenchPanelOpen);
    const wantsOrganizationPanel = Boolean(state.organizationPanel.open);
    const wantsArtifactWorkspace = Boolean(
      state.artifactWorkspace.open && state.artifactWorkspace.active
    );
    const wantsDockedArtifactWorkspace =
      wantsArtifactWorkspace && dockedArtifactWorkspace;
    const wantsFloatingArtifactWorkspace =
      wantsArtifactWorkspace && !dockedArtifactWorkspace;
  const wantsUserMenu = Boolean(state.userMenuOpen);
  const wantsTopModelMenu = Boolean(state.modelMenuOpen && useTopbarModelMenu);
  const wantsComposerModelMenu = Boolean(state.modelMenuOpen && !useTopbarModelMenu);
  const wantsContextMenu = Boolean(state.contextMenu.open && state.contextMenu.conversationId);
  const wantsSidebarMoreMenu = Boolean(state.sidebarMoreMenuOpen);

  syncLayerPhase("mobileSidebar", wantsMobileSidebar);
  syncLayerPhase("mobileBackdrop", wantsMobileSidebar);
  syncLayerPhase("promptPanel", wantsPromptPanel);
  syncLayerPhase("workbenchPanel", wantsWorkbenchPanel);
  syncLayerPhase("organizationPanel", wantsOrganizationPanel);
  syncLayerPhase("artifactWorkspace", wantsFloatingArtifactWorkspace);
  syncLayerPhase(
    "panelBackdrop",
    wantsPromptPanel ||
      wantsWorkbenchPanel ||
      wantsOrganizationPanel ||
      wantsFloatingArtifactWorkspace
  );
  syncLayerPhase("userMenu", wantsUserMenu);
  syncLayerPhase("topModelMenu", wantsTopModelMenu);
  syncLayerPhase("composerModelMenu", wantsComposerModelMenu);
  syncLayerPhase("contextMenu", wantsContextMenu);
  syncLayerPhase("sidebarMoreMenu", wantsSidebarMoreMenu);

  const mobileSidebarPhase = runtime.layerPhases.mobileSidebar;
  const mobileBackdropPhase = runtime.layerPhases.mobileBackdrop;
  const promptPanelPhase = runtime.layerPhases.promptPanel;
  const workbenchPanelPhase = runtime.layerPhases.workbenchPanel;
  const organizationPanelPhase = runtime.layerPhases.organizationPanel;
  const artifactWorkspacePhase = runtime.layerPhases.artifactWorkspace;
  const panelBackdropPhase = runtime.layerPhases.panelBackdrop;
  const userMenuPhase = runtime.layerPhases.userMenu;
  const topModelMenuPhase = runtime.layerPhases.topModelMenu;
  const composerModelMenuPhase = runtime.layerPhases.composerModelMenu;
  const contextMenuPhase = runtime.layerPhases.contextMenu;
  const sidebarMoreMenuPhase = runtime.layerPhases.sidebarMoreMenu;

  if (!isMobile) {
    elements.sidebar.hidden = false;
    elements.sidebar.classList.remove(
      "is-present",
      "is-open",
      "sidebar--opening",
      "sidebar--closing"
    );
  } else {
    setFloatingLayerState(elements.sidebar, mobileSidebarPhase, "sidebar");
  }

  setFloatingLayerState(elements.mobileBackdrop, mobileBackdropPhase, "backdrop");
  setFloatingLayerState(elements.panelBackdrop, panelBackdropPhase, "backdrop");
  setFloatingLayerState(elements.promptPanel, promptPanelPhase, "panel");
  setFloatingLayerState(elements.workbenchPanel, workbenchPanelPhase, "panel");
  setFloatingLayerState(elements.organizationPanel, organizationPanelPhase, "panel");
    if (dockedArtifactWorkspace) {
      elements.artifactWorkspace.hidden = false;
      elements.artifactWorkspace.classList.add("artifact-workspace--docked");
      elements.artifactWorkspace.classList.toggle(
        "artifact-workspace--docked-open",
        wantsDockedArtifactWorkspace
      );
      elements.artifactWorkspace.classList.remove(
        "is-present",
        "is-open",
        "panel--opening",
        "panel--closing"
      );
      elements.appShell?.classList.toggle(
        "app-shell--artifact-open",
        wantsDockedArtifactWorkspace
      );
    } else {
    elements.artifactWorkspace.classList.remove(
      "artifact-workspace--docked",
      "artifact-workspace--docked-open"
    );
    elements.appShell?.classList.remove("app-shell--artifact-open");
    setFloatingLayerState(elements.artifactWorkspace, artifactWorkspacePhase, "panel");
  }
  setFloatingLayerState(elements.userMenu, userMenuPhase, "menu");
  setFloatingLayerState(elements.modelMenu, topModelMenuPhase, "menu");
  setFloatingLayerState(elements.composerModelMenu, composerModelMenuPhase, "menu");
  setFloatingLayerState(elements.conversationMenu, contextMenuPhase, "menu");
  setFloatingLayerState(elements.sidebarMoreMenu, sidebarMoreMenuPhase, "menu");
}

function scheduleMountAnimation(forceReplay = false) {
  if (forceReplay) {
    elements.appShell?.classList.remove("is-mounted");
  }

  requestAnimationFrame(() => {
    elements.appShell?.classList.add("is-mounted");
  });
}

function buildMessageSignature(conversation, message, latestUser) {
  const latestAssistant = getLatestAssistantMessage(conversation);
  const problemPlanState = getProblemPlanState(conversation, message.id);
  const problemBlueprintState = getProblemBlueprintState(conversation, message.id);
  const insight = state.insightPanels[message.id] || null;
  const artifactState = getMessageArtifacts(message.content);
  const artifactSignature = artifactState.artifacts
    .map((artifact) => `${artifact.kind}:${hashString(artifact.rawCode)}`)
    .join("|");
  const solutionSheetSignature = artifactState.solutionSheet
    ? hashString(artifactState.solutionSheet.rawCode)
    : "";
  const attachmentSignature = (message.attachments || [])
    .map((attachment) =>
      [
        attachment.id || "",
        attachment.kind || "",
        attachment.name || "",
        hashString(attachment.previewUrl || attachment.url || attachment.dataUrl || ""),
      ].join(":")
    )
    .join("|");
  const sourceSignature = normalizeMessageSources(message.sources)
    .map((source) =>
      [
        source.id,
        hashString(source.title || ""),
        hashString(source.url || ""),
        hashString(source.domain || ""),
        hashString(source.snippet || ""),
      ].join(":")
    )
    .join("|");
  const searchMeta = getMessageSearchMeta(message.id);
  const transitionState = getHomeTransitionMessageState(message);

  return JSON.stringify({
    id: message.id,
    role: message.role,
    messageKind: message.messageKind || "standard",
    content: message.content,
    attachments: attachmentSignature,
    sources: sourceSignature,
    status: message.status,
    error: message.error,
    stopped: message.stopped,
    modelId: message.modelId || "",
    conversationModelId: conversation.modelId || "",
    activeModelId: state.activeModelId,
    thinkingSummary: message.thinkingSummary,
    thinkingMode: message.thinkingMode,
    thinkingActive: message.thinkingActive,
    searchStatus: normalizeMessageSearchStatus(message.searchStatus),
    searchMeta,
    solutionSheetSignature,
    searchSourcesExpanded: isSearchSourcesExpanded(message.id),
    problemPlanState: problemPlanState
      ? {
          pending: problemPlanState.pending,
          retryable: problemPlanState.retryable,
          used: problemPlanState.used,
          hasBlueprint: problemPlanState.hasBlueprint,
          userMessageId: problemPlanState.userMessage?.id || "",
          nextMessageId: problemPlanState.nextMessage?.id || "",
        }
      : null,
    problemBlueprintState: problemBlueprintState
      ? {
          pending: problemBlueprintState.pending,
          retryable: problemBlueprintState.retryable,
          used: problemBlueprintState.used,
          userMessageId: problemBlueprintState.userMessage?.id || "",
          nextMessageId: problemBlueprintState.nextMessage?.id || "",
        }
      : null,
    latestUserId: latestUser?.id || "",
    latestAssistantId: latestAssistant?.id || "",
    canEditUserMessage: message.role === "user" && !state.streamingTask,
    canRegenerate:
      message.role === "assistant" &&
      latestAssistant &&
      latestAssistant.id === message.id &&
      !state.streamingTask,
    conversationFavorited: Boolean(conversation.isFavorited),
    insight,
    artifactSignature,
    artifactJobs: {
      graph: getArtifactJob(message.id, "graph"),
      geometry: getArtifactJob(message.id, "geometry"),
    },
    artifactTransitions: {
      graph: getArtifactTransition(message.id, "graph"),
      geometry: getArtifactTransition(message.id, "geometry"),
    },
    homeTransition: transitionState,
  });
}

function renderMessageMarkup(conversation, message, index, latestUser) {
  const transitionState = getHomeTransitionMessageState(message);
  const suppressEnterAnimation =
    Boolean(transitionState) && isHomeConversationTransitionActive();
  const shouldAnimate =
    !runtime.prefersReducedMotion &&
    !runtime.animatedMessageIds.has(message.id) &&
    !suppressEnterAnimation;
  if (shouldAnimate) {
    runtime.animatedMessageIds.add(message.id);
  }

  const classNames = [
    "message",
    `message--${message.role}`,
    message.status === "error" ? "message--error" : "",
    transitionState?.hideRealUserBubble ? "message--home-launch-hidden" : "",
    shouldAnimate ? "message--entering" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const pills = [];
  if (message.status === "streaming") {
    pills.push('<span class="status-pill status-pill--streaming">生成中</span>');
  }
  if (message.stopped) {
    pills.push('<span class="status-pill">已停止</span>');
  }
  if (message.status === "error") {
    pills.push('<span class="status-pill status-pill--danger">生成失败</span>');
  }

  const assistantModelId =
    message.role === "assistant"
      ? message.modelId || conversation.modelId || state.activeModelId
      : "";
  const assistantModelLabel = assistantModelId ? getModelLabel(assistantModelId) : "";
  const artifactContext =
    message.status === "streaming" ? null : createMessageArtifactContext(message);
  const cleanContent = artifactContext
    ? artifactContext.cleanContent
    : getMessageArtifacts(message.content).cleanContent;
  const isProblemPlan = isProblemPlanMessage(message);
  const isProblemBlueprint = isProblemBlueprintMessage(message);
  const isProblemCard = isProblemPlan || isProblemBlueprint;
  const isProblemConversation = getConversationPrimaryMode(conversation) === "problem";
  const isProblemUserPrompt = message.role === "user" && isProblemConversation;
  const isProblemStandardAnswer = Boolean(
    message.role === "assistant" &&
      message.composerMode === "problem" &&
      message.messageKind === "standard"
  );
  const parsedProblemAnswer =
    isProblemStandardAnswer && message.status !== "streaming"
      ? parseProblemAnswerSections(cleanContent)
      : null;
  const labelClasses = [
    "message__label",
    transitionState?.assistantPending ? "message__label--pending" : "",
    transitionState?.assistantAwakening ? "message__label--awakening" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const messageLabel =
    message.role === "assistant"
      ? `<span class="${labelClasses}"><span class="message__label-text">AI</span><span class="message__label-model">${escapeHtml(assistantModelLabel)}</span></span>`
      : `<span class="${labelClasses}"><span class="message__label-text">你</span></span>`;
  const canEditUserMessage = message.role === "user" && !state.streamingTask;
  const bodyClasses = [
    "message__body",
    canEditUserMessage ? "message__body--editable" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const userInlineActions =
    message.role === "user" && !state.streamingTask
      ? renderUserInlineActions(message.id, canEditUserMessage)
      : "";
  const messageBodyContent = isProblemUserPrompt
    ? renderProblemPromptCard(conversation, message)
    : isProblemCard
      ? [
          pills.length || message.status === "streaming"
            ? `<div class="message__status-row">${pills.join("")}${message.status === "streaming" ? '<span class="message__stream-cursor" aria-hidden="true"></span>' : ""}</div>`
            : "",
          isProblemPlan
            ? renderProblemPlanCard(conversation, message)
            : renderProblemBlueprintCard(conversation, message),
          message.error ? `<p class="message__error">${escapeHtml(message.error)}</p>` : "",
        ].join("")
      : [
          renderThinkingPanel(message),
          pills.length || message.status === "streaming"
            ? `<div class="message__status-row">${pills.join("")}${message.status === "streaming" ? '<span class="message__stream-cursor" aria-hidden="true"></span>' : ""}</div>`
            : "",
          renderMessageSearchPanel(message),
          renderMessageAttachmentGallery(message),
          cleanContent
            ? message.status === "streaming"
              ? `<div class="message__markdown message__markdown--streaming"><div class="message__streaming-text" data-streaming-text-id="${message.id}">${renderStreamingStructuredContent(
                  cleanContent,
                  { field: "content", sources: message.sources }
                )}</div></div>`
              : parsedProblemAnswer?.ok
                ? renderProblemAnswerSections(message, parsedProblemAnswer, artifactContext)
                : `<div class="message__markdown">${renderMarkdown(cleanContent, {
                    messageId: message.id,
                    artifactContext,
                    sources: message.sources,
                  })}</div>`
            : "",
          message.error ? `<p class="message__error">${escapeHtml(message.error)}</p>` : "",
          renderMessageArtifactCards(message),
          renderMessageActions(conversation, message),
          renderInsightPanel(message.id),
        ].join("");

  return [
    `<article class="${classNames}" data-message-wrapper="${message.id}" data-message-id="${message.id}" style="--message-delay:${Math.min(index * 60, 240)}ms">`,
    '<div class="message__column">',
    messageLabel,
    message.role === "user"
      ? [
          '<div class="message__row message__row--user">',
          userInlineActions,
          `<div class="${bodyClasses}">`,
          messageBodyContent,
          "</div>",
          "</div>",
        ].join("")
      : [`<div class="${bodyClasses}">`, messageBodyContent, "</div>"].join(""),
    "</div>",
    "</article>",
  ].join("");
}

function patchThreadMessages(conversation) {
  const latestUser = getLatestUserMessage(conversation);
  const validIds = new Set();
  let previousNode = null;
  const enteringIds = [];

  conversation.messages.forEach((message, index) => {
    validIds.add(message.id);
    const signature = buildMessageSignature(conversation, message, latestUser);
    const existing = runtime.messageDomRegistry.get(message.id);
    let node = existing?.root && existing.root.isConnected ? existing.root : null;
    let shouldQueueEnhancements = false;

    if (!node || existing.signature !== signature) {
      const nextNode = createNodeFromHtml(renderMessageMarkup(conversation, message, index, latestUser));
      if (!nextNode) {
        return;
      }

      if (node) {
        node.replaceWith(nextNode);
      }

      node = nextNode;
      runtime.messageDomRegistry.set(message.id, {
        root: node,
        signature,
        status: message.status,
      });
      shouldQueueEnhancements = true;
      if (node.classList.contains("message--entering")) {
        enteringIds.push(message.id);
      }
    }

    if (!node.parentNode) {
      if (previousNode?.parentNode === elements.thread) {
        elements.thread.insertBefore(node, previousNode.nextSibling);
      } else {
        elements.thread.appendChild(node);
      }
    } else if (previousNode?.parentNode === elements.thread) {
      if (node.previousElementSibling !== previousNode) {
        elements.thread.insertBefore(node, previousNode.nextSibling);
      }
    } else if (elements.thread.firstElementChild !== node) {
      elements.thread.insertBefore(node, elements.thread.firstElementChild);
    }

    if (shouldQueueEnhancements) {
      queueMessageEnhancements(message, node);
    }

    previousNode = node;
  });

  runtime.messageDomRegistry.forEach((entry, messageId) => {
    if (validIds.has(messageId)) {
      return;
    }
    entry.root?.remove();
    runtime.messageDomRegistry.delete(messageId);
  });

  if (enteringIds.length && !runtime.prefersReducedMotion) {
    requestAnimationFrame(() => {
      enteringIds.forEach((messageId) => {
        const node = elements.thread.querySelector(`[data-message-id="${messageId}"]`);
        node?.classList.add("is-mounted");
      });
    });
  }
}

function renderThread() {
  const activeConversation = getActiveConversation();
  if (!activeConversation) {
    runtime.lastConversationId = null;
    runtime.animatedMessageIds.clear();
    resetThreadRegistry();
    elements.thread.innerHTML = "";
    return;
  }

  if (runtime.lastConversationId !== activeConversation.id) {
    runtime.lastConversationId = activeConversation.id;
    runtime.animatedMessageIds.clear();
    resetThreadRegistry();
    elements.thread.innerHTML = "";
  }

  if (state.threadLoadingConversationId === activeConversation.id) {
    resetThreadRegistry();
    const loadingModelLabel = getModelLabel(activeConversation.modelId || state.activeModelId);
    elements.thread.innerHTML = [
      '<article class="message message--assistant">',
      '<div class="message__column">',
      `<span class="message__label"><span class="message__label-text">AI</span><span class="message__label-model">${escapeHtml(loadingModelLabel)}</span></span>`,
      '<div class="message__body">',
      '<div class="message__status-row"><span class="status-pill status-pill--streaming">加载中</span></div>',
      renderThinkingWorkspace({
        title: "读取会话中",
        statusText: "正在同步历史消息",
        contentHtml: renderThinkingSkeleton(),
        isLoading: true,
      }),
      '</div>',
      '</div>',
      '</article>',
    ].join("");
    return;
  }

  if (!runtime.messageDomRegistry.size && elements.thread.children.length) {
    elements.thread.innerHTML = "";
  }

  patchThreadMessages(activeConversation);
  if (conversationHasOrphanedStreamingMessages(activeConversation)) {
    scheduleConversationRecovery(activeConversation.id);
  }
}

function renderConversationMenu() {
  const menuState = state.contextMenu;
  const phase = runtime.layerPhases.contextMenu || "closed";
  const conversationId =
    menuState.conversationId || runtime.contextMenuSnapshot.conversationId;

  if (phase === "closed" || !conversationId) {
    elements.conversationMenu.innerHTML = "";
    return;
  }

  const conversation = getConversationById(conversationId);
  if (!conversation) {
    elements.conversationMenu.innerHTML = "";
    return;
  }

  const top =
    menuState.open && menuState.conversationId
      ? menuState.top
      : runtime.contextMenuSnapshot.top;
  const left =
    menuState.open && menuState.conversationId
      ? menuState.left
      : runtime.contextMenuSnapshot.left;

  elements.conversationMenu.style.top = `${top}px`;
  elements.conversationMenu.style.left = `${left}px`;
  elements.conversationMenu.innerHTML = [
    `<button class="menu__item" type="button" role="menuitem" data-context-action="rename" data-conversation-id="${conversation.id}">`,
    '<span class="menu__item-text"><strong>重命名</strong><span>更新侧栏中的会话标题</span></span>',
    '</button>',
    `<button class="menu__item" type="button" role="menuitem" data-context-action="move-folder" data-conversation-id="${conversation.id}">`,
    '<span class="menu__item-text"><strong>移动到文件夹</strong><span>调整会话在侧边栏中的归类</span></span>',
    '</button>',
    `<button class="menu__item" type="button" role="menuitem" data-context-action="edit-tags" data-conversation-id="${conversation.id}">`,
    '<span class="menu__item-text"><strong>编辑标签</strong><span>为当前会话添加或移除标签</span></span>',
    '</button>',
    `<button class="menu__item" type="button" role="menuitem" data-context-action="favorite" data-conversation-id="${conversation.id}">`,
    `<span class="menu__item-text"><strong>${conversation.isFavorited ? "取消收藏" : "加入收藏"}</strong><span>${conversation.isFavorited ? "从收藏视图中移除" : "把重要对话保留到收藏视图"}</span></span>`,
    '</button>',
    `<button class="menu__item menu__item--danger" type="button" role="menuitem" data-context-action="delete" data-conversation-id="${conversation.id}">`,
    '<span class="menu__item-text"><strong>删除会话</strong><span>移除当前对话内容</span></span>',
    '</button>',
  ].join("");
}
function renderPromptPanel() {
  const templateCount = promptLibrary.length;
  elements.promptLibraryList.innerHTML = promptLibrary
    .map(
      (item, index) => `
        <button class="prompt-card" type="button" data-prompt-index="${index}">
          <span class="prompt-card__eyebrow">起步模板 ${String(index + 1).padStart(2, "0")}</span>
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.description)}</span>
          <span class="prompt-card__meta">${templateCount > 1 ? `点击后直接填入输入框` : "直接开始"}</span>
        </button>
      `
    )
    .join("");
}

function renderHeroSuggestions() {
  if (!elements.heroQuestionList) {
    return;
  }

  const templateSelection =
    state.selectedComposerTemplate?.source === "hero-toolbelt"
      ? getHeroToolTemplateSelection(state.selectedComposerTemplate.id)
      : null;
  const composerMode = normalizeComposerModeValue(state.composerMode);
  const surfaceMeta = getHeroStartSurfaceMeta(templateSelection, composerMode);
  const starterTemplates = getHeroStarterTemplates(templateSelection, composerMode);
  const activeToolId =
    typeof templateSelection?.id === "string" ? templateSelection.id.trim().toLowerCase() : "";
  const activeToolAttribute = activeToolId
    ? ` data-template-tool="${escapeHtml(activeToolId)}"`
    : "";
  const starterSetKey = getHeroStartSurfaceKey(templateSelection, composerMode);
  const starterCardMotionClass = starterSetKey === "default" ? " motion-stagger" : "";

  elements.heroQuestionList.dataset.label = surfaceMeta.starterLabel || "Starter Templates";
  elements.heroQuestionList.dataset.templateSet = starterSetKey;
  elements.heroQuestionList.innerHTML = starterTemplates.map(
    (item) => `
      <button
        class="suggestion-card${starterCardMotionClass}"
        type="button"
        data-starter-id="${escapeHtml(item.id)}"
        data-template-prompt="${escapeHtml(item.prompt)}"
        ${activeToolAttribute}
        title="${escapeHtml(item.title)}"
      >
        <span class="suggestion-card__eyebrow">${escapeHtml(item.eyebrow)}</span>
        <strong>${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.description)}</span>
        <span class="suggestion-card__hint">${escapeHtml(item.hint)}</span>
      </button>
    `
  ).join("");
}

function renderWorkbenchPanel() {
  if (!elements.workbenchPanelBody) {
    return;
  }

  const overviewItems = [
    { label: "当前重心", value: "对话主工作区" },
    { label: "优先链路", value: "输入 → 回答 → 沉淀" },
    { label: "设计原则", value: "克制、清晰、连续" },
  ];
  const sections = [
    {
      title: "当前定位",
      badge: "定位",
      description: "这里先专注把 AI 对话、题目求解和会话沉淀打磨完整，不把仍在建设中的平台流程塞进当前界面。",
      items: [
        {
          title: "独立学习工作台",
          description: "当前页面是可直接使用的学习工作台，不承担完整平台的课程编排、任务流和学习闭环。",
        },
        {
          title: "对话优先的信息结构",
          description: "会话、输入、历史和工作区是主轴，交互会继续参考 Cloud Code 这种对话优先的收口方式。",
        },
      ],
    },
    {
      title: "当前可用能力",
      badge: "能力",
      description: "现在这版已经适合日常提问、题目解析和素材辅助，而不是只做静态演示。",
      items: [
        {
          title: "普通对话",
          description: "适合研究、规划、总结、写作等开放任务，支持多轮追问和历史续聊。",
        },
        {
          title: "题目搜索",
          description: "支持文字、图片、文档输入，优先给思路、过程和结论，并联动右侧工作区。",
        },
        {
          title: "参考图生成",
          description: "图片模式可以上传参考图继续修改，适合做讲解配图或视觉草稿。",
        },
        {
          title: "会话沉淀",
          description: "支持历史、收藏、文件夹和标签，方便把高质量对话留在当前工作台内复用。",
        },
      ],
    },
    {
      title: "优化原则",
      badge: "原则",
      description: "后续对这个工作台的优化会继续遵守下面这组约束，避免重新做成另一个半成品平台。",
      chips: ["风格统一", "动效克制", "不影响现有功能", "桌面端优先"],
      items: [
        {
          title: "保持范围清晰",
          description: "未完成的平台能力不再以账户、设置、退出这类入口暴露出来，而是收敛成明确说明。",
        },
        {
          title: "围绕主链路迭代",
          description: "优先继续优化输入区、消息区、题目模式、历史与工作区，而不是额外堆入口数量。",
        },
      ],
    },
  ];

  elements.workbenchPanelBody.innerHTML = `
    <div class="workbench-panel__grid">
      <section class="organization-panel__section workbench-panel__section workbench-panel__section--overview">
        <div class="organization-panel__section-heading organization-panel__section-heading--compact">
          <div class="organization-panel__section-copy">
            <strong>工作台概览</strong>
            <span>这不是说明文档，而是当前产品边界和主链路的快速总览。</span>
          </div>
        </div>
        <div class="workbench-panel__overview-list">
          ${overviewItems
            .map(
              (item) => `
                <div class="workbench-panel__overview-item">
                  <span>${escapeHtml(item.label)}</span>
                  <strong>${escapeHtml(item.value)}</strong>
                </div>
              `
            )
            .join("")}
        </div>
      </section>
      ${sections
        .map((section) => {
          const chips = Array.isArray(section.chips) && section.chips.length
            ? `<div class="workbench-panel__chips">${section.chips
                .map((chip) => `<span class="workbench-panel__chip">${escapeHtml(chip)}</span>`)
                .join("")}</div>`
            : "";
          const items = Array.isArray(section.items) && section.items.length
            ? `<ul class="workbench-panel__list">${section.items
                .map(
                  (item) => `
                    <li class="workbench-panel__item">
                      <strong>${escapeHtml(item.title)}</strong>
                      <span>${escapeHtml(item.description)}</span>
                    </li>
                  `
                )
                .join("")}</ul>`
            : "";
          return `
            <section class="organization-panel__section workbench-panel__section">
              <div class="organization-panel__section-heading organization-panel__section-heading--compact">
                <div class="organization-panel__section-copy">
                  <span class="workbench-panel__section-badge">${escapeHtml(section.badge || "说明")}</span>
                  <strong>${escapeHtml(section.title)}</strong>
                  <span>${escapeHtml(section.description)}</span>
                </div>
              </div>
              ${chips}
              ${items}
            </section>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderOrganizationPanel() {
  const panelState = state.organizationPanel || createEmptyOrganizationPanelState();
  const conversation =
    getConversationById(panelState.conversationId) || getActiveConversation() || null;
  const folders = state.organization?.folders || [];
  const tags = state.organization?.tags || [];
  const selectedTagIds = new Set((conversation?.tags || []).map((tag) => tag.id));
  const titleByMode = {
    manage: "整理会话",
    "move-folder": "移动到文件夹",
    "edit-tags": "编辑标签",
  };
  const eyebrowByMode = {
    manage: "会话组织",
    "move-folder": "文件夹归类",
    "edit-tags": "标签管理",
  };

  elements.organizationPanelEyebrow.textContent =
    eyebrowByMode[panelState.mode] || "会话组织";
  elements.organizationPanelTitle.textContent =
    titleByMode[panelState.mode] || "整理会话";

  const summarySection = [
    '<section class="organization-panel__section organization-panel__section--summary">',
    '<div class="organization-panel__section-heading organization-panel__section-heading--compact">',
    '<div class="organization-panel__section-copy">',
    '<strong>当前整理范围</strong>',
    `<span>${conversation ? "直接调整当前会话的归类与标签。" : "管理全局文件夹和标签，保持会话库清晰。"} </span>`,
    "</div>",
    "</div>",
    '<div class="organization-panel__summary-grid">',
    `<div class="organization-panel__summary-item"><span>当前会话</span><strong>${escapeHtml(
      conversation?.title || "未选中"
    )}</strong></div>`,
    `<div class="organization-panel__summary-item"><span>文件夹</span><strong>${folders.length} 个</strong></div>`,
    `<div class="organization-panel__summary-item"><span>标签</span><strong>${tags.length} 个</strong></div>`,
    "</div>",
    "</section>",
  ].join("");

  const conversationSection = conversation
    ? [
        '<section class="organization-panel__section organization-panel__section--assignment">',
        '<div class="organization-panel__section-heading">',
        '<div class="organization-panel__section-copy">',
        '<strong>当前会话</strong>',
        `<span title="${escapeHtml(conversation.title)}">${escapeHtml(conversation.title)}</span>`,
        "</div>",
        "</div>",
        '<div class="organization-assignment">',
        '<div class="organization-assignment__group">',
        '<p class="organization-assignment__label">所属文件夹</p>',
        '<div class="organization-assignment__options">',
        `<button class="organization-option${!conversation.folderId ? " is-active" : ""}" type="button" data-org-assign-folder="" data-conversation-id="${conversation.id}">未分类</button>`,
        ...folders.map(
          (folder) => `
            <button
              class="organization-option${conversation.folderId === folder.id ? " is-active" : ""}"
              type="button"
              data-org-assign-folder="${folder.id}"
              data-conversation-id="${conversation.id}"
            >
              ${escapeHtml(folder.name)}
            </button>
          `
        ),
        "</div>",
        "</div>",
        '<div class="organization-assignment__group">',
        '<p class="organization-assignment__label">标签</p>',
        tags.length
          ? `<div class="organization-assignment__options">${tags
              .map(
                (tag) => `
                  <button
                    class="organization-option${selectedTagIds.has(tag.id) ? " is-active" : ""}"
                    type="button"
                    data-org-toggle-tag="${tag.id}"
                    data-conversation-id="${conversation.id}"
                  >
                    ${escapeHtml(tag.name)}
                  </button>
                `
              )
              .join("")}</div>`
          : [
              '<div class="organization-empty-note">',
              "<strong>还没有标签</strong>",
              "<span>可以先在下面创建，再回来勾选到当前会话。</span>",
              "</div>",
            ].join(""),
        "</div>",
        "</div>",
        "</section>",
      ].join("")
    : "";

  const folderSection = [
    '<section class="organization-panel__section organization-panel__section--manage">',
    '<div class="organization-panel__section-heading organization-panel__section-heading--compact">',
    '<div class="organization-panel__section-copy">',
    '<strong>文件夹</strong>',
    `<span>${folders.length ? `${folders.length} 个文件夹` : "把会话按主题收进文件夹"}</span>`,
    "</div>",
    '<button class="organization-panel__link" type="button" data-org-create-folder="true">新建</button>',
    "</div>",
    folders.length
      ? `<div class="organization-panel__manage-scroll"><div class="organization-manage-list">${folders
          .map(
            (folder) => `
              <div class="organization-manage-row">
                <div class="organization-manage-row__content">
                  <strong>${escapeHtml(folder.name)}</strong>
                  <span>${getSidebarFilterConversationCount(folder.id, state.historyTagId)} 条会话</span>
                </div>
                <div class="organization-manage-row__actions">
                  <button class="organization-manage-row__action" type="button" data-org-rename-folder="${folder.id}">重命名</button>
                  <button class="organization-manage-row__action organization-manage-row__action--danger" type="button" data-org-delete-folder="${folder.id}">删除</button>
                </div>
              </div>
            `
          )
          .join("")}</div></div>`
      : [
          '<div class="organization-empty-note">',
          "<strong>还没有创建文件夹</strong>",
          "<span>创建后可以直接把会话拖进去归类。</span>",
          "</div>",
        ].join(""),
    "</section>",
  ].join("");

  const tagSection = [
    '<section class="organization-panel__section organization-panel__section--manage">',
    '<div class="organization-panel__section-heading organization-panel__section-heading--compact">',
    '<div class="organization-panel__section-copy">',
    '<strong>标签</strong>',
    `<span>${tags.length ? `${tags.length} 个标签` : "用单个标签快速过滤会话"}</span>`,
    "</div>",
    '<button class="organization-panel__link" type="button" data-org-create-tag="true">新建</button>',
    "</div>",
    tags.length
      ? `<div class="organization-panel__manage-scroll"><div class="organization-manage-list">${tags
          .map(
            (tag) => `
              <div class="organization-manage-row">
                <div class="organization-manage-row__content">
                  <strong>${escapeHtml(tag.name)}</strong>
                  <span>${getSidebarFilterConversationCount(state.historyFolderId, tag.id)} 条结果</span>
                </div>
                <div class="organization-manage-row__actions">
                  <button class="organization-manage-row__action" type="button" data-org-rename-tag="${tag.id}">重命名</button>
                  <button class="organization-manage-row__action organization-manage-row__action--danger" type="button" data-org-delete-tag="${tag.id}">删除</button>
                </div>
              </div>
            `
          )
          .join("")}</div></div>`
      : [
          '<div class="organization-empty-note">',
          "<strong>还没有创建标签</strong>",
          "<span>创建后就能在侧边栏按标签快速过滤会话。</span>",
          "</div>",
        ].join(""),
    "</section>",
  ].join("");

  elements.organizationPanelBody.innerHTML = [summarySection, conversationSection, folderSection, tagSection]
    .filter(Boolean)
    .join("");
}

function createEmptySlashMenuState() {
  return {
    open: false,
    query: "",
    rangeStart: 0,
    rangeEnd: 0,
    activeIndex: 0,
    items: [],
  };
}

function getSlashMenuState() {
  if (!state.slashMenu || typeof state.slashMenu !== "object") {
    state.slashMenu = createEmptySlashMenuState();
  }
  return state.slashMenu;
}

function resetSlashMenuState() {
  state.slashMenu = createEmptySlashMenuState();
}

function focusComposerInputAt(position) {
  if (!elements.composerInput) {
    return;
  }

  const nextPosition = Math.max(0, Number(position) || 0);
  elements.composerInput.focus();
  elements.composerInput.setSelectionRange(nextPosition, nextPosition);
}

function getHeroToolTemplateSelection(toolId) {
  const key = typeof toolId === "string" ? toolId.trim().toLowerCase() : "";
  const template = key ? HERO_TOOL_TEMPLATE_META[key] : null;
  return template ? { ...template } : null;
}

function getHeroStartSurfaceKey(templateSelection, composerMode) {
  const templateId =
    typeof templateSelection?.id === "string" ? templateSelection.id.trim().toLowerCase() : "";
  const modeKey = normalizeComposerModeValue(composerMode);
  return (
    templateId || (modeKey === "image" || modeKey === "problem" ? modeKey : "default")
  );
}

function getHeroStartSurfaceMeta(templateSelection, composerMode) {
  const key = getHeroStartSurfaceKey(templateSelection, composerMode);
  return HERO_START_FLOW_META[key] || HERO_START_FLOW_META.default;
}

function getHeroStarterTemplates(templateSelection, composerMode) {
  const key = getHeroStartSurfaceKey(templateSelection, composerMode);
  return HERO_STARTER_TEMPLATE_SETS[key] || HERO_STARTER_TEMPLATE_SETS.default;
}

function syncHeroStartSurface(templateSelection, composerMode) {
  const meta = getHeroStartSurfaceMeta(templateSelection, composerMode);
  if (elements.heroFlowMode) {
    elements.heroFlowMode.textContent = meta.modeLabel;
  }
  if (elements.heroFlowDetail) {
    elements.heroFlowDetail.textContent = meta.detail;
  }
  if (elements.heroFlowCopy) {
    elements.heroFlowCopy.textContent = meta.summary;
  }
  if (elements.heroFlowSignals) {
    elements.heroFlowSignals.innerHTML = meta.signals
      .map((signal) => `<span class="hero__flow-signal">${escapeHtml(signal)}</span>`)
      .join("");
  }

  const activeToolId =
    typeof templateSelection?.id === "string" ? templateSelection.id.trim().toLowerCase() : "";
  elements.suggestionGrid?.querySelectorAll("[data-template-tool]").forEach((button) => {
    const isActive =
      activeToolId &&
      String(button.getAttribute("data-template-tool") || "").trim().toLowerCase() === activeToolId;
    button.classList.toggle("is-active", Boolean(isActive));
    button.setAttribute("aria-pressed", String(Boolean(isActive)));
  });
}

function getComposerTemplateSearchIntent(selection) {
  const normalizedIntent =
    typeof selection?.searchIntent === "string" ? selection.searchIntent.trim().toLowerCase() : "";
  if (normalizedIntent === "fact-check" || normalizedIntent === "research") {
    return normalizedIntent;
  }

  const templateId = typeof selection?.id === "string" ? selection.id.trim().toLowerCase() : "";
  if (templateId === "fact-check") {
    return "fact-check";
  }
  if (templateId === "deep-research") {
    return "research";
  }
  return "";
}

function clearComposerTemplateSelection() {
  state.selectedComposerTemplate = null;
}

function applyComposerTemplateSelection(selection, options = {}) {
  const nextSelection = selection ? { ...selection } : null;
  const requestedPrompt = String(options.prompt || "").trim();
  const preserveExistingInput = Boolean(options.preserveExistingInput);
  const existingInput = String(state.composerText || "");
  const nextPrompt =
    preserveExistingInput && existingInput.trim()
      ? existingInput
      : requestedPrompt ||
        (typeof nextSelection?.prompt === "string" ? nextSelection.prompt.trim() : "");

  if (!nextSelection && !nextPrompt) {
    return;
  }

  state.composerMode = "chat";
  state.composerAutoRouteDismissedSignature = "";
  state.selectedComposerTemplate = nextSelection;
  state.composerText = nextPrompt;
  saveAndRender();
  focusComposerInputAt(nextPrompt.length);
}

function fillComposerTemplate(prompt, selection) {
  const nextPrompt = String(prompt || "").trim();
  if (!nextPrompt) {
    return;
  }

  applyComposerTemplateSelection(selection, { prompt: nextPrompt });
}

function syncComposerShellMount(showEmptyLayout) {
  const target = showEmptyLayout ? elements.heroComposerSlot : elements.composerDock;
  if (!target || !elements.composerShell) {
    return;
  }

  if (elements.composerShell.parentElement !== target) {
    target.appendChild(elements.composerShell);
  }
}

function findComposerSlashContext(text, caretIndex) {
  const source = String(text || "");
  const safeCaret = Math.max(0, Math.min(Number(caretIndex) || 0, source.length));
  let rangeStart = safeCaret;
  let rangeEnd = safeCaret;

  while (rangeStart > 0 && !/\s/.test(source[rangeStart - 1])) {
    rangeStart -= 1;
  }

  while (rangeEnd < source.length && !/\s/.test(source[rangeEnd])) {
    rangeEnd += 1;
  }

  const token = source.slice(rangeStart, rangeEnd);
  if (!token.startsWith("/")) {
    return null;
  }

  return {
    query: token.slice(1),
    token,
    rangeStart,
    rangeEnd,
  };
}

function getFilteredSlashMenuItems(query) {
  const normalizedQuery = normalizeSlashSearchValue(query);
  if (!normalizedQuery) {
    return slashMenuItems.slice();
  }

  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  return slashMenuItems.filter((item) =>
    terms.every((term) => (item.searchText || "").includes(term))
  );
}

function closeCompetingLayersForSlashMenu() {
  let changed = false;

  if (state.promptPanelOpen) {
    state.promptPanelOpen = false;
    changed = true;
  }

  if (state.workbenchPanelOpen) {
    state.workbenchPanelOpen = false;
    changed = true;
  }

  if (state.modelMenuOpen || state.userMenuOpen || state.contextMenu.open) {
    state.modelMenuOpen = false;
    state.userMenuOpen = false;
    state.contextMenu.open = false;
    state.contextMenu.conversationId = null;
    changed = true;
  }

  if (changed) {
    applyTransientLayerClasses();
    renderConversationMenu();
    syncSidebarState();
  }
}

function syncSlashMenuState() {
  const slashState = getSlashMenuState();

  if (!state.composerFocused || state.streamingTask) {
    resetSlashMenuState();
    return;
  }

  const selectionStart = elements.composerInput?.selectionStart;
  const context = findComposerSlashContext(state.composerText, selectionStart);
  if (!context) {
    resetSlashMenuState();
    return;
  }

  const nextItems = getFilteredSlashMenuItems(context.query);
  if (!nextItems.length) {
    resetSlashMenuState();
    return;
  }

  closeCompetingLayersForSlashMenu();

  const activeItemId = slashState.items?.[slashState.activeIndex]?.id || "";
  slashState.open = true;
  slashState.query = context.query;
  slashState.rangeStart = context.rangeStart;
  slashState.rangeEnd = context.rangeEnd;
  slashState.items = nextItems;

  const retainedIndex = activeItemId
    ? nextItems.findIndex((item) => item.id === activeItemId)
    : -1;
  slashState.activeIndex =
    retainedIndex >= 0 ? retainedIndex : Math.min(slashState.activeIndex || 0, nextItems.length - 1);
}

function getActiveSlashMenuItem() {
  const slashState = getSlashMenuState();
  if (!slashState.open || !slashState.items.length) {
    return null;
  }

  return slashState.items[slashState.activeIndex] || slashState.items[0] || null;
}

function moveSlashMenuSelection(direction) {
  const slashState = getSlashMenuState();
  if (!slashState.open || !slashState.items.length) {
    return;
  }

  const nextIndex = Math.max(
    0,
    Math.min(slashState.items.length - 1, slashState.activeIndex + direction)
  );
  slashState.activeIndex = nextIndex;
  syncComposer();
}

function replaceComposerSlashToken(replacement) {
  const slashState = getSlashMenuState();
  const source = String(state.composerText || "");
  let before = source.slice(0, slashState.rangeStart);
  let after = source.slice(slashState.rangeEnd);
  const nextReplacement = String(replacement || "");

  if (!nextReplacement && /\s$/.test(before) && /^\s/.test(after)) {
    before = before.slice(0, -1);
  }

  return {
    text: `${before}${nextReplacement}${after}`,
    caretIndex: before.length + nextReplacement.length,
  };
}

function triggerComposerAttachmentAction(action, options = {}) {
  const { renderNow = true } = options;
  if (renderNow) {
    saveAndRender();
  } else {
    syncComposer();
  }

  if (action === "mixed") {
    elements.composerAttachmentInput?.click();
    return;
  }

  if (action === "image") {
    elements.composerImageInput?.click();
    return;
  }

  if (action === "video") {
    elements.composerVideoInput?.click();
  }
}

function applySlashMenuItem(item) {
  if (!item) {
    return;
  }

  const nextComposerState =
    item.kind === "template" ? replaceComposerSlashToken(item.prompt || "") : replaceComposerSlashToken("");

  state.composerText = nextComposerState.text;
  resetSlashMenuState();

  if (item.kind === "template") {
    saveAndRender();
    focusComposerInputAt(nextComposerState.caretIndex);
    return;
  }

  if (item.action === "open-prompt-panel") {
    togglePromptPanel(true);
    return;
  }

  triggerComposerAttachmentAction(item.action, { renderNow: true });
}

function renderSlashMenu() {
  if (!elements.composerSlashMenu) {
    return;
  }

  const slashState = getSlashMenuState();
  const items = slashState.open ? slashState.items : [];
  const hasItems = items.length > 0;

  elements.composerSlashMenu.hidden = !hasItems;
  elements.composerSlashMenu.classList.toggle("is-open", hasItems);

  if (!hasItems) {
    elements.composerSlashMenu.innerHTML = "";
    return;
  }

  const groups = [
    { label: "提示模板", items: items.filter((item) => item.kind === "template") },
    { label: "快捷动作", items: items.filter((item) => item.kind === "action") },
  ].filter((group) => group.items.length);

  let optionIndex = 0;
  elements.composerSlashMenu.innerHTML = groups
    .map((group) => {
      const groupHtml = group.items
        .map((item) => {
          const itemIndex = optionIndex;
          optionIndex += 1;
          const isActive = itemIndex === slashState.activeIndex;
          return [
            `<button class="composer-slash-menu__item${isActive ? " is-active" : ""}" type="button" role="option" id="composerSlashOption-${escapeHtml(
              item.id
            )}" aria-selected="${isActive ? "true" : "false"}" data-slash-index="${itemIndex}">`,
            '<span class="composer-slash-menu__item-main">',
            `<strong>${escapeHtml(item.label)}</strong>`,
            `<span>${escapeHtml(item.description)}</span>`,
            "</span>",
            `<span class="composer-slash-menu__item-kind">${item.kind === "template" ? "模板" : "动作"}</span>`,
            "</button>",
          ].join("");
        })
        .join("");

      return [
        '<section class="composer-slash-menu__group" role="presentation">',
        `<p class="composer-slash-menu__group-title">${escapeHtml(group.label)}</p>`,
        groupHtml,
        "</section>",
      ].join("");
    })
    .join("");
}

function isVisualizationArtifactDescriptor(descriptor) {
  return Boolean(descriptor && VISUALIZATION_KINDS.has(descriptor.kind));
}

function parseDelimitedText(source, delimiter = ",") {
  const text = String(source || "");
  if (!text.trim()) {
    return [];
  }

  const rows = [];
  let row = [];
  let cell = "";
  let insideQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const nextCharacter = text[index + 1];

    if (character === '"') {
      if (insideQuotes && nextCharacter === '"') {
        cell += '"';
        index += 1;
      } else {
        insideQuotes = !insideQuotes;
      }
      continue;
    }

    if (!insideQuotes && character === delimiter) {
      row.push(cell);
      cell = "";
      continue;
    }

    if (!insideQuotes && (character === "\n" || character === "\r")) {
      if (character === "\r" && nextCharacter === "\n") {
        index += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += character;
  }

  row.push(cell);
  rows.push(row);

  return rows
    .map((cells) => cells.map((value) => String(value || "")))
    .filter((cells, index, list) => {
      const hasContent = cells.some((value) => value.trim());
      if (hasContent) {
        return true;
      }
      return index === 0 && list.length === 1;
    });
}

function isPlainRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function renderArtifactDataTable(headers, rows) {
  const safeHeaders = Array.isArray(headers) ? headers : [];
  const safeRows = Array.isArray(rows) ? rows : [];

  if (!safeHeaders.length && !safeRows.length) {
    return '<div class="artifact-workspace__empty">当前内容暂时没有可展示的结构化表格。</div>';
  }

  return [
    '<div class="artifact-pane artifact-pane--table">',
    '<div class="table-wrap table-wrap--workspace">',
    "<table>",
    safeHeaders.length
      ? `<thead><tr>${safeHeaders
          .map((header) => `<th>${escapeHtml(header)}</th>`)
          .join("")}</tr></thead>`
      : "",
    safeRows.length
      ? `<tbody>${safeRows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`
          )
          .join("")}</tbody>`
      : "",
    "</table>",
    "</div>",
    "</div>",
  ].join("");
}

function renderArtifactCodePane(source, language = "text") {
  return [
    `<div class="artifact-pane artifact-pane--code" data-artifact-pane="${escapeHtml(
      language || "text"
    )}">`,
    '<div class="artifact-pane__code">',
    `<pre><code class="language-${escapeHtml(language || "text")}">${escapeHtml(
      source || ""
    )}</code></pre>`,
    "</div>",
    "</div>",
  ].join("");
}

function renderSolutionSheetPane(descriptor) {
  return [
    '<div class="artifact-pane artifact-pane--solution-sheet">',
    '<div class="solution-sheet">',
    '<div class="solution-sheet__page">',
    '<div class="solution-sheet__paper">',
    '<span class="solution-sheet__gutter" aria-hidden="true"></span>',
    `<div class="message__markdown solution-sheet__markdown">${renderMarkdown(descriptor.source || "", {
      messageId: descriptor.messageId || "",
    })}</div>`,
    "</div>",
    "</div>",
    "</div>",
    "</div>",
  ].join("");
}

function renderArtifactWorkspaceBodyContent(descriptor) {
  if (!descriptor) {
    return '<div class="artifact-workspace__empty">打开消息里的代码、表格或图形卡片，在这里查看独立预览。</div>';
  }

  if (isVisualizationArtifactDescriptor(descriptor)) {
    return renderArtifactWorkspaceCard(descriptor);
  }

  if (descriptor.kind === "table") {
    return [
      '<div class="artifact-pane artifact-pane--table">',
      renderMarkdown(descriptor.source || "", { skipMath: true }),
      "</div>",
    ].join("");
  }

  if (descriptor.kind === "json") {
    try {
      const parsed = JSON.parse(descriptor.source || "");
      if (Array.isArray(parsed) && parsed.length && parsed.every((item) => isPlainRecord(item))) {
        const headers = Array.from(
          parsed.reduce((keys, item) => {
            Object.keys(item).forEach((key) => keys.add(key));
            return keys;
          }, new Set())
        );
        const rows = parsed.map((item) => headers.map((header) => String(item[header] ?? "")));
        return renderArtifactDataTable(headers, rows);
      }

      return renderArtifactCodePane(
        JSON.stringify(parsed, null, 2),
        descriptor.language || "json"
      );
    } catch (error) {
      return renderArtifactCodePane(descriptor.source || "", descriptor.language || "json");
    }
  }

  if (descriptor.kind === "csv" || descriptor.kind === "tsv") {
    const rows = parseDelimitedText(descriptor.source || "", descriptor.kind === "tsv" ? "\t" : ",");
    if (rows.length >= 1) {
      const [headers, ...bodyRows] = rows;
      return renderArtifactDataTable(headers, bodyRows);
    }
    return renderArtifactCodePane(descriptor.source || "", descriptor.language || descriptor.kind);
  }

  if (descriptor.kind === "mermaid") {
    return [
      '<div class="artifact-pane artifact-pane--mermaid">',
      '<div class="artifact-pane__mermaid-shell">',
      '<div class="artifact-pane__mermaid" data-artifact-mermaid-host></div>',
      '<p class="artifact-pane__status" data-artifact-mermaid-status>正在渲染 Mermaid 图表</p>',
      "</div>",
      "</div>",
    ].join("");
  }

  if (descriptor.kind === "solution-sheet") {
    return renderSolutionSheetPane(descriptor);
  }

  return renderArtifactCodePane(descriptor.source || "", descriptor.language || "text");
}

function syncArtifactWorkspaceHeaderState(descriptor) {
  const workspaceMeta = getArtifactWorkspaceMeta(descriptor);
  const visualizationPhase =
    descriptor && isVisualizationArtifactDescriptor(descriptor)
      ? getVisualizationState(descriptor.id).workspacePhase
      : "";
  const activeVisualizationEntry =
    descriptor && isVisualizationArtifactDescriptor(descriptor)
      ? runtime.visualizationBoards.get(descriptor.id)
      : null;
  const canReset = Boolean(
    workspaceMeta.showReset &&
      visualizationPhase === "ready" &&
      activeVisualizationEntry?.kind !== "static"
  );

  elements.artifactWorkspaceReset.hidden = !canReset;
  elements.artifactWorkspaceReset.disabled = !canReset;
  elements.artifactWorkspaceCopy.disabled = !descriptor;
  elements.artifactWorkspaceCopy.textContent = workspaceMeta.copyLabel;
  if (elements.artifactWorkspaceEyebrow) {
    elements.artifactWorkspaceEyebrow.textContent = workspaceMeta.eyebrow;
  }
  elements.artifactWorkspaceTitle.textContent = descriptor?.title || "内容预览";
  elements.artifactWorkspaceSubtitle.textContent = workspaceMeta.subtitle;
}

function getArtifactWorkspaceMeta(descriptor) {
  if (!descriptor) {
    return {
      eyebrow: "交互工作区",
      subtitle: "在右侧查看更宽的代码、数据和图表内容",
      copyLabel: "复制内容",
      copyMessage: "内容已复制",
      showReset: false,
    };
  }

  if (descriptor.kind === "solution-sheet") {
    return {
      eyebrow: "标准解法",
      subtitle: descriptor.subtitle || "在独立阅读视图查看考试规范版完整书写",
      copyLabel: "复制解法",
      copyMessage: "标准解法已复制",
      showReset: false,
    };
  }

  if (isVisualizationArtifactDescriptor(descriptor)) {
    return {
      eyebrow: "交互工作区",
      subtitle: descriptor.subtitle || "在独立图板中查看与操作图形",
      copyLabel: "复制配置",
      copyMessage: "图形配置已复制",
      showReset: true,
    };
  }

  return {
    eyebrow: "内容工作区",
    subtitle: descriptor.subtitle || "在独立工作区查看这条回复里的独立内容",
    copyLabel: "复制内容",
    copyMessage: "内容已复制",
    showReset: false,
  };
}

function getArtifactWorkspaceTabId(artifactId = "") {
  return `artifactWorkspaceTab-${hashString(artifactId || "empty")}`;
}

function getArtifactWorkspacePanelId() {
  return "artifactWorkspaceBody";
}

function focusArtifactWorkspaceTabButton(artifactId = "") {
  if (!elements.artifactWorkspaceTabs || !artifactId) {
    return;
  }
  const tabButton = elements.artifactWorkspaceTabs.querySelector(
    `[data-action="switch-artifact"][data-artifact-id="${escapeHtml(artifactId)}"]`
  );
  if (tabButton instanceof HTMLElement) {
    tabButton.focus();
  }
}

function switchArtifactWorkspaceDescriptor(descriptor, options = {}) {
  if (!descriptor) {
    return;
  }
  const { restoreTabFocus = false } = options;
  state.artifactWorkspace.active = descriptor;
  saveAndRender();
  if (restoreTabFocus) {
    requestAnimationFrame(() => {
      focusArtifactWorkspaceTabButton(descriptor.id);
    });
  }
}

function renderArtifactWorkspaceTabs(groupItems, activeArtifactId) {
  if (!elements.artifactWorkspaceTabs) {
    return;
  }

  const items = Array.isArray(groupItems) ? groupItems : [];
  elements.artifactWorkspaceTabs.hidden = items.length <= 1;
  elements.artifactWorkspaceTabs.setAttribute("aria-hidden", String(items.length <= 1));
  elements.artifactWorkspaceTabs.innerHTML = items
    .map((descriptor) => {
      const isActive = descriptor.id === activeArtifactId;
      const tabId = getArtifactWorkspaceTabId(descriptor.id);
      return [
        `<button class="artifact-workspace__tab${
          isActive ? " is-active" : ""
        }" id="${tabId}" type="button" role="tab" tabindex="${
          isActive ? "0" : "-1"
        }" aria-selected="${isActive ? "true" : "false"}" aria-controls="${getArtifactWorkspacePanelId()}" data-action="switch-artifact" data-message-id="${escapeHtml(
          descriptor.messageId || ""
        )}" data-artifact-id="${escapeHtml(descriptor.id)}">`,
        `<span class="artifact-workspace__tab-kind">${escapeHtml(
          getArtifactKindLabel(descriptor.kind)
        )}</span>`,
        `<span class="artifact-workspace__tab-label">${escapeHtml(descriptor.title)}</span>`,
        "</button>",
      ].join("");
    })
    .join("");
}

function scheduleMermaidRetry() {
  if (runtime.mermaidRetryId) {
    return;
  }

  runtime.mermaidRetryId = window.setTimeout(() => {
    runtime.mermaidRetryId = null;
    syncArtifactWorkspace();
  }, 240);
}

function isMermaidRuntimeReady() {
  return Boolean(window.mermaid?.render);
}

async function mountMermaidArtifact(descriptor) {
  const host = elements.artifactWorkspaceBody?.querySelector("[data-artifact-mermaid-host]");
  const statusNode = elements.artifactWorkspaceBody?.querySelector("[data-artifact-mermaid-status]");

  if (!host || !statusNode || !descriptor) {
    return;
  }

  if (!isMermaidRuntimeReady()) {
    statusNode.textContent = "正在加载 Mermaid 渲染器";
    scheduleMermaidRetry();
    return;
  }

  try {
    statusNode.textContent = "正在生成图表";
    const renderResult = await window.mermaid.render(
      `mermaid-${descriptor.id}`,
      descriptor.source || ""
    );

    if (
      !state.artifactWorkspace.open ||
      state.artifactWorkspace.active?.id !== descriptor.id ||
      !host.isConnected
    ) {
      return;
    }

    host.innerHTML = renderResult?.svg || "";
    host.dataset.mermaidRendered = descriptor.id;
    if (typeof renderResult?.bindFunctions === "function") {
      renderResult.bindFunctions(host);
    }
    statusNode.textContent = "Mermaid 图表已渲染";
    statusNode.classList.remove("is-error");
  } catch (error) {
    console.error("Mermaid render failed", error);
    host.innerHTML = renderArtifactCodePane(descriptor.source || "", descriptor.language || "mermaid");
    host.dataset.mermaidRendered = descriptor.id;
    highlightCodeInRoot(host);
    statusNode.textContent =
      error instanceof Error ? error.message : "Mermaid 图表渲染失败";
    statusNode.classList.add("is-error");
  }
}

function clearArtifactWorkspaceRuntime() {
  runtime.artifactWorkspaceEnhancementToken =
    (runtime.artifactWorkspaceEnhancementToken || 0) + 1;
  if (runtime.artifactWorkspaceEnhancementRefreshId) {
    cancelAnimationFrame(runtime.artifactWorkspaceEnhancementRefreshId);
    runtime.artifactWorkspaceEnhancementRefreshId = null;
  }
  if (runtime.artifactWorkspaceEnhancementTimerId) {
    window.clearTimeout(runtime.artifactWorkspaceEnhancementTimerId);
    runtime.artifactWorkspaceEnhancementTimerId = null;
  }

  if (runtime.activeArtifactCardId) {
    destroyVisualizationCard(runtime.activeArtifactCardId);
    runtime.activeArtifactCardId = null;
  }

  if (elements.artifactWorkspaceBody) {
    delete elements.artifactWorkspaceBody.dataset.activeArtifactId;
    delete elements.artifactWorkspaceBody.dataset.activeArtifactKind;
    elements.artifactWorkspaceBody.innerHTML = "";
  }
}

function closeArtifactWorkspace(options = {}) {
  const { renderNow = true, restoreFocus = renderNow } = options;
  state.artifactWorkspace.open = false;
  state.artifactWorkspace.active = null;
  clearArtifactWorkspaceRuntime();
  if (renderNow) {
    saveAndRender();
  }
  if (restoreFocus) {
    restoreOverlayFocus("artifactWorkspace");
  }
}

function buildArtifactDescriptor(card) {
  const cardId = card?.getAttribute("data-visualization-card");
  const kind = card?.getAttribute("data-visualization-kind");
  const encodedSpec = card?.getAttribute("data-visualization-spec");
  const messageId =
    card?.getAttribute("data-message-id") ||
    card?.closest("[data-message-id]")?.getAttribute("data-message-id") ||
    "";
  if (!cardId || !kind || !encodedSpec) {
    return null;
  }

  const resolvedDescriptor = resolveMessageArtifactDescriptor(messageId, cardId);
  if (resolvedDescriptor) {
    return resolvedDescriptor;
  }

  try {
    const spec = decodeDataAttribute(encodedSpec);
    return {
      id: cardId,
      messageId,
      kind,
      title: getVisualizationTitle(kind, spec),
      subtitle: getVisualizationSubtitle(kind, "workspace"),
      summary: summarizeVisualizationSpec(kind, spec),
      language: kind,
      source: "",
      copyPayload: JSON.stringify(spec, null, 2),
      groupId: getArtifactGroupId(messageId || ""),
      groupTitle: "这条回复中的内容",
      payload: spec,
      spec,
    };
  } catch (error) {
    console.error("Artifact descriptor decode failed", error);
    return null;
  }
}

function openArtifactWorkspace(descriptor) {
  if (!descriptor) {
    return;
  }
  const wasOpen = Boolean(state.artifactWorkspace.open);
  const shouldFocusAsModal = !shouldDockArtifactWorkspace(descriptor);
  if (!wasOpen && shouldFocusAsModal) {
    rememberOverlayFocusReturnTarget("artifactWorkspace");
  }

  const isVisualization = isVisualizationArtifactDescriptor(descriptor);
  const shouldResetVisualization =
    isVisualization && state.artifactWorkspace.active?.id !== descriptor.id;

  if (shouldResetVisualization) {
    const stateSnapshot = getVisualizationState(descriptor.id);
    stateSnapshot.bbox = null;
    stateSnapshot.sliderValues = {};
  }

  if (isVisualization) {
    const stateSnapshot = getVisualizationState(descriptor.id);
    stateSnapshot.workspacePhase = "booting";
    stateSnapshot.workspaceError = "";
    stateSnapshot.workspaceMounting = false;
  }

  state.artifactWorkspace.open = true;
  state.artifactWorkspace.active = descriptor;
  state.promptPanelOpen = false;
  state.workbenchPanelOpen = false;
  resetSlashMenuState();
  state.mobileSidebarOpen = false;
  closeMenus();
  saveAndRender();
  if (!wasOpen && shouldFocusAsModal) {
    focusOverlaySurface("artifactWorkspace");
  }
}

function resetActiveArtifactWorkspace() {
  const descriptor = state.artifactWorkspace.active;
  if (!isVisualizationArtifactDescriptor(descriptor)) {
    return;
  }

  const stateSnapshot = getVisualizationState(descriptor.id);
  stateSnapshot.bbox = null;
  stateSnapshot.sliderValues = {};
  stateSnapshot.workspacePhase = "booting";
  stateSnapshot.workspaceError = "";
  stateSnapshot.workspaceMounting = false;
  destroyVisualizationCard(descriptor.id);
  runtime.activeArtifactCardId = null;
  syncArtifactWorkspace();
}

function resolveActiveArtifactWorkspaceState() {
  const activeConversation = getActiveConversation();
  let descriptor = state.artifactWorkspace.open ? state.artifactWorkspace.active : null;

  if (!descriptor || !activeConversation) {
    return {
      descriptor: null,
      groupItems: [],
    };
  }

  const sourceMessage = activeConversation.messages?.find(
    (message) => message.id === descriptor.messageId
  );

  if (!sourceMessage) {
    state.artifactWorkspace.open = false;
    state.artifactWorkspace.active = null;
    return {
      descriptor: null,
      groupItems: [],
    };
  }

  const groupItems = getMessageArtifactDescriptors(sourceMessage);
  if (!groupItems.length) {
    state.artifactWorkspace.open = false;
    state.artifactWorkspace.active = null;
    return {
      descriptor: null,
      groupItems: [],
    };
  }

  const resolvedDescriptor =
    groupItems.find((item) => item.id === descriptor.id) ||
    groupItems.find((item) => item.kind === descriptor.kind && item.title === descriptor.title) ||
    groupItems[0] ||
    null;

  if (!resolvedDescriptor) {
    state.artifactWorkspace.open = false;
    state.artifactWorkspace.active = null;
    return {
      descriptor: null,
      groupItems: [],
    };
  }

  state.artifactWorkspace.active = resolvedDescriptor;
  return {
    descriptor: resolvedDescriptor,
    groupItems,
  };
}

async function mountVisualizationWorkspaceCard(descriptor, card) {
  const boardHost = card?.querySelector("[data-visualization-board]");
  if (!descriptor || !card || !boardHost) {
    return;
  }

  const stateSnapshot = getVisualizationState(descriptor.id);
  if (stateSnapshot.workspaceMounting) {
    return;
  }

  const mountToken = (stateSnapshot.workspaceMountToken || 0) + 1;
  stateSnapshot.workspaceMountToken = mountToken;
  stateSnapshot.workspaceMounting = true;
  stateSnapshot.workspacePhase = "booting";
  stateSnapshot.workspaceError = "";
  applyVisualizationWorkspacePhase(card, "booting");
  syncArtifactWorkspaceHeaderState(descriptor);

  try {
    if (descriptor.kind === "geometry" && shouldPreferStaticGeometryWorkspace(descriptor.spec)) {
      const staticRenderResult = mountStaticVisualizationWorkspaceCard(descriptor, card);
      stateSnapshot.workspacePhase = "ready";
      stateSnapshot.workspaceError = "";
      applyVisualizationWorkspacePhase(
        card,
        "ready",
        staticRenderResult.statusText
      );
      return;
    }

    await waitForVisualizationMountReady(card, boardHost, descriptor.id);
    if (
      getVisualizationState(descriptor.id).workspaceMountToken !== mountToken ||
      state.artifactWorkspace.active?.id !== descriptor.id
    ) {
      return;
    }

    if (runtime.activeArtifactCardId && runtime.activeArtifactCardId !== descriptor.id) {
      destroyVisualizationCard(runtime.activeArtifactCardId);
    }
    runtime.activeArtifactCardId = descriptor.id;
    destroyVisualizationCard(descriptor.id);

    let renderResult = null;
    if (descriptor.kind === "graph") {
      renderResult = mountGraphCard(card, descriptor.id, descriptor.spec);
    } else if (descriptor.kind === "geometry" && shouldGeometryUseGraphRuntime(descriptor.spec)) {
      renderResult = mountGraphCard(
        card,
        descriptor.id,
        convertGeometrySpecToGraphSpec(descriptor.spec)
      );
    } else if (descriptor.kind === "geometry") {
      renderResult = mountGeometryCard(card, descriptor.id, descriptor.spec);
    }

    if (getVisualizationState(descriptor.id).workspaceMountToken !== mountToken) {
      destroyVisualizationCard(descriptor.id);
      return;
    }

    const settledRenderResult = await settleVisualizationWorkspaceFirstFrame(
      descriptor,
      card,
      mountToken
    );
    if (getVisualizationState(descriptor.id).workspaceMountToken !== mountToken) {
      destroyVisualizationCard(descriptor.id);
      return;
    }

    stateSnapshot.workspacePhase = "ready";
    stateSnapshot.workspaceError = "";
    applyVisualizationWorkspacePhase(
      card,
      "ready",
      settledRenderResult?.statusText || renderResult?.statusText || ""
    );
    await finalizeVisualizationWorkspaceReadyFrame(descriptor, card, mountToken);
  } catch (error) {
    if (getVisualizationState(descriptor.id).workspaceMountToken !== mountToken) {
      return;
    }

    destroyVisualizationCard(descriptor.id);
    stateSnapshot.workspacePhase = "failed";
    stateSnapshot.workspaceError =
      error instanceof Error ? error.message : "图板加载失败，已保留默认参数预览";
    applyVisualizationWorkspacePhase(card, "failed", stateSnapshot.workspaceError);
  } finally {
    if (getVisualizationState(descriptor.id).workspaceMountToken === mountToken) {
      stateSnapshot.workspaceMounting = false;
    }
    if (state.artifactWorkspace.active?.id === descriptor.id) {
      syncArtifactWorkspaceHeaderState(descriptor);
    }
  }
}

function syncArtifactWorkspace() {
  if (!elements.artifactWorkspace) {
    return;
  }

  const { descriptor, groupItems } = resolveActiveArtifactWorkspaceState();
  syncArtifactWorkspaceHeaderState(descriptor);
  renderArtifactWorkspaceTabs(groupItems, descriptor?.id || "");
  elements.artifactWorkspaceBody.setAttribute("id", getArtifactWorkspacePanelId());
  elements.artifactWorkspaceBody.setAttribute(
    "aria-labelledby",
    descriptor ? getArtifactWorkspaceTabId(descriptor.id) : "artifactWorkspaceTitle"
  );

  if (!descriptor) {
    clearArtifactWorkspaceRuntime();
    elements.artifactWorkspaceBody.innerHTML = renderArtifactWorkspaceBodyContent(null);
    return;
  }

  const needsNewContent =
    elements.artifactWorkspaceBody.dataset.activeArtifactId !== descriptor.id ||
    elements.artifactWorkspaceBody.dataset.activeArtifactKind !== descriptor.kind;

  if (needsNewContent) {
    clearArtifactWorkspaceRuntime();
    elements.artifactWorkspaceBody.dataset.activeArtifactId = descriptor.id;
    elements.artifactWorkspaceBody.dataset.activeArtifactKind = descriptor.kind;
    elements.artifactWorkspaceBody.innerHTML = renderArtifactWorkspaceBodyContent(descriptor);
  }

  if (!isVisualizationArtifactDescriptor(descriptor)) {
    if (runtime.activeArtifactCardId) {
      destroyVisualizationCard(runtime.activeArtifactCardId);
      runtime.activeArtifactCardId = null;
    }
    highlightCodeInRoot(elements.artifactWorkspaceBody);
    queueMathEnhancementRootsFrom(elements.artifactWorkspaceBody);
    drainEnhancementQueue("math");
    scheduleArtifactWorkspaceEnhancementRefresh(descriptor.id);
    if (descriptor.kind === "mermaid") {
      const mermaidHost = elements.artifactWorkspaceBody.querySelector("[data-artifact-mermaid-host]");
      if (mermaidHost?.dataset.mermaidRendered !== descriptor.id) {
        runAsyncTask(() => mountMermaidArtifact(descriptor), "Mermaid 图表渲染失败");
      }
    }
    return;
  }

  const card = elements.artifactWorkspaceBody.querySelector(
    `[data-visualization-card="${descriptor.id}"]`
  );
  if (!card) {
    return;
  }

  const stateSnapshot = getVisualizationState(descriptor.id);
  applyVisualizationWorkspacePhase(
    card,
    stateSnapshot.workspacePhase === "ready" ? "ready" : stateSnapshot.workspacePhase || "booting",
    stateSnapshot.workspaceError || ""
  );
  syncArtifactWorkspaceHeaderState(descriptor);

  if (descriptor.kind === "geometry" && shouldPreferStaticGeometryWorkspace(descriptor.spec)) {
    const mounted = runtime.visualizationBoards.get(descriptor.id);
    if (!(mounted?.kind === "static" && mounted.node === card && mounted.node.isConnected)) {
      destroyVisualizationCard(descriptor.id);
      const staticRenderResult = mountStaticVisualizationWorkspaceCard(descriptor, card);
      stateSnapshot.workspacePhase = "ready";
      stateSnapshot.workspaceError = "";
      applyVisualizationWorkspacePhase(card, "ready", staticRenderResult.statusText);
      syncArtifactWorkspaceHeaderState(descriptor);
    }
    return;
  }

  if (!isVisualizationRuntimeReady()) {
    stateSnapshot.workspacePhase = "booting";
    stateSnapshot.workspaceError = "";
    applyVisualizationWorkspacePhase(card, "booting", "默认参数预览已就绪，正在加载交互引擎");
    scheduleVisualizationRetry();
    return;
  }

  const mounted = runtime.visualizationBoards.get(descriptor.id);
  if (
    mounted?.node === card &&
    mounted.node.isConnected &&
    stateSnapshot.workspacePhase === "ready"
  ) {
    return;
  }

  runAsyncTask(
    () => mountVisualizationWorkspaceCard(descriptor, card),
    "交互图加载失败"
  );
}

async function animateHomeComposerDock(startRect) {
  const shell = elements.composerShell;
  if (!shell || !startRect || runtime.prefersReducedMotion) {
    return;
  }

  const endRect = getRectSnapshot(shell.getBoundingClientRect());
  if (!endRect) {
    return;
  }

  const deltaX = startRect.left - endRect.left;
  const deltaY = startRect.top - endRect.top;
  const scaleX = startRect.width && endRect.width ? startRect.width / endRect.width : 1;
  const scaleY =
    startRect.height && endRect.height ? startRect.height / endRect.height : 1;

  if (
    Math.abs(deltaX) < 1 &&
    Math.abs(deltaY) < 1 &&
    Math.abs(scaleX - 1) < 0.01 &&
    Math.abs(scaleY - 1) < 0.01
  ) {
    return;
  }

  const animation = shell.animate(
    [
      {
        transformOrigin: "top left",
        transform: `translate(${deltaX}px, ${deltaY}px) scale(${scaleX}, ${scaleY})`,
      },
      {
        transformOrigin: "top left",
        transform: "translate(0px, 0px) scale(1, 1)",
      },
    ],
    {
      duration: 360,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "both",
    }
  );

  try {
    await animation.finished;
  } catch (error) {
    // Ignore cancelled animation.
  }
}

async function animateHomeUserBubbleLaunch({ input, userMessageId, startComposerRect }) {
  const bubble = elements.transitionBubble;
  if (!bubble || !startComposerRect || runtime.prefersReducedMotion) {
    runtime.transitionOverlay.visible = false;
    setHomeConversationTransitionPhase("awakening-thinking", {
      hideRealUserBubble: false,
    });
    return;
  }

  const targetNode = elements.thread?.querySelector(
    `[data-message-id="${userMessageId}"] .message__body`
  );
  const targetRect = getRectSnapshot(targetNode?.getBoundingClientRect());
  if (!targetRect) {
    runtime.transitionOverlay.visible = false;
    setHomeConversationTransitionPhase("awakening-thinking", {
      hideRealUserBubble: false,
    });
    return;
  }

  const startX = startComposerRect.left + 28;
  const startY = startComposerRect.top + Math.max(18, startComposerRect.height * 0.22);
  const endX = targetRect.left;
  const endY = targetRect.top;
  const deltaX = endX - startX;
  const deltaY = endY - startY;
  const bubbleWidth = Math.max(
    180,
    Math.min(targetRect.width || startComposerRect.width * 0.64, 420)
  );

  bubble.textContent = input;
  bubble.style.left = `${startX}px`;
  bubble.style.top = `${startY}px`;
  bubble.style.width = `${bubbleWidth}px`;
  bubble.style.opacity = "0";
  runtime.transitionOverlay.visible = true;
  syncHomeConversationTransitionUi();

  const midTranslateX = deltaX * 0.7;
  const midTranslateY = deltaY * 0.5 - 28;

  const animation = bubble.animate(
    [
      {
        opacity: 0,
        transform: "translate(0px, 0px) scale(0.92)",
      },
      {
        opacity: 1,
        transform: `translate(${midTranslateX}px, ${midTranslateY}px) scale(1.01)`,
        offset: 0.72,
      },
      {
        opacity: 1,
        transform: `translate(${deltaX}px, ${deltaY}px) scale(1)`,
      },
    ],
    {
      duration: 340,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "both",
    }
  );

  try {
    await animation.finished;
  } catch (error) {
    // Ignore cancelled animation.
  }

  runtime.transitionOverlay.visible = false;
  setHomeConversationTransitionPhase("awakening-thinking", {
    hideRealUserBubble: false,
  });
}

async function runHomeConversationTransitionSequence({
  input,
  userMessageId,
  startComposerRect,
}) {
  if (runtime.prefersReducedMotion || !userMessageId || !startComposerRect) {
    setHomeConversationTransitionPhase("done");
    return;
  }

  await wait(120);
  if (!isHomeConversationTransitionActive()) {
    return;
  }

  setHomeConversationTransitionPhase("docking-composer");
  const composerAnimation = animateHomeComposerDock(startComposerRect);

  await wait(60);
  if (!isHomeConversationTransitionActive()) {
    return;
  }

  setHomeConversationTransitionPhase("launching-user", { text: input });
  const bubbleAnimation = animateHomeUserBubbleLaunch({
    input,
    userMessageId,
    startComposerRect,
  });

  await Promise.all([composerAnimation, bubbleAnimation]);
}

function syncWorkspaceMode() {
  const isHistoryView = state.workspaceView === "history";
  const activeConversation = isHistoryView ? null : getActiveConversation();
  const isEmpty = !isHistoryView && !activeConversation;
  const transitionActive = !isHistoryView && isHomeConversationTransitionActive();
  const holdHomeLayout =
    !isHistoryView && !isEmpty && isHomeTransitionPhase("exiting-hero");
  const showEmptyLayout = !isHistoryView && (isEmpty || holdHomeLayout);
  const showConversationLayout = !isHistoryView && !isEmpty && !holdHomeLayout;
  const showProblemConversationLayout =
    showConversationLayout && getConversationPrimaryMode(activeConversation) === "problem";

  if ((isEmpty || isHistoryView) && transitionActive) {
    clearHomeConversationTransition({ render: false });
  }

  syncComposerShellMount(showEmptyLayout);

  elements.workspaceMain.classList.toggle(
    "workspace__main--empty",
    showEmptyLayout
  );
  elements.workspaceMain.classList.toggle(
    "workspace__main--active",
    showConversationLayout
  );
  elements.workspaceMain.classList.toggle(
    "workspace__main--history",
    isHistoryView
  );
  elements.workspaceMain.classList.toggle(
    "workspace__main--problem",
    showProblemConversationLayout
  );
  elements.workspaceMain.classList.toggle(
    "workspace__main--activating",
    transitionActive && showConversationLayout
  );
  elements.composerShell.classList.toggle(
    "composer-shell--hero",
    showEmptyLayout
  );
  elements.composerShell.hidden = isHistoryView;
  document.body.classList.toggle("body--workspace-empty", showEmptyLayout);
  document.body.classList.toggle("body--conversation", showConversationLayout);
  document.body.classList.toggle(
    "body--conversation-problem",
    showProblemConversationLayout
  );
  document.body.classList.toggle("body--history", isHistoryView);

  if (
    isEmpty &&
    runtime.lastWorkspaceEmpty === false &&
    !state.bootstrapPending &&
    !runtime.prefersReducedMotion
  ) {
    scheduleMountAnimation(true);
  }

  runtime.lastWorkspaceEmpty = isEmpty;
}

function autoResizeTextarea() {
  const textarea = elements.composerInput;
  textarea.style.height = "auto";
  const nextHeight = Math.min(Math.max(textarea.scrollHeight, 24), 160);
  textarea.style.height = `${nextHeight}px`;
  textarea.style.overflowY = textarea.scrollHeight > nextHeight ? "auto" : "hidden";
}

function clearComposerSendAnimation(options = {}) {
  if (runtime.composerSendTimer) {
    window.clearTimeout(runtime.composerSendTimer);
    runtime.composerSendTimer = null;
  }

  runtime.composerSending = false;
  runtime.composerSendingText = "";

  if (options.sync !== false) {
    syncComposer();
  }
}

function triggerComposerSendAnimation(text, options = {}) {
  const nextText = String(text || "").trim();
  if (!nextText) {
    return;
  }

  clearComposerSendAnimation({ sync: false });
  runtime.composerSending = true;
  runtime.composerSendingText = options.suppressGhost ? "" : nextText;
  syncComposer();

  runtime.composerSendTimer = window.setTimeout(() => {
    runtime.composerSendTimer = null;
    runtime.composerSending = false;
    runtime.composerSendingText = "";
    syncComposer();
  }, runtime.prefersReducedMotion ? 80 : COMPOSER_SEND_ANIMATION_MS);
}

function getComposerBlockingReason() {
  if (isAuthGateVisible()) {
    return "工作台已锁定，请先输入访问口令";
  }

  const effectiveModelId = getEffectiveModelId();
  const activeConversation = getActiveConversation();
  const hasDraftVideos = getComposerVideoAttachments().length > 0;
  const isImageMode = state.composerMode === "image";

  if (hasDraftVideos) {
    return "当前版本暂不支持发送视频，请先移除视频";
  }

  if (
    !isImageMode &&
    !modelSupportsImageInput(effectiveModelId) &&
    conversationWillContainImagesAfterSend(activeConversation)
  ) {
    return "当前模型不支持图片输入，请切换到 GPT-5.4 或 Gemini 3.1 Pro";
  }

  return "";
}

function cancelEditingMode(showFeedback) {
  if (!state.editingMessageId) return;
  state.editingMessageId = null;
  clearComposerTemplateSelection();
  clearComposerAttachments();
  saveAndRender();
  if (showFeedback) {
    showToast("已取消编辑");
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("读取文件失败，请重试"));
    reader.readAsDataURL(file);
  });
}

function loadImageDimensions(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve({
        width: image.naturalWidth || image.width || 0,
        height: image.naturalHeight || image.height || 0,
      });
    };
    image.onerror = () => reject(new Error("无法解析图片，请重新选择"));
    image.src = dataUrl;
  });
}

function loadVideoDuration(objectUrl) {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const finalize = (value) => {
      video.removeAttribute("src");
      video.load();
      resolve(Number.isFinite(value) ? value : 0);
    };

    video.preload = "metadata";
    video.onloadedmetadata = () => finalize(video.duration || 0);
    video.onerror = () => finalize(0);
    video.src = objectUrl;
  });
}

async function createDraftImageAttachment(file) {
  const mimeType = String(file.type || "").toLowerCase();
  if (!ACCEPTED_IMAGE_MIME_TYPES.has(mimeType)) {
    throw new Error("仅支持 PNG、JPEG、WebP 图片");
  }

  if (file.size > MAX_COMPOSER_IMAGE_BYTES) {
    throw new Error("单张图片不能超过 8MB");
  }

  const dataUrl = await readFileAsDataUrl(file);
  const dimensions = await loadImageDimensions(dataUrl);
  return normalizeComposerAttachment({
    draftId: createId("draft-image"),
    kind: "image",
    name: file.name || "image",
    mimeType,
    sizeBytes: file.size,
    width: dimensions.width,
    height: dimensions.height,
    dataUrl,
    previewUrl: dataUrl,
    source: "local",
  });
}

async function createDraftVideoAttachment(file) {
  const mimeType = String(file.type || "").toLowerCase();
  if (!ACCEPTED_VIDEO_MIME_TYPES.has(mimeType)) {
    throw new Error("仅支持 MP4、WebM、MOV 视频");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const durationSeconds = await loadVideoDuration(objectUrl);
    return normalizeComposerAttachment({
      draftId: createId("draft-video"),
      kind: "video",
      name: file.name || "video",
      mimeType,
      sizeBytes: file.size,
      durationSeconds,
      previewUrl: objectUrl,
      objectUrl,
    });
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

async function ingestComposerFiles(fileList) {
  const files = Array.from(fileList || []).filter((file) => file instanceof File);
  if (!files.length) {
    return;
  }

  const nextAttachments = [...state.composerAttachments];
  let nextImageCount = getComposerImageAttachments().length;
  let lastErrorMessage = "";
  let addedCount = 0;

  for (const file of files) {
    const mimeType = String(file.type || "").toLowerCase();
    const isImage = ACCEPTED_IMAGE_MIME_TYPES.has(mimeType);
    const isVideo = ACCEPTED_VIDEO_MIME_TYPES.has(mimeType);

    if (!isImage && !isVideo) {
      lastErrorMessage = "仅支持导入 PNG、JPEG、WebP 图片或 MP4、WebM、MOV 视频";
      continue;
    }

    if (isImage && nextImageCount >= MAX_COMPOSER_IMAGE_ATTACHMENTS) {
      lastErrorMessage = `最多只能附带 ${MAX_COMPOSER_IMAGE_ATTACHMENTS} 张图片`;
      continue;
    }

    try {
      const nextAttachment = isImage
        ? await createDraftImageAttachment(file)
        : await createDraftVideoAttachment(file);
      if (!nextAttachment) {
        continue;
      }

      nextAttachments.push(nextAttachment);
      if (isImage) {
        nextImageCount += 1;
      }
      addedCount += 1;
    } catch (error) {
      lastErrorMessage = error?.message || "导入附件失败，请重试";
    }
  }

  if (addedCount) {
    setComposerAttachments(nextAttachments);
    syncComposer();
    elements.composerInput?.focus();
  }

  if (lastErrorMessage) {
    showToast(lastErrorMessage);
  }
}

function resetComposerDragState() {
  runtime.composerDragDepth = 0;
  runtime.composerDragActive = false;
  syncComposer();
}

function dataTransferHasFiles(dataTransfer) {
  return Boolean(dataTransfer && Array.from(dataTransfer.types || []).includes("Files"));
}

function syncSidebarState() {
  const mobileOpen = window.innerWidth <= 767 && state.mobileSidebarOpen;
  syncLayerPhase("mobileSidebar", mobileOpen);
  const sidebarPhase = runtime.layerPhases.mobileSidebar;
  const panelPhase = runtime.layerPhases.promptPanel;
  const workbenchPanelPhase = runtime.layerPhases.workbenchPanel;
  const organizationPanelPhase = runtime.layerPhases.organizationPanel;
  const artifactPhase = runtime.layerPhases.artifactWorkspace;
  document.body.classList.toggle(
    "body--locked",
    (window.innerWidth <= 767 && sidebarPhase !== "closed") ||
      panelPhase !== "closed" ||
      workbenchPanelPhase !== "closed" ||
      organizationPanelPhase !== "closed" ||
      artifactPhase !== "closed"
  );
}

function render() {
  syncWorkspaceMode();
  renderSidebar();
  renderTopbar();
  renderAuthGate();
  applyTransientLayerClasses();
  renderHistoryPage();
  renderThread();
  renderSidebarMoreMenu();
  renderConversationMenu();
  renderPromptPanel();
  renderHeroSuggestions();
  renderWorkbenchPanel();
  renderOrganizationPanel();
  syncComposer();
  syncSidebarState();
  syncHomeConversationTransitionUi();
  syncArtifactWorkspace();
  syncModalAccessibility();
  drainEnhancementQueue();
}

function highlightCodeInRoot(root) {
  if (!window.hljs || !root?.isConnected) {
    return;
  }

  root.querySelectorAll(".code-block pre code, .artifact-pane__code pre code").forEach((node) => {
    if (node.dataset.codeHighlighted === "true") {
      return;
    }
    if (/(?:^|\s)language-(graph|geometry)(?:\s|$)/.test(node.className || "")) {
      node.dataset.codeHighlighted = "true";
      return;
    }
    const languageMatch = (node.className || "").match(/(?:^|\s)language-([a-z0-9_-]+)(?:\s|$)/i);
    const requestedLanguage = (languageMatch?.[1] || "").toLowerCase();
    if (
      !requestedLanguage ||
      requestedLanguage === "text" ||
      requestedLanguage === "plain" ||
      requestedLanguage === "plaintext" ||
      requestedLanguage === "csv" ||
      requestedLanguage === "tsv" ||
      (typeof window.hljs.getLanguage === "function" && !window.hljs.getLanguage(requestedLanguage))
    ) {
      node.dataset.codeHighlighted = "true";
      return;
    }
    window.hljs.highlightElement(node);
    node.dataset.codeHighlighted = "true";
  });
}

function applyCodeHighlighting(root = null) {
  if (root) {
    highlightCodeInRoot(root);
    return;
  }
  drainEnhancementQueue("code");
}

function scheduleMathRenderingRetry() {
  if (runtime.mathRenderRetryId) {
    return;
  }

  runtime.mathRenderRetryId = window.setTimeout(() => {
    runtime.mathRenderRetryId = null;
    if (typeof window.renderMathInElement === "function") {
      drainEnhancementQueue("math");
      return;
    }
    scheduleMathRenderingRetry();
  }, 120);
}

function requestMathRendererRecovery() {
  const now = Date.now();
  const lastAttemptAt = Number(runtime.mathRendererRecoveryRequestedAt || 0);
  if (now - lastAttemptAt < 1200) {
    scheduleMathRenderingRetry();
    return;
  }

  runtime.mathRendererRecoveryRequestedAt = now;
  window.dispatchEvent(
    new CustomEvent("optional-script-reload-request", {
      detail: { kind: "math" },
    })
  );
  scheduleMathRenderingRetry();
}

function queueMathEnhancementRoot(root) {
  if (!root?.isConnected) {
    return;
  }

  runtime.enhancementQueue.math.add(root);
}

function queueMathEnhancementRootsFrom(root = null) {
  const container = root || elements.thread || document.body;
  if (!container) {
    return;
  }

  const selector =
    ".message__markdown, .solution-sheet__markdown, .message__thinking-rendered, .message__thinking-stream, .message__insight-body, .message__insight-text";
  if (container.matches?.(selector)) {
    queueMathEnhancementRoot(container);
  }

  if (!container.querySelectorAll) {
    return;
  }

  container.querySelectorAll(selector).forEach((node) => {
    queueMathEnhancementRoot(node);
  });
}

function scheduleThreadEnhancementRefresh() {
  if (runtime.threadEnhancementRefreshId) {
    cancelAnimationFrame(runtime.threadEnhancementRefreshId);
  }

  runtime.threadEnhancementRefreshId = requestAnimationFrame(() => {
    runtime.threadEnhancementRefreshId = null;
    const container = elements.thread || document.body;
    if (!container) {
      return;
    }

    queueMathEnhancementRootsFrom(container);
    container.querySelectorAll?.(".message").forEach((node) => {
      if (node.querySelector(".code-block pre code")) {
        runtime.enhancementQueue.code.add(node);
      }
    });
    drainEnhancementQueue();
  });
}

function artifactWorkspaceHasPendingMath(descriptorId = "") {
  const activeDescriptor = state.artifactWorkspace.active;
  if (
    !elements.artifactWorkspaceBody?.isConnected ||
    !activeDescriptor ||
    (descriptorId && activeDescriptor.id !== descriptorId)
  ) {
    return false;
  }

  const selector =
    ".message__markdown, .solution-sheet__markdown, .message__thinking-rendered, .message__thinking-stream";
  const rawTargets = [];
  if (elements.artifactWorkspaceBody.matches?.(selector)) {
    rawTargets.push(elements.artifactWorkspaceBody);
  }
  rawTargets.push(...elements.artifactWorkspaceBody.querySelectorAll(selector));

  return rawTargets.some((node, index, collection) => {
    if (!node?.isConnected || collection.indexOf(node) !== index) {
      return false;
    }
    if (node.classList.contains("message__markdown--streaming")) {
      return false;
    }

    const textContent = node.textContent || "";
    if (!textContainsMathDelimiters(textContent) || hasIncompleteMathDelimiters(textContent)) {
      return false;
    }

    return !node.querySelector(".katex, .katex-error");
  });
}

function scheduleArtifactWorkspaceEnhancementRefresh(descriptorId = "", attemptsRemaining = 3) {
  runtime.artifactWorkspaceEnhancementToken =
    (runtime.artifactWorkspaceEnhancementToken || 0) + 1;
  const refreshToken = runtime.artifactWorkspaceEnhancementToken;

  if (runtime.artifactWorkspaceEnhancementRefreshId) {
    cancelAnimationFrame(runtime.artifactWorkspaceEnhancementRefreshId);
  }
  if (runtime.artifactWorkspaceEnhancementTimerId) {
    window.clearTimeout(runtime.artifactWorkspaceEnhancementTimerId);
    runtime.artifactWorkspaceEnhancementTimerId = null;
  }

  runtime.artifactWorkspaceEnhancementRefreshId = requestAnimationFrame(() => {
    runtime.artifactWorkspaceEnhancementRefreshId = requestAnimationFrame(() => {
      runtime.artifactWorkspaceEnhancementRefreshId = null;
      if (refreshToken !== runtime.artifactWorkspaceEnhancementToken) {
        return;
      }

      const activeDescriptor = state.artifactWorkspace.active;
      if (
        !elements.artifactWorkspaceBody?.isConnected ||
        !activeDescriptor ||
        (descriptorId && activeDescriptor.id !== descriptorId)
      ) {
        return;
      }

      highlightCodeInRoot(elements.artifactWorkspaceBody);
      queueMathEnhancementRootsFrom(elements.artifactWorkspaceBody);
      drainEnhancementQueue();

      if (attemptsRemaining > 1 && artifactWorkspaceHasPendingMath(descriptorId)) {
        runtime.artifactWorkspaceEnhancementTimerId = window.setTimeout(() => {
          runtime.artifactWorkspaceEnhancementTimerId = null;
          if (
            refreshToken !== runtime.artifactWorkspaceEnhancementToken ||
            state.artifactWorkspace.active?.id !== activeDescriptor.id
          ) {
            return;
          }
          scheduleArtifactWorkspaceEnhancementRefresh(descriptorId, attemptsRemaining - 1);
        }, 160);
      }
    });
  });
}

function applyMathRenderingToRoot(root) {
  if (!root?.isConnected) {
    return;
  }

  if (typeof window.renderMathInElement !== "function") {
    queueMathEnhancementRoot(root);
    scheduleMathRenderingRetry();
    return;
  }

  const rawTargets = [];
  if (
    root.matches?.(
      ".message__markdown, .solution-sheet__markdown, .message__thinking-rendered, .message__thinking-stream, .message__insight-body, .message__insight-text"
    )
  ) {
    rawTargets.push(root);
  }
  rawTargets.push(
    ...root.querySelectorAll(
      ".message__markdown, .solution-sheet__markdown, .message__thinking-rendered, .message__thinking-stream, .message__insight-body, .message__insight-text"
    )
  );

  const targets = rawTargets.filter((node, index, collection) => {
    if (!node?.isConnected) {
      return false;
    }
    if (collection.indexOf(node) !== index) {
      return false;
    }
    if (node.classList.contains("message__markdown--streaming")) {
      return false;
    }
    return true;
  });

  targets.forEach((node) => {
    const textContent = node.textContent || "";
    const hasRawMathDelimiters = textContainsMathDelimiters(textContent);
    const hasIncompleteMath = hasRawMathDelimiters && hasIncompleteMathDelimiters(textContent);
    const hasRenderedMath = Boolean(node.querySelector(".katex"));

    if (node.dataset.mathRendered === "true" && (hasRenderedMath || !hasRawMathDelimiters)) {
      return;
    }

    if (!hasRawMathDelimiters) {
      node.dataset.mathRendered = "true";
      return;
    }

    if (hasIncompleteMath) {
      delete node.dataset.mathRendered;
      return;
    }

    try {
      window.renderMathInElement(node, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\[", right: "\\]", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\(", right: "\\)", display: false },
        ],
        throwOnError: false,
        strict: "ignore",
        ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
        ignoredClasses: ["hljs", "code-block"],
      });
      const rendered = Boolean(node.querySelector(".katex"));
      if (rendered || !hasRawMathDelimiters) {
        node.dataset.mathRendered = "true";
      } else {
        delete node.dataset.mathRendered;
      }
    } catch (error) {
      console.error("Math rendering failed", error);
      delete node.dataset.mathRendered;
      requestMathRendererRecovery();
    }
  });
}

function applyMathRendering(root = null) {
  if (root) {
    applyMathRenderingToRoot(root);
    return;
  }
  drainEnhancementQueue("math");
}

function drainEnhancementQueue(kind = "all") {
  if (kind === "all" || kind === "code") {
    const codeRoots = Array.from(runtime.enhancementQueue.code);
    runtime.enhancementQueue.code.clear();
    codeRoots.forEach((root) => highlightCodeInRoot(root));
  }

  if (kind === "all" || kind === "math") {
    if (typeof window.renderMathInElement !== "function") {
      scheduleMathRenderingRetry();
      return;
    }

    const mathRoots = Array.from(runtime.enhancementQueue.math);
    runtime.enhancementQueue.math.clear();
    mathRoots.forEach((root) => applyMathRenderingToRoot(root));
  }
}

function saveAndRender() {
  persistState();
  render();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;

  if (state.toastTimer) {
    window.clearTimeout(state.toastTimer);
  }

  state.toastTimer = window.setTimeout(() => {
    elements.toast.hidden = true;
  }, 2400);
}

function runAsyncTask(task, fallbackMessage) {
  Promise.resolve()
    .then(task)
    .catch((error) => {
      console.error(error);
      showToast(error?.message || fallbackMessage || "操作失败，请重试");
      state.threadLoadingConversationId = null;
      if (state.streamingTask && error?.name !== "AbortError") {
        state.streamingTask = null;
      }
      saveAndRender();
    });
}
function isThreadNearBottom(threshold = 180) {
  const viewport = elements.workspaceContent;
  if (!viewport) {
    return true;
  }

  const distanceToBottom =
    viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
  return distanceToBottom <= threshold;
}

function scrollThreadToBottom(options = {}) {
  const normalizedOptions =
    typeof options === "boolean" ? { smooth: options } : options || {};
  const { smooth = false } = normalizedOptions;
  runtime.pendingScrollSmooth =
    runtime.pendingScrollSmooth || (smooth && !runtime.prefersReducedMotion);

  if (runtime.scrollFrameId) {
    return;
  }

  runtime.scrollFrameId = requestAnimationFrame(() => {
    runtime.scrollFrameId = null;
    if (!elements.workspaceContent) {
      runtime.pendingScrollSmooth = false;
      return;
    }
    elements.workspaceContent.scrollTo({
      top: elements.workspaceContent.scrollHeight,
      behavior: runtime.pendingScrollSmooth ? "smooth" : "auto",
    });
    runtime.pendingScrollSmooth = false;
  });
}

function wait(milliseconds) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

function getStreamingQueueKey(messageId, field) {
  return `${messageId}:${field}`;
}

function getStreamingQueueState(messageId, field) {
  const key = getStreamingQueueKey(messageId, field);
  if (!streamingCharacterQueues.has(key)) {
    streamingCharacterQueues.set(key, {
      pending: [],
      pumping: false,
      drainWaiters: [],
      textNode: null,
      started: false,
    });
  }
  return streamingCharacterQueues.get(key);
}

function clearStreamingQueueState(messageId, field) {
  streamingCharacterQueues.delete(getStreamingQueueKey(messageId, field));
}

function shouldUseStreamingMarkdownPreview(field) {
  return field === "thinkingSummary" || field === "content";
}

function clearStreamingPreviewTimer(messageId, field) {
  const key = `${getStreamingQueueKey(messageId, field)}:preview`;
  const entry = streamingPreviewTimers.get(key);
  if (entry?.timer) {
    clearTimeout(entry.timer);
  }
  streamingPreviewTimers.delete(key);
}

function patchStreamingPreview(message, field, scroll = false) {
  const wrapper = elements.thread?.querySelector(`[data-message-id="${message.id}"]`);
  if (!wrapper) {
    return false;
  }

  const selector =
    field === "thinkingSummary"
      ? `[data-thinking-stream-id="${message.id}"]`
      : `[data-streaming-text-id="${message.id}"]`;
  const target = wrapper.querySelector(selector);
  if (!target) {
    return false;
  }

  const nextHtml =
    field === "thinkingSummary"
      ? renderStreamingMarkdownPreview(message.thinkingSummary)
      : renderStreamingStructuredContent(message.content, {
          field: "content",
        });

  target.innerHTML = nextHtml;
  applyMathRenderingToRoot(target);
  if (scroll) {
    scrollThreadToBottom();
  }
  return true;
}

function scheduleStreamingPreviewUpdate(message, field, options = {}) {
  if (!shouldUseStreamingMarkdownPreview(field)) {
    return false;
  }

  const { scroll = false, immediate = false } = options;
  const key = `${getStreamingQueueKey(message.id, field)}:preview`;
  const existing = streamingPreviewTimers.get(key);

  if (existing) {
    existing.scroll = existing.scroll || scroll;
    if (!immediate) {
      return true;
    }
    clearTimeout(existing.timer);
    streamingPreviewTimers.delete(key);
  }

  const run = () => {
    const current = streamingPreviewTimers.get(key);
    streamingPreviewTimers.delete(key);
    const shouldScroll = scroll || current?.scroll || false;
    const patched = patchStreamingPreview(message, field, shouldScroll);
    if (!patched) {
      renderThread();
      syncComposer();
      if (shouldScroll) {
        scrollThreadToBottom();
      }
    }
  };

  if (immediate || runtime.prefersReducedMotion) {
    run();
    return true;
  }

  streamingPreviewTimers.set(key, {
    scroll,
    timer: setTimeout(run, 72),
  });
  return true;
}

function resolveStreamingTextNode(message, field, queueState) {
  if (queueState.textNode?.isConnected) {
    return queueState.textNode;
  }

  const wrapper = elements.thread?.querySelector(`[data-message-id="${message.id}"]`);
  if (!wrapper) {
    return null;
  }

  const selector =
    field === "thinkingSummary"
      ? `[data-thinking-stream-id="${message.id}"]`
      : `[data-streaming-text-id="${message.id}"]`;
  const target = wrapper.querySelector(selector);
  if (!target) {
    return null;
  }

  const currentText = target.textContent || "";
  target.textContent = "";
  const textNode = document.createTextNode(currentText);
  target.appendChild(textNode);
  queueState.textNode = textNode;
  return textNode;
}

async function pumpStreamingCharacterQueue(message, field, queueState) {
  if (queueState.pumping) {
    return;
  }

  queueState.pumping = true;
  const useStreamingMarkdownPreview = shouldUseStreamingMarkdownPreview(field);

  try {
    while (queueState.pending.length) {
      const task = queueState.pending[0];

      if (!queueState.started) {
        queueState.started = true;
        if (typeof task.onBeforeFirstCharacter === "function") {
          task.onBeforeFirstCharacter();
        }
      }

      while (task.index < task.characters.length) {
        if (task.signal?.aborted) {
          break;
        }

        const character = task.characters[task.index];
        task.index += 1;
        message[field] += character;

        if (useStreamingMarkdownPreview) {
          scheduleStreamingPreviewUpdate(message, field, {
            scroll: task.scroll,
          });
          if (task.delay > 0) {
            await wait(task.delay);
          }
          continue;
        }

        let textNode = resolveStreamingTextNode(message, field, queueState);
        if (!textNode) {
          renderThread();
          syncComposer();
          textNode = resolveStreamingTextNode(message, field, queueState);
        }

        if (textNode) {
          textNode.data += character;
          if (task.scroll) {
            scrollThreadToBottom();
          }
        }

        if (task.delay > 0) {
          await wait(task.delay);
        }
      }

      queueState.pending.shift();
      task.resolve();
    }
  } finally {
    queueState.pumping = false;
    if (!queueState.pending.length) {
      const waiters = [...queueState.drainWaiters];
      queueState.drainWaiters.length = 0;
      waiters.forEach((resolve) => resolve());
    }
  }
}

function waitForStreamingQueueDrain(messageId, fields = ["thinkingSummary", "content"]) {
  const waiters = fields
    .map((field) => streamingCharacterQueues.get(getStreamingQueueKey(messageId, field)))
    .filter((queueState) => queueState && (queueState.pumping || queueState.pending.length))
    .map(
      (queueState) =>
        new Promise((resolve) => {
          queueState.drainWaiters.push(resolve);
        })
    );

  return waiters.length ? Promise.all(waiters) : Promise.resolve();
}

async function appendChunkCharacterByCharacter(message, field, chunk, options = {}) {
  if (!chunk) {
    return;
  }

  const {
    signal = null,
    scroll = false,
    onBeforeFirstCharacter = null,
    delay = runtime.prefersReducedMotion ? 0 : 2,
  } = options;
  const characters = Array.from(String(chunk));
  let hasStarted = false;
  const useStreamingMarkdownPreview = shouldUseStreamingMarkdownPreview(field);
  const useDirectStreamingPatch =
    message?.modelId === "deepseek-reasoner" &&
    (field === "thinkingSummary" || field === "content");

  if (useDirectStreamingPatch) {
    const queueState = getStreamingQueueState(message.id, field);
    return new Promise((resolve) => {
      queueState.pending.push({
        characters,
        index: 0,
        resolve,
        signal,
        scroll,
        delay,
        onBeforeFirstCharacter,
      });
      pumpStreamingCharacterQueue(message, field, queueState);
    });
  }

  function patchStreamingDom(character) {
    const wrapper = elements.thread?.querySelector(`[data-message-id="${message.id}"]`);
    if (!wrapper) {
      return false;
    }

    const selector =
      field === "thinkingSummary"
        ? `[data-thinking-stream-id="${message.id}"]`
        : `[data-streaming-text-id="${message.id}"]`;
    const target = wrapper.querySelector(selector);

    if (!target) {
      return false;
    }

    target.insertAdjacentHTML("beforeend", renderStreamingHtml(character));
    if (scroll) {
      scrollThreadToBottom();
    }
    return true;
  }

  for (const character of characters) {
    if (signal?.aborted) {
      return;
    }

    if (!hasStarted) {
      hasStarted = true;
      if (typeof onBeforeFirstCharacter === "function") {
        onBeforeFirstCharacter();
      }
    }

    message[field] += character;

    if (useStreamingMarkdownPreview) {
      scheduleStreamingPreviewUpdate(message, field, {
        scroll,
      });
      if (delay > 0) {
        await wait(delay);
      }
      continue;
    }

    const patched = patchStreamingDom(character);
    if (!patched) {
      renderThread();
      syncComposer();
      if (scroll) {
        scrollThreadToBottom();
      }
    } else if (scroll) {
      scrollThreadToBottom();
    }

    if (delay > 0) {
      await wait(delay);
    }
  }
}

function clearInsightsForConversation(conversation) {
  (conversation.messages || []).forEach((message) => {
    delete state.insightPanels[message.id];
  });
}

function clearThinkingPanelsForConversation(conversation) {
  (conversation.messages || []).forEach((message) => {
    delete state.thinkingPanels[message.id];
  });
}

async function consumeSseStream(response, onEvent) {
  if (!response.body) {
    throw new Error("流式响应不可用，请稍后重试");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const flushBuffer = async (flushRemainder = false) => {
    let boundaryIndex = buffer.indexOf("\n\n");
    while (boundaryIndex !== -1) {
      const rawEvent = buffer.slice(0, boundaryIndex).trim();
      buffer = buffer.slice(boundaryIndex + 2);

      if (rawEvent) {
        const lines = rawEvent.split("\n");
        let eventName = "message";
        const dataLines = [];

        lines.forEach((line) => {
          if (line.startsWith("event:")) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).trim());
          }
        });

        const payload = dataLines.length ? JSON.parse(dataLines.join("\n")) : null;
        await onEvent(eventName, payload);
      }

      boundaryIndex = buffer.indexOf("\n\n");
    }

    if (flushRemainder) {
      const rawEvent = buffer.trim();
      buffer = "";
      if (!rawEvent) {
        return;
      }

      const lines = rawEvent.split("\n");
      let eventName = "message";
      const dataLines = [];
      lines.forEach((line) => {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      });

      const payload = dataLines.length ? JSON.parse(dataLines.join("\n")) : null;
      await onEvent(eventName, payload);
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      buffer += decoder.decode();
      await flushBuffer(true);
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    buffer = buffer.replace(/\r\n/g, "\n");
    await flushBuffer(false);
  }
}

function clearStreamingArtifactsForMessageId(messageId) {
  if (!messageId) {
    return;
  }
  clearStreamingPreviewTimer(messageId, "thinkingSummary");
  clearStreamingPreviewTimer(messageId, "content");
  clearStreamingQueueState(messageId, "thinkingSummary");
  clearStreamingQueueState(messageId, "content");
}

function resolveRecoveredStreamAssistantMessage(conversation, payload) {
  if (!conversation?.messages?.length || !payload) {
    return null;
  }

  const directMatch = conversation.messages.find((message) => message.id === payload.assistantMessage?.id);
  if (directMatch?.role === "assistant") {
    return directMatch;
  }

  const targetIndex = payload.targetMessageId
    ? conversation.messages.findIndex((message) => message.id === payload.targetMessageId)
    : -1;

  if (payload.mode === "continue-problem-plan") {
    const scopedMessages =
      targetIndex === -1 ? conversation.messages : conversation.messages.slice(targetIndex + 1);
    return scopedMessages.find((message) => isProblemBlueprintMessage(message)) || null;
  }

  if (payload.mode === "continue-problem-blueprint") {
    const scopedMessages =
      targetIndex === -1 ? conversation.messages : conversation.messages.slice(targetIndex + 1);
    return (
      scopedMessages.find(
        (message) =>
          message?.role === "assistant" &&
          !isProblemPlanMessage(message) &&
          !isProblemBlueprintMessage(message)
      ) || null
    );
  }

  if (payload.mode === "replan-problem") {
    return (
      conversation.messages.find((message) => message.id === payload.targetMessageId) ||
      [...conversation.messages].reverse().find((message) => isProblemPlanMessage(message)) ||
      null
    );
  }

  if (payload.userMessage?.id) {
    const userIndex = conversation.messages.findIndex((message) => message.id === payload.userMessage.id);
    if (userIndex !== -1) {
      return (
        conversation.messages
          .slice(userIndex + 1)
          .find((message) => message?.role === "assistant") || null
      );
    }
  }

  return getLatestAssistantMessage(conversation);
}

function applyRecoveredAssistantMessage(conversation, payload, recoveredAssistant) {
  if (!conversation || !payload || !recoveredAssistant) {
    return null;
  }

  const normalizedAssistant = normalizeMessage(recoveredAssistant);
  const liveAssistant =
    resolveRecoveredStreamAssistantMessage(conversation, payload) ||
    conversation.messages.find((message) => message.id === payload.assistantMessage?.id) ||
    null;

  if (!liveAssistant) {
    return null;
  }

  const previousAssistantId = liveAssistant.id;
  Object.assign(liveAssistant, normalizedAssistant);
  if (payload.assistantMessage && payload.assistantMessage !== liveAssistant) {
    Object.assign(payload.assistantMessage, normalizedAssistant);
  }
  clearStreamingArtifactsForMessageId(previousAssistantId);
  clearStreamingArtifactsForMessageId(liveAssistant.id);
  return liveAssistant;
}

function isTerminalAssistantMessage(message) {
  return Boolean(
    message?.role === "assistant" &&
      (message.status === "done" || message.status === "error" || message.stopped)
  );
}

function resolveStructuredStageAssistant(snapshot, payload) {
  if (!snapshot?.messages?.length || !payload) {
    return null;
  }

  const expectedKind = normalizeMessageKind(payload.assistantMessage?.messageKind);
  const directMatch = payload.assistantMessage?.id
    ? snapshot.messages.find((message) => message.id === payload.assistantMessage.id)
    : null;
  if (
    directMatch?.role === "assistant" &&
    (!expectedKind || directMatch.messageKind === expectedKind)
  ) {
    return directMatch;
  }

  const recovered = resolveRecoveredStreamAssistantMessage(snapshot, payload);
  if (
    recovered?.role === "assistant" &&
    (!expectedKind || recovered.messageKind === expectedKind)
  ) {
    return recovered;
  }

  return (
    [...snapshot.messages]
      .reverse()
      .find(
        (message) =>
          message?.role === "assistant" &&
          normalizeMessageKind(message.messageKind) === expectedKind
      ) || null
  );
}

async function waitForStructuredProblemStageSnapshot(conversationId, payload, options = {}) {
  const timeoutMs = Math.max(Number(options.timeoutMs) || 90000, 10000);
  const pollIntervalMs = Math.max(Number(options.pollIntervalMs) || 420, 180);
  const startedAt = Date.now();
  let lastSnapshot = null;
  let lastRecoveredAssistant = null;

  while (Date.now() - startedAt <= timeoutMs) {
    const snapshot = await fetchConversationSnapshot(conversationId);
    lastSnapshot = snapshot;
    const recoveredAssistant = resolveStructuredStageAssistant(snapshot, payload);
    if (recoveredAssistant) {
      lastRecoveredAssistant = recoveredAssistant;
      if (isTerminalAssistantMessage(recoveredAssistant)) {
        return {
          snapshot,
          recoveredAssistant,
        };
      }
    }

    await wait(pollIntervalMs);
  }

  throw new Error(lastRecoveredAssistant?.error || "生成超时，请重试");
}

function prepareOptimisticStream(
  conversation,
  input,
  mode,
  attachments = [],
  targetMessageId = "",
  options = {}
) {
  clearInsightsForConversation(conversation);
  clearThinkingPanelsForConversation(conversation);
  const assistantModelId =
    typeof options.assistantModelId === "string" && options.assistantModelId.trim()
      ? options.assistantModelId.trim()
      : conversation.modelId;
  const composerMode = normalizeComposerModeValue(
    options.composerMode || state.composerMode || "chat"
  );

  if (mode === "append") {
    const userMessage = createMessage("user", input, {
      attachments,
      composerMode,
      messageKind: "standard",
    });
    const assistantMessage = createMessage("assistant", "", {
      status: "streaming",
      modelId: assistantModelId,
      composerMode,
      messageKind: composerMode === "problem" ? "problem_plan" : "standard",
      thinkingSummary: "",
      thinkingMode: "none",
      thinkingActive: false,
    });

    conversation.messages.push(userMessage, assistantMessage);
    if (conversation.messages.length === 2) {
      conversation.title = buildPreviewTitle(input, attachments);
    }
    conversation.lastMessagePreview = buildMessagePreviewText(input, attachments);

    return { userMessage, assistantMessage };
  }

  if (mode === "edit-user-message" || mode === "edit-latest-user") {
    const resolvedTargetMessageId = targetMessageId || state.editingMessageId;
    const editIndex = conversation.messages.findIndex(
      (message) => message.id === resolvedTargetMessageId
    );

    if (editIndex === -1) {
      throw new Error("未找到要修改的那条提问");
    }

    const userMessage = conversation.messages[editIndex];
    userMessage.content = input;
    userMessage.attachments = normalizeMessageAttachments(attachments);
    userMessage.composerMode = composerMode;
    conversation.messages = conversation.messages.slice(0, editIndex + 1);

    if (editIndex === 0) {
      conversation.title = buildPreviewTitle(input, attachments);
    }
    conversation.lastMessagePreview = buildMessagePreviewText(input, attachments);

    const assistantMessage = createMessage("assistant", "", {
      status: "streaming",
      modelId: assistantModelId,
      composerMode,
      messageKind: composerMode === "problem" ? "problem_plan" : "standard",
      thinkingSummary: "",
      thinkingMode: "none",
      thinkingActive: false,
    });
    conversation.messages.push(assistantMessage);

    return { userMessage, assistantMessage };
  }

  if (mode === "regenerate-assistant") {
    const assistantMessage = getLatestAssistantMessage(conversation);
    if (!assistantMessage) {
      throw new Error("当前会话里还没有可重生的回答");
    }

    assistantMessage.content = "";
    assistantMessage.status = "streaming";
    assistantMessage.error = "";
    assistantMessage.stopped = false;
    assistantMessage.modelId = assistantModelId;
    assistantMessage.composerMode = getLatestUserMessage(conversation)?.composerMode || composerMode;
    assistantMessage.messageKind = normalizeMessageKind(assistantMessage.messageKind);
    assistantMessage.thinkingSummary = "";
    assistantMessage.thinkingMode = "none";
    assistantMessage.thinkingActive = false;
    assistantMessage.attachments = [];
    assistantMessage.sources = [];
    assistantMessage.searchStatus = null;
    clearMessageSearchMeta(assistantMessage.id);
    setSearchSourcesExpanded(assistantMessage.id, false);
    delete state.insightPanels[assistantMessage.id];
    delete state.thinkingPanels[assistantMessage.id];

    return {
      userMessage: getLatestUserMessage(conversation),
      assistantMessage,
    };
  }

  if (mode === "continue-problem-plan") {
    const planState = getProblemPlanState(conversation, targetMessageId);
    if (
      !planState?.planMessage ||
      !planState?.userMessage ||
      (!planState.pending && !planState.retryable)
    ) {
      throw new Error("当前题眼卡片已失效，请重新提交题目");
    }

    const assistantMessage =
      planState.retryable && planState.continuationMessage
        ? planState.continuationMessage
        : createMessage("assistant", "", {
            status: "streaming",
            modelId: assistantModelId,
            composerMode: "problem",
            messageKind: "problem_blueprint",
            thinkingSummary: "",
            thinkingMode: "none",
            thinkingActive: false,
          });

    assistantMessage.content = "";
    assistantMessage.status = "streaming";
    assistantMessage.error = "";
    assistantMessage.stopped = false;
    assistantMessage.modelId = assistantModelId;
    assistantMessage.composerMode = "problem";
    assistantMessage.messageKind = "problem_blueprint";
    assistantMessage.thinkingSummary = "";
    assistantMessage.thinkingMode = "none";
    assistantMessage.thinkingActive = false;
    assistantMessage.attachments = [];
    assistantMessage.sources = [];
    assistantMessage.searchStatus = null;
    clearMessageSearchMeta(assistantMessage.id);
    setSearchSourcesExpanded(assistantMessage.id, false);
    delete state.insightPanels[assistantMessage.id];
    delete state.thinkingPanels[assistantMessage.id];

    if (!planState.retryable || !planState.continuationMessage) {
      conversation.messages.splice(planState.planIndex + 1, 0, assistantMessage);
    }
    return {
      userMessage: planState.userMessage,
      assistantMessage,
      reusedAssistantMessage: Boolean(planState.retryable && planState.continuationMessage),
    };
  }

  if (mode === "continue-problem-blueprint") {
    const blueprintState = getProblemBlueprintState(conversation, targetMessageId);
    if (
      !blueprintState?.blueprintMessage ||
      !blueprintState?.userMessage ||
      (!blueprintState.pending && !blueprintState.retryable)
    ) {
      throw new Error("当前问题链卡片已失效，请重新提交题目");
    }

    const assistantMessage =
      blueprintState.retryable && blueprintState.continuationMessage
        ? blueprintState.continuationMessage
        : createMessage("assistant", "", {
            status: "streaming",
            modelId: assistantModelId,
            composerMode: "problem",
            messageKind: "standard",
            thinkingSummary: "",
            thinkingMode: "none",
            thinkingActive: false,
          });

    assistantMessage.content = "";
    assistantMessage.status = "streaming";
    assistantMessage.error = "";
    assistantMessage.stopped = false;
    assistantMessage.modelId = assistantModelId;
    assistantMessage.composerMode = "problem";
    assistantMessage.messageKind = "standard";
    assistantMessage.thinkingSummary = "";
    assistantMessage.thinkingMode = "none";
    assistantMessage.thinkingActive = false;
    assistantMessage.attachments = [];
    assistantMessage.sources = [];
    assistantMessage.searchStatus = null;
    clearMessageSearchMeta(assistantMessage.id);
    setSearchSourcesExpanded(assistantMessage.id, false);
    delete state.insightPanels[assistantMessage.id];
    delete state.thinkingPanels[assistantMessage.id];

    if (!blueprintState.retryable || !blueprintState.continuationMessage) {
      conversation.messages.splice(blueprintState.blueprintIndex + 1, 0, assistantMessage);
    }
    return {
      userMessage: blueprintState.userMessage,
      assistantMessage,
      reusedAssistantMessage: Boolean(
        blueprintState.retryable && blueprintState.continuationMessage
      ),
    };
  }

  if (mode === "replan-problem") {
    const planState = getProblemPlanState(conversation, targetMessageId);
    if (!planState?.planMessage || !planState?.userMessage || !planState.pending) {
      throw new Error("当前题眼卡片已失效，请重新提交题目");
    }

    const assistantMessage = planState.planMessage;
    assistantMessage.content = "";
    assistantMessage.status = "streaming";
    assistantMessage.error = "";
    assistantMessage.stopped = false;
    assistantMessage.modelId = assistantModelId;
    assistantMessage.composerMode = "problem";
    assistantMessage.messageKind = "problem_plan";
    assistantMessage.thinkingSummary = "";
    assistantMessage.thinkingMode = "none";
    assistantMessage.thinkingActive = false;
    assistantMessage.attachments = [];
    assistantMessage.sources = [];
    assistantMessage.searchStatus = null;
    clearMessageSearchMeta(assistantMessage.id);
    setSearchSourcesExpanded(assistantMessage.id, false);
    delete state.insightPanels[assistantMessage.id];
    delete state.thinkingPanels[assistantMessage.id];

    return {
      userMessage: planState.userMessage,
      assistantMessage,
      reusedAssistantMessage: true,
    };
  }

  throw new Error("不支持的消息模式");
}
async function streamConversationReply(conversation, payload) {
  const controller = new AbortController();
  const activeStream = {
    conversationId: conversation.id,
    messageId: payload.assistantMessage.id,
    controller,
  };
  let terminalEventSeen = false;
  let lastStreamActivityAt = Date.now();
  let recoveryTimer = null;
  let recoveryInFlight = false;

  const markStreamActivity = () => {
    lastStreamActivityAt = Date.now();
  };

  const stopRecoveryWatchdog = () => {
    if (recoveryTimer) {
      clearInterval(recoveryTimer);
      recoveryTimer = null;
    }
  };

  const tryRecoverStalledStream = async () => {
    if (
      recoveryInFlight ||
      controller.signal.aborted ||
      state.streamingTask !== activeStream ||
      terminalEventSeen ||
      Date.now() - lastStreamActivityAt < 12000
    ) {
      return;
    }

    recoveryInFlight = true;
    try {
      const snapshot = await fetchConversationSnapshot(conversation.id);
      const recoveredAssistant = resolveRecoveredStreamAssistantMessage(snapshot, payload);
      if (!recoveredAssistant || recoveredAssistant.status === "streaming") {
        return;
      }

      const liveConversation = getConversationById(conversation.id) || conversation;
      const liveAssistant = applyRecoveredAssistantMessage(
        liveConversation,
        payload,
        recoveredAssistant
      );
      if (!liveAssistant) {
        return;
      }
      syncMessageSearchMetaFromMessage(liveAssistant);
      if (liveAssistant.thinkingSummary) {
        state.thinkingPanels[liveAssistant.id] = true;
      }
      markStreamActivity();
      controller.abort("stream-recovered");
    } catch (error) {
      // Ignore transient recovery failures and allow the watchdog to try again.
    } finally {
      recoveryInFlight = false;
    }
  };

  state.streamingTask = activeStream;
  conversation.updatedAt = new Date().toISOString();
  saveAndRender();
  scrollThreadToBottom(false);
  recoveryTimer = setInterval(() => {
    void tryRecoverStalledStream();
  }, 4000);

  try {
    const response = await fetch(`${API_BASE}/api/conversations/${conversation.id}/messages/stream`, {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: payload.input,
        mode: payload.mode,
        targetMessageId: payload.targetMessageId || "",
        attachments: payload.attachments || [],
        composerMode: normalizeComposerModeValue(payload.composerMode || "chat"),
        forceWebSearch: Boolean(payload.forceWebSearch),
      }),
      signal: controller.signal,
    });
    markStreamActivity();

    if (!response.ok) {
      throw await readApiErrorPayload(response, "生成失败，请稍后重试");
    }

    await consumeSseStream(response, async (eventName, eventData) => {
      markStreamActivity();
      const currentConversation = getConversationById(conversation.id);
      if (!currentConversation) {
        return;
      }

      if (eventName === "meta") {
        if (payload.userMessage && eventData.userMessage) {
          const previousUserMessageId = payload.userMessage.id;
          const normalizedUserMessage = normalizeMessage(eventData.userMessage);
          const messageIndex = currentConversation.messages.findIndex(
            (message) => message.id === previousUserMessageId
          );
          if (messageIndex !== -1) {
            currentConversation.messages[messageIndex] = {
              ...currentConversation.messages[messageIndex],
              ...normalizedUserMessage,
            };
          }
          payload.userMessage.id = normalizedUserMessage.id;
          payload.userMessage.attachments = normalizedUserMessage.attachments;
          payload.userMessage.content = normalizedUserMessage.content;
          payload.userMessage.createdAt = normalizedUserMessage.createdAt;
        } else if (payload.userMessage && eventData.userMessageId) {
          payload.userMessage.id = eventData.userMessageId;
        }
        if (eventData.assistantMessageId) {
          payload.assistantMessage.id = eventData.assistantMessageId;
          activeStream.messageId = eventData.assistantMessageId;
        }
        payload.assistantMessage.modelId = eventData.modelId || currentConversation.modelId;
        payload.assistantMessage.thinkingMode = eventData.thinkingMode || "none";
        payload.assistantMessage.thinkingSummary = "";
        payload.assistantMessage.thinkingActive = false;
        delete state.thinkingPanels[payload.assistantMessage.id];
        renderThread();
        return;
      }

      if (eventName === "search_status") {
        const shouldStickToBottom = isThreadNearBottom();
        updateMessageSearchMeta(payload.assistantMessage.id, eventData);
        if (eventData?.phase === "complete") {
          markMessageSearchComplete(
            payload.assistantMessage.id,
            payload.assistantMessage.sources,
            eventData?.message || ""
          );
        }
        payload.assistantMessage.searchStatus = normalizeMessageSearchStatus(eventData);
        renderThread();
        syncComposer();
        if (shouldStickToBottom) {
          scrollThreadToBottom();
        }
        return;
      }

      if (eventName === "search_sources") {
        const shouldStickToBottom = isThreadNearBottom();
        payload.assistantMessage.sources = normalizeMessageSources(eventData?.sources);
        if (payload.assistantMessage.sources.length) {
          markMessageSearchComplete(
            payload.assistantMessage.id,
            payload.assistantMessage.sources
          );
        }
        renderThread();
        if (shouldStickToBottom) {
          scrollThreadToBottom();
        }
        return;
      }

      if (eventName === "thinking_start") {
        const shouldStickToBottom = isThreadNearBottom();
        payload.assistantMessage.thinkingActive = true;
        if (isHomeTransitionMessage(payload.assistantMessage.id, "assistant")) {
          scheduleHomeTransitionCompletion(420);
        }
        renderThread();
        syncComposer();
        if (shouldStickToBottom) {
          scrollThreadToBottom();
        }
        return;
      }

      if (eventName === "thinking_delta") {
        const shouldStickToBottom = isThreadNearBottom();
        state.thinkingPanels[payload.assistantMessage.id] = true;
        const appendPromise = appendChunkCharacterByCharacter(
          payload.assistantMessage,
          "thinkingSummary",
          eventData.chunk || "",
          {
            signal: controller.signal,
            scroll: shouldStickToBottom,
          }
        );
        if (payload.assistantMessage.modelId !== "deepseek-reasoner") {
          await appendPromise;
        }
        return;
      }

      if (eventName === "delta") {
        const shouldStickToBottom = isThreadNearBottom();
        if (eventData.assistantMessageId && payload.assistantMessage.id !== eventData.assistantMessageId) {
          payload.assistantMessage.id = eventData.assistantMessageId;
          activeStream.messageId = eventData.assistantMessageId;
        }
        const appendPromise = appendChunkCharacterByCharacter(
          payload.assistantMessage,
          "content",
          eventData.chunk || "",
          {
            signal: controller.signal,
            scroll: shouldStickToBottom,
            delay: runtime.prefersReducedMotion ? 0 : 2,
            onBeforeFirstCharacter:
              payload.assistantMessage.thinkingMode === "animation-only"
                ? () => {
                    payload.assistantMessage.thinkingActive = false;
                  }
                : null,
          }
        );
        if (payload.assistantMessage.modelId !== "deepseek-reasoner") {
          await appendPromise;
        }
        if (
          payload.assistantMessage.thinkingMode === "none" &&
          isHomeTransitionMessage(payload.assistantMessage.id, "assistant")
        ) {
          scheduleHomeTransitionCompletion(260);
        }
        return;
      }

      if (eventName === "thinking_done") {
        if (payload.assistantMessage.modelId === "deepseek-reasoner") {
          await waitForStreamingQueueDrain(payload.assistantMessage.id, ["thinkingSummary"]);
        }
        if (typeof eventData?.summary === "string" && eventData.summary.trim()) {
          const visibleThinking = payload.assistantMessage.thinkingSummary;
          if (eventData.summary.startsWith(visibleThinking)) {
            await appendChunkCharacterByCharacter(
              payload.assistantMessage,
              "thinkingSummary",
              eventData.summary.slice(visibleThinking.length),
              {
                signal: controller.signal,
              }
            );
          } else {
            payload.assistantMessage.thinkingSummary = eventData.summary;
          }
        }
        payload.assistantMessage.thinkingActive = false;
        if (payload.assistantMessage.thinkingSummary) {
          state.thinkingPanels[payload.assistantMessage.id] = true;
        }
        clearStreamingPreviewTimer(payload.assistantMessage.id, "thinkingSummary");
        renderThread();
        syncComposer();
        return;
      }

      if (eventName === "done") {
        terminalEventSeen = true;
        const shouldStickToBottom = isThreadNearBottom();
        if (payload.assistantMessage.modelId === "deepseek-reasoner") {
          await waitForStreamingQueueDrain(payload.assistantMessage.id, [
            "thinkingSummary",
            "content",
          ]);
        }
        if (eventData.assistantMessage) {
          const normalizedAssistant = normalizeMessage(eventData.assistantMessage);
          if (normalizedAssistant.content.startsWith(payload.assistantMessage.content)) {
            await appendChunkCharacterByCharacter(
              payload.assistantMessage,
              "content",
              normalizedAssistant.content.slice(payload.assistantMessage.content.length),
              {
                signal: controller.signal,
                delay: runtime.prefersReducedMotion ? 0 : 2,
              }
            );
          }
          if (
            normalizedAssistant.thinkingSummary &&
            normalizedAssistant.thinkingSummary.startsWith(payload.assistantMessage.thinkingSummary)
          ) {
            await appendChunkCharacterByCharacter(
              payload.assistantMessage,
              "thinkingSummary",
              normalizedAssistant.thinkingSummary.slice(payload.assistantMessage.thinkingSummary.length),
              {
                signal: controller.signal,
              }
            );
          }
          Object.assign(payload.assistantMessage, normalizedAssistant);
        } else {
          payload.assistantMessage.status = "done";
          payload.assistantMessage.stopped = false;
          payload.assistantMessage.error = "";
          payload.assistantMessage.thinkingActive = false;
        }
        syncMessageSearchMetaFromMessage(payload.assistantMessage);
        if (payload.assistantMessage.thinkingSummary) {
          state.thinkingPanels[payload.assistantMessage.id] = true;
        }

        if (eventData.conversationSummary) {
          mergeConversationSummary(eventData.conversationSummary);
        }
        clearStreamingPreviewTimer(payload.assistantMessage.id, "thinkingSummary");
        clearStreamingQueueState(payload.assistantMessage.id, "thinkingSummary");
        clearStreamingQueueState(payload.assistantMessage.id, "content");
        if (isHomeConversationTransitionActive()) {
          setHomeConversationTransitionPhase("done");
        }
        renderThread();
        syncComposer();
        if (shouldStickToBottom) {
          scrollThreadToBottom();
        }
        return;
      }

      if (eventName === "error") {
        terminalEventSeen = true;
        payload.assistantMessage.status = "error";
        payload.assistantMessage.error = eventData.error || "生成失败，请稍后重试";
        payload.assistantMessage.thinkingActive = false;
        syncMessageSearchMetaFromMessage(payload.assistantMessage);
        clearStreamingPreviewTimer(payload.assistantMessage.id, "thinkingSummary");
        clearStreamingQueueState(payload.assistantMessage.id, "thinkingSummary");
        clearStreamingQueueState(payload.assistantMessage.id, "content");
        if (isHomeConversationTransitionActive()) {
          setHomeConversationTransitionPhase("done");
        }
        return;
      }
    });

    if (!terminalEventSeen && !controller.signal.aborted) {
      const snapshot = await fetchConversationSnapshot(conversation.id);
      const refreshedAssistant = resolveRecoveredStreamAssistantMessage(snapshot, payload);

      if (refreshedAssistant && refreshedAssistant.status !== "streaming") {
        const liveConversation = getConversationById(conversation.id) || conversation;
        const liveAssistant = applyRecoveredAssistantMessage(
          liveConversation,
          payload,
          refreshedAssistant
        );
        if (liveAssistant) {
          syncMessageSearchMetaFromMessage(liveAssistant);
          if (liveAssistant.thinkingSummary) {
            state.thinkingPanels[liveAssistant.id] = true;
          }
        }
      } else if (!refreshedAssistant || refreshedAssistant.status === "streaming") {
        payload.assistantMessage.status = "error";
        payload.assistantMessage.error = "连接已中断，请重试";
        payload.assistantMessage.stopped = false;
        payload.assistantMessage.thinkingActive = false;
        syncMessageSearchMetaFromMessage(payload.assistantMessage);
        clearStreamingArtifactsForMessageId(payload.assistantMessage.id);
        if (isHomeConversationTransitionActive()) {
          setHomeConversationTransitionPhase("done");
        }
        showToast("连接已中断，已停止等待并保留当前结果");
      }
    }
  } catch (error) {
    if (controller.signal.aborted) {
      clearStreamingArtifactsForMessageId(payload.assistantMessage.id);
      if (isHomeConversationTransitionActive()) {
        setHomeConversationTransitionPhase("done");
      }
      return;
    }

    payload.assistantMessage.status = "error";
    payload.assistantMessage.error = error.message || "生成失败，请稍后重试";
    payload.assistantMessage.stopped = false;
    payload.assistantMessage.thinkingActive = false;
    syncMessageSearchMetaFromMessage(payload.assistantMessage);
    clearStreamingArtifactsForMessageId(payload.assistantMessage.id);
    if (isHomeConversationTransitionActive()) {
      setHomeConversationTransitionPhase("done");
    }
    showToast(payload.assistantMessage.error);
  } finally {
    stopRecoveryWatchdog();
    if (state.streamingTask === activeStream) {
      state.streamingTask = null;
    }
    saveAndRender();
    scrollThreadToBottom();
  }
}

async function completeStructuredProblemStage(conversation, payload, options = {}) {
  const controller = new AbortController();
  const activeStream = {
    conversationId: conversation.id,
    messageId: payload.assistantMessage.id,
    controller,
    kind: "atomic-problem-stage",
  };
  const timeoutMs = Math.max(Number(options.timeoutMs) || 90000, 10000);
  const assistantSnapshot =
    payload.reusedAssistantMessage && payload.assistantMessage
      ? cloneMessageSnapshot(payload.assistantMessage)
      : null;

  state.streamingTask = activeStream;
  conversation.updatedAt = new Date().toISOString();
  saveAndRender();
  scrollThreadToBottom(false);

  try {
    const response = await fetch(`${API_BASE}/api/conversations/${conversation.id}/messages/stream`, {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: payload.input,
        mode: payload.mode,
        targetMessageId: payload.targetMessageId || "",
        attachments: payload.attachments || [],
        composerMode: normalizeComposerModeValue(payload.composerMode || "chat"),
        forceWebSearch: Boolean(payload.forceWebSearch),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw await readApiErrorPayload(response, "生成失败，请稍后重试");
    }

    let metaPayload = null;
    let donePayload = null;
    let errorMessage = "";
    let streamMonitorError = null;
    const streamMonitor = consumeSseStream(response, async (eventName, eventData) => {
      if (eventName === "meta") {
        metaPayload = eventData || null;
        if (payload.userMessage && eventData?.userMessageId) {
          payload.userMessage.id = eventData.userMessageId;
        }
        if (eventData?.assistantMessageId) {
          payload.assistantMessage.id = eventData.assistantMessageId;
          activeStream.messageId = eventData.assistantMessageId;
        }
        return;
      }

      if (eventName === "error") {
        errorMessage = eventData?.error || "生成失败，请稍后重试";
        throw new Error(errorMessage);
      }

      if (eventName === "done") {
        donePayload = eventData || null;
      }
    }).catch((error) => {
      streamMonitorError = error;
      return null;
    });

    const { snapshot, recoveredAssistant } = await waitForStructuredProblemStageSnapshot(
      conversation.id,
      payload,
      { timeoutMs }
    );

    if (streamMonitorError && !isTerminalAssistantMessage(recoveredAssistant)) {
      throw streamMonitorError;
    }

    const liveConversation = replaceConversation(snapshot);
    mergeConversationSummary(donePayload?.conversationSummary || snapshot);
    const liveAssistant =
      resolveStructuredStageAssistant(liveConversation, payload) ||
      resolveRecoveredStreamAssistantMessage(liveConversation, payload) ||
      (metaPayload?.assistantMessageId
        ? liveConversation.messages.find((message) => message.id === metaPayload.assistantMessageId)
        : null);
    if (payload.userMessage && metaPayload?.userMessageId) {
      payload.userMessage.id = metaPayload.userMessageId;
    } else if (payload.userMessage && liveAssistant) {
      const liveAssistantIndex = liveConversation.messages.findIndex(
        (message) => message.id === liveAssistant.id
      );
      const recoveredUser = getConversationPreviousUserMessage(liveConversation, liveAssistantIndex);
      if (recoveredUser?.role === "user") {
        payload.userMessage.id = recoveredUser.id;
      }
    }
    if (payload.assistantMessage && liveAssistant) {
      Object.assign(payload.assistantMessage, normalizeMessage(liveAssistant));
    }
    if (liveAssistant) {
      syncMessageSearchMetaFromMessage(liveAssistant);
      if (liveAssistant.thinkingSummary) {
        state.thinkingPanels[liveAssistant.id] = true;
      }
    }
    if (!controller.signal.aborted) {
      controller.abort();
    }
    await Promise.race([streamMonitor, wait(120)]);
    return;
  } catch (error) {
    if (controller.signal.aborted) {
      return;
    }

    if (assistantSnapshot) {
      Object.assign(payload.assistantMessage, assistantSnapshot);
    } else {
      payload.assistantMessage.status = "error";
      payload.assistantMessage.error = error.message || "生成失败，请稍后重试";
      payload.assistantMessage.stopped = false;
      payload.assistantMessage.thinkingActive = false;
    }
    syncMessageSearchMetaFromMessage(payload.assistantMessage);
    clearStreamingArtifactsForMessageId(payload.assistantMessage.id);
    if (isHomeConversationTransitionActive()) {
      setHomeConversationTransitionPhase("done");
    }
    showToast(payload.assistantMessage.error);
  } finally {
    if (state.streamingTask === activeStream) {
      state.streamingTask = null;
    }
    saveAndRender();
    scrollThreadToBottom();
  }
}

async function continueProblemPlan(messageId) {
  const conversation = getActiveConversation();
  if (!conversation || state.threadLoadingConversationId) return;

  if (state.streamingTask) {
    await stopStreaming(true);
  }

  const planState = getProblemPlanState(conversation, messageId);
  if (
    !planState?.planMessage ||
    !planState?.userMessage ||
    (!planState.pending && !planState.retryable)
  ) {
    showToast("这张题眼卡片已经失效，请重新提交题目");
    return;
  }

  const optimistic = prepareOptimisticStream(
    conversation,
    "",
    "continue-problem-plan",
    [],
    messageId,
    {
      assistantModelId: conversation.modelId,
      composerMode: "problem",
    }
  );
  saveAndRender();
  scrollThreadToBottom(false);

  await completeStructuredProblemStage(conversation, {
    mode: "continue-problem-plan",
    targetMessageId: messageId,
    input: "",
    attachments: [],
    composerMode: "problem",
    ...optimistic,
  });
}

async function continueProblemBlueprint(messageId) {
  const conversation = getActiveConversation();
  if (!conversation || state.threadLoadingConversationId) return;

  if (state.streamingTask) {
    await stopStreaming(true);
  }

  const blueprintState = getProblemBlueprintState(conversation, messageId);
  if (
    !blueprintState?.blueprintMessage ||
    !blueprintState?.userMessage ||
    (!blueprintState.pending && !blueprintState.retryable)
  ) {
    showToast("这张问题链卡片已经失效，请重新提交题目");
    return;
  }

  const optimistic = prepareOptimisticStream(
    conversation,
    "",
    "continue-problem-blueprint",
    [],
    messageId,
    {
      assistantModelId: conversation.modelId,
      composerMode: "problem",
    }
  );
  saveAndRender();
  scrollThreadToBottom(false);

  await streamConversationReply(conversation, {
    mode: "continue-problem-blueprint",
    targetMessageId: messageId,
    input: "",
    attachments: [],
    composerMode: "problem",
    ...optimistic,
  });
}

async function retryProblemBlueprint(messageId) {
  const conversation = getActiveConversation();
  if (!conversation || state.threadLoadingConversationId) return;

  const blueprintState = getProblemBlueprintState(conversation, messageId);
  if (!blueprintState?.planMessage) {
    showToast("这张问题链卡片已经失效，请重新提交题目");
    return;
  }

  await continueProblemPlan(blueprintState.planMessage.id);
}

async function replanProblemPlan(messageId) {
  const conversation = getActiveConversation();
  if (!conversation || state.threadLoadingConversationId) return;

  if (state.streamingTask) {
    await stopStreaming(true);
  }

  const planState = getProblemPlanState(conversation, messageId);
  if (!planState?.planMessage || !planState?.userMessage || !planState.pending) {
    showToast("这张题眼卡片已经失效，请重新提交题目");
    return;
  }

  const optimistic = prepareOptimisticStream(
    conversation,
    "",
    "replan-problem",
    [],
    messageId,
    {
      assistantModelId: conversation.modelId,
      composerMode: "problem",
    }
  );
  saveAndRender();
  scrollThreadToBottom(false);

  await completeStructuredProblemStage(conversation, {
    mode: "replan-problem",
    targetMessageId: messageId,
    input: "",
    attachments: [],
    composerMode: "problem",
    ...optimistic,
  });
}

function applyMutationResponse(conversation, optimisticPayload, responseData) {
  if (!conversation || !responseData) {
    return;
  }

  if (optimisticPayload.userMessage && responseData.userMessage) {
    const previousUserMessageId = optimisticPayload.userMessage.id;
    const normalizedUserMessage = normalizeMessage(responseData.userMessage);
    const userMessageIndex = conversation.messages.findIndex(
      (message) => message.id === previousUserMessageId
    );

    if (userMessageIndex !== -1) {
      conversation.messages[userMessageIndex] = {
        ...conversation.messages[userMessageIndex],
        ...normalizedUserMessage,
      };
    }

    Object.assign(optimisticPayload.userMessage, normalizedUserMessage);
  }

  if (optimisticPayload.assistantMessage && responseData.assistantMessage) {
    const previousAssistantMessageId = optimisticPayload.assistantMessage.id;
    const normalizedAssistantMessage = normalizeMessage(responseData.assistantMessage);
    const assistantMessageIndex = conversation.messages.findIndex(
      (message) => message.id === previousAssistantMessageId
    );

    if (assistantMessageIndex !== -1) {
      conversation.messages[assistantMessageIndex] = {
        ...conversation.messages[assistantMessageIndex],
        ...normalizedAssistantMessage,
      };
    }

    Object.assign(optimisticPayload.assistantMessage, normalizedAssistantMessage);
  }

  if (responseData.conversationSummary) {
    mergeConversationSummary(responseData.conversationSummary);
  }
}

async function generateImageConversationReply(conversation, payload) {
  const controller = new AbortController();
  const activeTask = {
    conversationId: conversation.id,
    messageId: payload.assistantMessage.id,
    controller,
    kind: "image",
  };

  state.streamingTask = activeTask;
  conversation.updatedAt = new Date().toISOString();
  saveAndRender();
  scrollThreadToBottom(false);

  try {
    const response = await fetch(`${API_BASE}/api/conversations/${conversation.id}/messages/image`, {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: payload.input,
        mode: payload.mode,
        targetMessageId: payload.targetMessageId || "",
        attachments: payload.attachments || [],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw await readApiErrorPayload(response, "生成图片失败，请稍后重试");
    }

    const result = await response.json();
    applyMutationResponse(conversation, payload, result);
    if (isHomeConversationTransitionActive()) {
      setHomeConversationTransitionPhase("done");
    }
  } catch (error) {
    if (controller.signal.aborted) {
      if (isHomeConversationTransitionActive()) {
        setHomeConversationTransitionPhase("done");
      }
      return;
    }

    payload.assistantMessage.status = "error";
    payload.assistantMessage.error = error.message || "生成图片失败，请稍后重试";
    payload.assistantMessage.stopped = false;
    payload.assistantMessage.thinkingActive = false;
    if (isHomeConversationTransitionActive()) {
      setHomeConversationTransitionPhase("done");
    }
    showToast(payload.assistantMessage.error);
  } finally {
    if (state.streamingTask === activeTask) {
      state.streamingTask = null;
    }
    saveAndRender();
    scrollThreadToBottom();
  }
}

async function sendPrompt(rawInput) {
  if (isAuthGateVisible()) {
    renderAuthGate();
    return;
  }

  const input = rawInput.trim();
  const explicitComposerMode = normalizeComposerModeValue(state.composerMode);
  const blockingReason = getComposerBlockingReason();
  const editingTargetMessageId = state.editingMessageId || "";
  const optimisticAttachments = state.composerAttachments
    .map((attachment) => normalizeComposerAttachment({ ...attachment }))
    .filter(Boolean);
  const requestAttachments = buildComposerRequestAttachments();
  const autoRoute = inferComposerAutoTaskRoute({
    input,
    attachments: optimisticAttachments,
    composerMode: explicitComposerMode,
    selectedTemplate: state.selectedComposerTemplate,
    dismissedSignature: state.composerAutoRouteDismissedSignature,
  });
  const composerMode =
    explicitComposerMode === "chat" && autoRoute.mode !== "chat" ? autoRoute.mode : explicitComposerMode;

  if ((!input && !optimisticAttachments.length) || isComposerConversationLoading()) {
    return;
  }

  if (blockingReason) {
    showToast(blockingReason);
    return;
  }

  const isHomeFirstSend =
    !getActiveConversation() && !state.editingMessageId && !runtime.prefersReducedMotion && Boolean(input);
  const startComposerRect = isHomeFirstSend
    ? getRectSnapshot(elements.composerShell?.getBoundingClientRect())
    : null;

  closeMenus();
  if (input) {
    triggerComposerSendAnimation(input);
  }

  if (state.streamingTask) {
    await stopStreaming(true);
  }

  let conversation = getActiveConversation();
  if (!conversation) {
    conversation = await createConversationRemote(state.activeModelId);
    state.activeConversationId = conversation.id;
  }

  const mode = editingTargetMessageId ? "edit-user-message" : "append";
  const optimistic = prepareOptimisticStream(
    conversation,
    input,
    mode,
    optimisticAttachments,
    editingTargetMessageId,
    {
      assistantModelId: composerMode === "image" ? IMAGE_GENERATION_MODEL_ID : conversation.modelId,
      composerMode,
    }
  );

  if (isHomeFirstSend) {
    runtime.firstMessageTransitionIds.userMessageId = optimistic.userMessage?.id || null;
    runtime.firstMessageTransitionIds.assistantMessageId = optimistic.assistantMessage?.id || null;
    runtime.homeConversationTransition = {
      phase: "exiting-hero",
      text: input,
      hideRealUserBubble: true,
    };
    runtime.transitionOverlay.visible = false;
  }

  state.sidebarFilter = "all";
  state.promptPanelOpen = false;
  state.workbenchPanelOpen = false;
  state.mobileSidebarOpen = false;
  clearComposerTemplateSelection();
  state.composerText = "";
  resetSlashMenuState();
  state.editingMessageId = null;
  clearComposerAttachments();
  saveAndRender();

  if (isHomeFirstSend) {
    await runHomeConversationTransitionSequence({
      input,
      userMessageId: optimistic.userMessage?.id,
      startComposerRect,
    });
  } else {
    scrollThreadToBottom(false);
  }

  const requestPayload = {
    mode,
    targetMessageId: editingTargetMessageId,
    input,
    attachments: requestAttachments,
    composerMode,
    forceWebSearch: Boolean(autoRoute.active && autoRoute.forceWebSearch),
    ...optimistic,
  };

  if (composerMode === "image") {
    await generateImageConversationReply(conversation, requestPayload);
    return;
  }

  if (normalizeMessageKind(optimistic.assistantMessage?.messageKind) !== "standard") {
    await completeStructuredProblemStage(conversation, requestPayload);
    return;
  }

  await streamConversationReply(conversation, requestPayload);
}

async function stopStreaming(silent) {
  if (!state.streamingTask) return;

  const activeStream = state.streamingTask;
  const conversation = getConversationById(activeStream.conversationId);
  const message = conversation?.messages.find((item) => item.id === activeStream.messageId);

  activeStream.controller.abort();

  if (message) {
    message.status = "done";
    message.stopped = true;
    message.thinkingActive = false;
    syncMessageSearchMetaFromMessage(message);
    clearStreamingPreviewTimer(message.id, "thinkingSummary");
    clearStreamingQueueState(message.id, "thinkingSummary");
    clearStreamingQueueState(message.id, "content");
  }

  state.streamingTask = null;
  saveAndRender();
  if (!silent) {
    showToast("已停止生成");
  }
}
async function regenerateLatestAssistantMessage(messageId) {
  const conversation = getActiveConversation();
  if (!conversation || state.threadLoadingConversationId) return;

  if (state.streamingTask) {
    await stopStreaming(true);
  }

  const assistantMessage = conversation.messages.find((message) => message.id === messageId);
  const previousUser = [...conversation.messages]
    .slice(0, conversation.messages.findIndex((message) => message.id === messageId))
    .reverse()
    .find((message) => message.role === "user");

  if (!assistantMessage || !previousUser) return;

  if (isProblemPlanMessage(assistantMessage)) {
    await replanProblemPlan(messageId);
    return;
  }

  const composerMode = normalizeComposerModeValue(previousUser.composerMode);
  const isImageGeneration =
    composerMode === "image" || isImageGenerationAssistantMessage(assistantMessage);
  const optimistic = prepareOptimisticStream(
    conversation,
    previousUser.content,
    "regenerate-assistant",
    [],
    "",
    {
      assistantModelId: isImageGeneration ? IMAGE_GENERATION_MODEL_ID : conversation.modelId,
      composerMode,
    }
  );
  saveAndRender();
  scrollThreadToBottom(false);

  const requestPayload = {
    mode: "regenerate-assistant",
    input: previousUser.content,
    composerMode,
    ...optimistic,
  };

  if (isImageGeneration) {
    await generateImageConversationReply(conversation, requestPayload);
    return;
  }

  await streamConversationReply(conversation, requestPayload);
}

async function retryErrorMessage(messageId) {
  const conversation = getActiveConversation();
  const message = conversation?.messages.find((item) => item.id === messageId);
  if (isProblemPlanMessage(message)) {
    await replanProblemPlan(messageId);
    return;
  }
  await regenerateLatestAssistantMessage(messageId);
}

function editLatestUserMessage(messageId) {
  const conversation = getActiveConversation();
  if (!conversation) return;
  const targetMessage = conversation.messages.find((item) => item.id === messageId);
  if (!targetMessage) return;

  state.editingMessageId = targetMessage.id;
  clearComposerTemplateSelection();
  state.composerText = targetMessage.content;
  state.composerMode = getComposerModeForUserMessage(conversation, targetMessage.id);
  setComposerAttachments(hydrateComposerAttachmentsFromMessage(targetMessage));
  saveAndRender();
  elements.composerInput.focus();
  elements.composerInput.setSelectionRange(
    elements.composerInput.value.length,
    elements.composerInput.value.length
  );
  showToast("已回填到输入框，可以直接编辑并重发");
}

function fallbackCopy(text, onSuccess, onFailure) {
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "readonly");
  helper.style.position = "absolute";
  helper.style.left = "-9999px";
  document.body.appendChild(helper);
  helper.select();
  try {
    document.execCommand("copy");
    onSuccess();
  } catch (error) {
    onFailure();
  } finally {
    document.body.removeChild(helper);
  }
}

function copyText(text, successMessage) {
  const onSuccess = () => showToast(successMessage);
  const onFailure = () => showToast("复制失败，请重试");

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(onSuccess).catch(() => {
      fallbackCopy(text, onSuccess, onFailure);
    });
    return;
  }

  fallbackCopy(text, onSuccess, onFailure);
}

const INSIGHT_KEYWORD_RULES = [
  { label: "结论", pattern: /结论|答案|所以|因此|最终|故|可知|得到|说明|意味着/ },
  { label: "前提", pattern: /前提|条件|定义域|限制|范围|假设|必须|不能/ },
  { label: "依据", pattern: /因为|由于|依据|根据|由此|原因|证明|推出/ },
  { label: "方法", pattern: /步骤|方法|先|再|然后|最后|切入|入手|观察|转化/ },
  { label: "注意", pattern: /注意|易错|风险|避免|不要|陷阱|提醒|关键/ },
  { label: "行动", pattern: /下一步|建议|执行|操作|点击|打开|查看|复制/ },
];

function getInsightMarkdownSource(message) {
  const { cleanContent } = getMessageArtifacts(message?.content || "");
  return String(cleanContent || "").replace(/\r\n/g, "\n").trim();
}

function stripInsightCodeBlocks(text) {
  return String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ");
}

function cleanInsightText(text) {
  return stripInsightCodeBlocks(text)
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s*(?:[-*+]|\d+[.)]|[（(]?\d+[）)])\s+/gm, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeInsightSnippet(text, maxLength = 116) {
  const cleaned = cleanInsightText(text)
    .replace(/\s+([，。；：、,.!?;:)）])/g, "$1")
    .replace(/([（(])\s+/g, "$1")
    .trim();
  if (!cleaned) return "";
  if (cleaned.length <= maxLength) return cleaned;
  const truncated = cleaned.slice(0, maxLength - 1).replace(/[，,、；;：:\s]+$/g, "");
  return `${truncated}…`;
}

function extractInsightHeadings(source) {
  return String(source || "")
    .split(/\n+/)
    .map((line) => line.match(/^\s{0,3}#{1,4}\s+(.+)$/)?.[1])
    .filter(Boolean)
    .map((line) => normalizeInsightSnippet(line, 72))
    .filter(Boolean);
}

function extractInsightBullets(source) {
  return String(source || "")
    .split(/\n+/)
    .map((line) =>
      line.match(/^\s*(?:[-*+]|\d+[.)]|[（(]?\d+[）)])\s+(.+)$/)?.[1]
    )
    .filter(Boolean)
    .map((line) => normalizeInsightSnippet(line, 110))
    .filter(Boolean);
}

function splitInsightSentences(source) {
  const prepared = stripInsightCodeBlocks(source)
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/([。！？；!?;])\s*/g, "$1\n")
    .replace(/\n{2,}/g, "\n");

  return prepared
    .split(/\n+/)
    .map((line) => normalizeInsightSnippet(line, 122))
    .filter((line) => line.length >= 8 && !/^[|:：\-—\s]+$/.test(line));
}

function findInsightRule(text) {
  return INSIGHT_KEYWORD_RULES.find((rule) => rule.pattern.test(text || ""));
}

function inferInsightLabel(text, fallback, mode) {
  const rule = findInsightRule(text);
  if (!rule) return fallback;
  if (mode === "keypoints" && rule.label === "步骤") return "方法";
  return rule.label;
}

function addInsightItem(items, label, text, maxLength = 116) {
  const normalized = normalizeInsightSnippet(text, maxLength);
  if (!normalized || normalized.length < 6) return false;
  const comparable = normalized.replace(/[^\w\u4e00-\u9fff]+/g, "").toLowerCase();
  if (!comparable) return false;
  const duplicate = items.some((item) => {
    const existing = item.text.replace(/[^\w\u4e00-\u9fff]+/g, "").toLowerCase();
    return existing === comparable || existing.includes(comparable) || comparable.includes(existing);
  });
  if (duplicate) return false;
  items.push({ label, text: normalized });
  return true;
}

function extractInsightCandidates(message) {
  const source = getInsightMarkdownSource(message);
  const headings = extractInsightHeadings(source);
  const bullets = extractInsightBullets(source);
  const sentences = splitInsightSentences(source);
  const keywordSentences = sentences.filter((line) => findInsightRule(line));
  const plain = normalizeInsightSnippet(source, 150);
  return { source, headings, bullets, sentences, keywordSentences, plain };
}

function buildInsightCopyText(title, items) {
  return [
    title,
    "",
    ...items.map((item, index) => `${index + 1}. ${item.label}：${item.text}`),
  ].join("\n");
}

function buildSummaryInsight(message) {
  const candidates = extractInsightCandidates(message);
  const items = [];

  if (candidates.sentences[0]) {
    addInsightItem(items, "主旨", candidates.sentences[0], 118);
  }
  candidates.keywordSentences.forEach((line, index) => {
    addInsightItem(items, inferInsightLabel(line, index ? "补充" : "重点", "summary"), line, 118);
  });
  candidates.bullets.forEach((line, index) => {
    addInsightItem(items, inferInsightLabel(line, index ? "补充" : "清单", "summary"), line, 112);
  });
  candidates.sentences.forEach((line, index) => {
    addInsightItem(items, inferInsightLabel(line, index ? "补充" : "重点", "summary"), line, 112);
  });
  candidates.headings.forEach((line) => addInsightItem(items, "结构", line, 72));
  if (!items.length && candidates.plain) {
    addInsightItem(items, "摘要", candidates.plain, 118);
  }

  const selectedItems = items.slice(0, 5);
  return {
    variant: "summary",
    title: "总结要点",
    eyebrow: "Summary",
    body: selectedItems.length > 1 ? "把这条回答压缩成可复盘的阅读摘要。" : "当前内容较短，已压缩为一句核心摘要。",
    items: selectedItems,
    copyText: buildInsightCopyText("总结要点", selectedItems),
  };
}

function buildKeypointsInsight(message) {
  const candidates = extractInsightCandidates(message);
  const items = [];
  const keywordHeavySentences = candidates.sentences.filter(
    (line) => findInsightRule(line) || /核心|重点|关键|最|只|必须|不要/.test(line)
  );

  if (keywordHeavySentences[0] || candidates.sentences[0]) {
    addInsightItem(items, "核心", keywordHeavySentences[0] || candidates.sentences[0], 92);
  }
  candidates.keywordSentences.forEach((line) => {
    addInsightItem(items, inferInsightLabel(line, "重点", "keypoints"), line, 92);
  });
  candidates.bullets.forEach((line) => {
    addInsightItem(items, inferInsightLabel(line, "抓手", "keypoints"), line, 88);
  });
  candidates.sentences.forEach((line) => {
    addInsightItem(items, inferInsightLabel(line, "重点", "keypoints"), line, 88);
  });
  if (!items.length && candidates.plain) {
    addInsightItem(items, "重点", candidates.plain, 92);
  }

  const selectedItems = items.slice(0, 4);
  return {
    variant: "keypoints",
    title: "提炼重点",
    eyebrow: "Key Points",
    body: "只保留最影响理解和下一步行动的内容。",
    items: selectedItems,
    copyText: buildInsightCopyText("提炼重点", selectedItems),
  };
}

function buildInsight(message, mode) {
  const compactText = getInsightMarkdownSource(message).replace(/\s+/g, " ").trim();
  const snippet = compactText.slice(0, 56) || "当前回答";

  if (mode === "learning-followup") {
    return {
      variant: "followup",
      title: "继续追问",
      eyebrow: "Follow-up",
      body: `可以围绕“${snippet}”继续追问背景、限制条件、可执行步骤，或让 AI 给出更具体的下一步建议。`,
    };
  }

  if (mode === "learning-summary") {
    return buildSummaryInsight(message);
  }

  return buildKeypointsInsight(message);
}
function toggleInsight(messageId, mode) {
  const conversation = getActiveConversation();
  if (!conversation) return;
  const message = conversation.messages.find((item) => item.id === messageId);
  if (!message) return;

  const current = state.insightPanels[messageId];
  if (current && current.mode === mode) {
    delete state.insightPanels[messageId];
  } else {
    state.insightPanels[messageId] = {
      mode,
      ...buildInsight(message, mode),
    };
  }
  saveAndRender();
}

function syncActiveArtifactWorkspaceFromMessage(messageId, kind, message) {
  const active = state.artifactWorkspace.active;
  if (
    !active ||
    !state.artifactWorkspace.open ||
    active.messageId !== messageId ||
    active.kind !== kind
  ) {
    return;
  }

  const descriptor = getMessageArtifactDescriptors(message).find(
    (item) => item.id === active.id || item.kind === kind
  );
  if (!descriptor) {
    return;
  }

  state.artifactWorkspace.active = descriptor;
}

async function generateArtifactForMessage(messageId, kind) {
  const conversation = getActiveConversation();
  if (!conversation || state.threadLoadingConversationId) {
    return;
  }

  const message = conversation.messages.find((item) => item.id === messageId);
  if (!message || message.role !== "assistant") {
    return;
  }

  const job = getArtifactJob(messageId, kind);
  if (job?.status === "generating") {
    return;
  }

  setArtifactJobState(messageId, kind, { status: "generating" });
  saveAndRender();

  try {
    const payload = await generateArtifactRemote(conversation.id, messageId, kind);
    const nextMessage = replaceMessageInConversation(conversation.id, payload.message);
    if (payload.conversationSummary) {
      mergeConversationSummary(payload.conversationSummary);
    }
    clearArtifactJobState(messageId, kind);
    setArtifactTransition(messageId, kind, "resolved");
    if (nextMessage) {
      syncActiveArtifactWorkspaceFromMessage(messageId, kind, nextMessage);
    }
    saveAndRender();
    showToast(kind === "graph" ? "函数图已生成" : "动态几何已生成");
  } catch (error) {
    setArtifactJobState(messageId, kind, {
      status: "error",
      error: error.message || "生成失败，请重试",
    });
    setArtifactTransition(messageId, kind, "error");
    saveAndRender();
  }
}

function openHistoryView(options = {}) {
  closeArtifactWorkspace({ renderNow: false });
  state.workspaceView = "history";
  state.promptPanelOpen = false;
  state.workbenchPanelOpen = false;
  state.organizationPanel.open = false;
  state.historyFolderMenuOpen = false;
  state.sidebarMoreMenuOpen = false;
  state.modelMenuOpen = false;
  state.userMenuOpen = false;
  state.contextMenu.open = false;
  state.contextMenu.conversationId = null;
  state.mobileSidebarOpen = false;

  if (Object.prototype.hasOwnProperty.call(options, "scope")) {
    state.historyScope = options.scope || "all";
    state.sidebarFilter = state.historyScope === "favorites" ? "favorites" : "all";
  }
  if (Object.prototype.hasOwnProperty.call(options, "folderId")) {
    state.historyFolderId = options.folderId || "all";
    state.sidebarFolderId = state.historyFolderId;
  }
  if (Object.prototype.hasOwnProperty.call(options, "tagId")) {
    state.historyTagId = options.tagId || null;
    state.sidebarTagId = state.historyTagId;
  }
}

async function openConversation(conversationId) {
  if (state.streamingTask) {
    await stopStreaming(true);
  }
  closeArtifactWorkspace({ renderNow: false });
  clearComposerAttachments();
  clearComposerTemplateSelection();
  state.workspaceView = "chat";
  state.activeConversationId = conversationId;
  state.editingMessageId = null;
  state.composerMode = "chat";
  resetSlashMenuState();
  state.mobileSidebarOpen = false;
  state.threadLoadingConversationId = conversationId;
  closeMenus();
  saveAndRender();

  try {
    await fetchConversationDetail(conversationId);
  } catch (error) {
    showToast(error.message || "加载会话失败，请重试");
  } finally {
    state.threadLoadingConversationId = null;
    saveAndRender();
    scheduleThreadEnhancementRefresh();
    requestAnimationFrame(() => {
      elements.workspaceContent.scrollTop = 0;
    });
  }
}

async function resetToEmptyState() {
  if (state.streamingTask) {
    await stopStreaming(true);
  }
  closeArtifactWorkspace({ renderNow: false });
  clearComposerAttachments();
  clearComposerTemplateSelection();
  state.workspaceView = "chat";
  state.activeConversationId = null;
  state.sidebarFilter = "all";
  state.sidebarFolderId = "all";
  state.sidebarTagId = null;
  state.historyQuery = "";
  state.historySort = "updated-desc";
  state.historyFolderId = "all";
  state.historyTagId = null;
  state.historyScope = "all";
  state.editingMessageId = null;
  state.composerText = "";
  state.composerMode = "chat";
  resetSlashMenuState();
  state.mobileSidebarOpen = false;
  state.promptPanelOpen = false;
  state.workbenchPanelOpen = false;
  state.organizationPanel = createEmptyOrganizationPanelState();
  state.threadLoadingConversationId = null;
  closeMenus();
  saveAndRender();
  elements.composerInput.focus();
}

function resetSidebarFilters() {
  state.sidebarFilter = "all";
  state.sidebarFolderId = "all";
  state.sidebarTagId = null;
  state.historyScope = "all";
  state.historyFolderId = "all";
  state.historyTagId = null;
}

function toggleFavoritesFilter() {
  openHistoryView({
    scope: state.historyScope === "favorites" ? "all" : "favorites",
  });
  saveAndRender();
}

function openOrganizationPanel(mode = "manage", conversationId = null, focusReturnFallback = null) {
  const wasOpen = Boolean(state.organizationPanel?.open);
  if (!wasOpen) {
    rememberOverlayFocusReturnTarget("organizationPanel", focusReturnFallback);
  }
  state.organizationPanel = {
    open: true,
    mode,
    conversationId: conversationId || state.activeConversationId || null,
  };
  state.promptPanelOpen = false;
  state.workbenchPanelOpen = false;
  state.modelMenuOpen = false;
  state.userMenuOpen = false;
  state.sidebarMoreMenuOpen = false;
  state.contextMenu.open = false;
  state.contextMenu.conversationId = null;
  saveAndRender();
  if (!wasOpen) {
    focusOverlaySurface("organizationPanel");
  }
}

function closeOrganizationPanel() {
  if (!state.organizationPanel?.open) {
    return;
  }
  state.organizationPanel = {
    ...state.organizationPanel,
    open: false,
  };
  saveAndRender();
  restoreOverlayFocus("organizationPanel");
}

async function updateConversationFolder(conversationId, folderId) {
  const nextConversation = await patchConversationRemote(conversationId, {
    folderId: folderId || null,
  });
  mergeConversationSummary(nextConversation);
  syncOrganizationSelections();
  saveAndRender();
  return nextConversation;
}

async function toggleConversationTagAssignment(conversationId, tagId) {
  const conversation = getConversationById(conversationId);
  if (!conversation) {
    return null;
  }

  const nextTagIds = new Set((conversation.tags || []).map((tag) => tag.id));
  if (nextTagIds.has(tagId)) {
    nextTagIds.delete(tagId);
  } else {
    nextTagIds.add(tagId);
  }

  const nextConversation = await patchConversationRemote(conversationId, {
    tagIds: Array.from(nextTagIds),
  });
  mergeConversationSummary(nextConversation);
  syncOrganizationSelections();
  saveAndRender();
  return nextConversation;
}

async function toggleConversationFavorite(conversationId, silent) {
  const conversation = getConversationById(conversationId);
  if (!conversation) return;

  const updatedConversation = await patchConversationRemote(conversationId, {
    isFavorited: !conversation.isFavorited,
  });

  mergeConversationSummary(updatedConversation);
  saveAndRender();
  if (!silent) {
    showToast(updatedConversation.isFavorited ? "已加入收藏" : "已取消收藏");
  }
}

function togglePromptPanel(force, focusReturnFallback = null) {
  resetSlashMenuState();
  const nextOpen = typeof force === "boolean" ? force : !state.promptPanelOpen;
  const wasOpen = Boolean(state.promptPanelOpen);
  if (nextOpen && !wasOpen) {
    rememberOverlayFocusReturnTarget("promptPanel", focusReturnFallback);
  }
  state.promptPanelOpen = nextOpen;
  state.workbenchPanelOpen = false;
  state.organizationPanel.open = false;
  state.modelMenuOpen = false;
  state.userMenuOpen = false;
  state.sidebarMoreMenuOpen = false;
  state.contextMenu.open = false;
  saveAndRender();
  if (nextOpen) {
    focusOverlaySurface("promptPanel");
  } else if (wasOpen) {
    restoreOverlayFocus("promptPanel");
  }
}

function toggleWorkbenchPanel(force, focusReturnFallback = null) {
  resetSlashMenuState();
  const nextOpen = typeof force === "boolean" ? force : !state.workbenchPanelOpen;
  const wasOpen = Boolean(state.workbenchPanelOpen);
  if (nextOpen && !wasOpen) {
    rememberOverlayFocusReturnTarget("workbenchPanel", focusReturnFallback);
  }
  state.workbenchPanelOpen = nextOpen;
  state.promptPanelOpen = false;
  state.organizationPanel.open = false;
  state.modelMenuOpen = false;
  state.userMenuOpen = false;
  state.sidebarMoreMenuOpen = false;
  state.contextMenu.open = false;
  state.contextMenu.conversationId = null;
  saveAndRender();
  if (nextOpen) {
    focusOverlaySurface("workbenchPanel");
  } else if (wasOpen) {
    restoreOverlayFocus("workbenchPanel");
  }
}

function openContextMenu(conversationId, button) {
  const rect = button.getBoundingClientRect();
  const width = 220;
  runtime.contextMenuTriggerButton = button;
  rememberMenuFocusReturnTarget("contextMenu", button);
  runtime.contextMenuSnapshot = {
    conversationId,
    top: Math.min(rect.bottom + 8, window.innerHeight - 238),
    left: Math.min(rect.right - width, window.innerWidth - width - 12),
  };
  closeMenus({ except: ["contextMenu"] });
  state.contextMenu = {
    open: true,
    conversationId,
    top: runtime.contextMenuSnapshot.top,
    left: runtime.contextMenuSnapshot.left,
  };
  saveAndRender();
  focusMenuSurface("contextMenu", { preferActive: false });
}

async function handleContextAction(action, conversationId) {
  const conversation = getConversationById(conversationId);
  if (!conversation) return;

  if (action === "rename") {
    const nextTitle = window.prompt("重命名会话", conversation.title);
    if (nextTitle && nextTitle.trim()) {
      await patchConversationRemote(conversationId, {
        title: nextTitle.trim(),
      });
      showToast("已更新会话标题");
    }
  }

  if (action === "favorite") {
    await toggleConversationFavorite(conversationId, false);
  }

  if (action === "move-folder") {
    openOrganizationPanel("move-folder", conversationId, runtime.contextMenuTriggerButton);
    return;
  }

  if (action === "edit-tags") {
    openOrganizationPanel("edit-tags", conversationId, runtime.contextMenuTriggerButton);
    return;
  }

  if (action === "delete") {
    const confirmed = window.confirm(`确认删除“${conversation.title}”吗？`);
    if (confirmed) {
      await deleteConversationRemote(conversationId);
      if (state.activeConversationId === conversationId) {
        state.activeConversationId = null;
        state.composerText = "";
        state.editingMessageId = null;
        clearComposerAttachments();
      }
      showToast("会话已删除");
    }
  }

  state.contextMenu.open = false;
  state.contextMenu.conversationId = null;
  saveAndRender();
}

async function handleOrganizationPanelAction(action, value, conversationId) {
  if (action === "create-folder") {
    const nextName = window.prompt("新建文件夹", "");
    if (nextName && nextName.trim()) {
      await createFolderRemote(nextName.trim());
      showToast("已创建文件夹");
      saveAndRender();
    }
    return;
  }

  if (action === "rename-folder") {
    const folder = (state.organization?.folders || []).find((item) => item.id === value);
    if (!folder) {
      return;
    }
    const nextName = window.prompt("重命名文件夹", folder.name);
    if (nextName && nextName.trim()) {
      await updateFolderRemote(folder.id, nextName.trim());
      state.conversations = state.conversations.map((conversation) =>
        conversation.folderId === folder.id
          ? { ...conversation, folderName: nextName.trim() }
          : conversation
      );
      showToast("已更新文件夹名称");
      saveAndRender();
    }
    return;
  }

  if (action === "delete-folder") {
    const folder = (state.organization?.folders || []).find((item) => item.id === value);
    if (!folder) {
      return;
    }
    const confirmed = window.confirm(`确认删除文件夹“${folder.name}”吗？其下会话将移到未分类。`);
    if (!confirmed) {
      return;
    }
    await deleteFolderRemote(folder.id);
    state.conversations = state.conversations.map((conversation) =>
      conversation.folderId === folder.id
        ? { ...conversation, folderId: null, folderName: "" }
        : conversation
    );
    if (state.sidebarFolderId === folder.id) {
      state.sidebarFolderId = "uncategorized";
    }
    syncOrganizationSelections();
    showToast("文件夹已删除，会话已移到未分类");
    saveAndRender();
    return;
  }

  if (action === "create-tag") {
    const nextName = window.prompt("新建标签", "");
    if (nextName && nextName.trim()) {
      await createTagRemote(nextName.trim());
      showToast("已创建标签");
      saveAndRender();
    }
    return;
  }

  if (action === "rename-tag") {
    const tag = (state.organization?.tags || []).find((item) => item.id === value);
    if (!tag) {
      return;
    }
    const nextName = window.prompt("重命名标签", tag.name);
    if (nextName && nextName.trim()) {
      await updateTagRemote(tag.id, nextName.trim());
      state.conversations = state.conversations.map((conversation) => ({
        ...conversation,
        tags: (conversation.tags || []).map((item) =>
          item.id === tag.id ? { ...item, name: nextName.trim() } : item
        ),
      }));
      showToast("已更新标签名称");
      saveAndRender();
    }
    return;
  }

  if (action === "delete-tag") {
    const tag = (state.organization?.tags || []).find((item) => item.id === value);
    if (!tag) {
      return;
    }
    const confirmed = window.confirm(`确认删除标签“${tag.name}”吗？`);
    if (!confirmed) {
      return;
    }
    await deleteTagRemote(tag.id);
    state.conversations = state.conversations.map((conversation) => ({
      ...conversation,
      tags: (conversation.tags || []).filter((item) => item.id !== tag.id),
    }));
    if (state.sidebarTagId === tag.id) {
      state.sidebarTagId = null;
    }
    syncOrganizationSelections();
    showToast("标签已删除");
    saveAndRender();
    return;
  }

  if (action === "assign-folder" && conversationId) {
    await updateConversationFolder(conversationId, value || null);
    showToast(value ? "已移动到文件夹" : "已移到未分类");
    return;
  }

  if (action === "toggle-tag" && conversationId) {
    await toggleConversationTagAssignment(conversationId, value);
    showToast("已更新会话标签");
  }
}

async function applyModel(modelId) {
  const activeConversation = getActiveConversation();
  state.activeModelId = modelId;

  if (activeConversation) {
    await patchConversationRemote(activeConversation.id, { modelId });
    showToast(`后续回复将使用 ${getModelLabel(modelId)}`);
  } else {
    showToast(`默认模型已切换为 ${getModelLabel(modelId)}`);
  }

  state.modelMenuOpen = false;
  saveAndRender();
}

async function bootstrapWorkspace() {
  state.bootstrapPending = true;
  runtime.bootstrapAttempts = 0;
  runtime.bootstrapLastError = "";
  saveAndRender();

  try {
    const sessionSnapshot = await fetchSessionState();
    applySessionState(sessionSnapshot);
    if (isAuthGateVisible()) {
      runtime.bootstrapLastError = "";
      return;
    }

    let lastError = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      runtime.bootstrapAttempts = attempt + 1;
      try {
        await fetchModelsAndConversations();
        await restoreActiveConversationDetail();
        lastError = null;
        runtime.bootstrapLastError = "";
        break;
      } catch (error) {
        lastError = error;
        runtime.bootstrapLastError = error?.message || "初始化工作台失败";
        if (attempt < 2) {
          await wait(450 * (attempt + 1));
        }
      }
    }

    if (lastError) {
      throw lastError;
    }
  } catch (error) {
    console.error(error);
    runtime.bootstrapLastError = error?.message || "初始化工作台失败";
    if (!isAuthGateVisible()) {
      showToast("初始化工作台失败，请重试");
    }
  } finally {
    state.bootstrapPending = false;
    if (state.activeConversationId && !getActiveConversation()) {
      state.activeConversationId = null;
    }
    saveAndRender();
    if (state.activeConversationId && state.workspaceView === "chat") {
      scheduleThreadEnhancementRefresh();
    }
  }
}

function getAttachmentFileExtension(name) {
  const match = String(name || "").trim().toLowerCase().match(/(\.[a-z0-9]+)$/i);
  return match ? match[1] : "";
}

function resolveAttachmentMimeType(value, name = "") {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized) {
    return normalized;
  }

  const extension = getAttachmentFileExtension(name);
  if (extension === ".png") return "image/png";
  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg";
  if (extension === ".webp") return "image/webp";
  if (extension === ".pdf") return "application/pdf";
  if (extension === ".docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (extension === ".md") return "text/markdown";
  if (extension === ".txt") return "text/plain";
  if (extension === ".mp4") return "video/mp4";
  if (extension === ".webm") return "video/webm";
  if (extension === ".mov") return "video/quicktime";
  return normalized;
}

function classifyComposerFile(file) {
  const name = String(file?.name || "").trim();
  const mimeType = resolveAttachmentMimeType(file?.type, name);

  if (ACCEPTED_IMAGE_MIME_TYPES.has(mimeType)) {
    return { kind: "image", mimeType };
  }

  if (ACCEPTED_DOCUMENT_MIME_TYPES.has(mimeType)) {
    return { kind: "document", mimeType };
  }

  if (ACCEPTED_VIDEO_MIME_TYPES.has(mimeType)) {
    return { kind: "video", mimeType };
  }

  return { kind: "unsupported", mimeType };
}

function getComposerDocumentAttachments() {
  return state.composerAttachments.filter((attachment) => attachment.kind === "document");
}

function composerHasPendingUploads() {
  return state.composerAttachments.some((attachment) => attachment.status === "uploading");
}

function composerHasFailedUploads() {
  return state.composerAttachments.some((attachment) => attachment.status === "error");
}

function getAttachmentTypeLabel(attachment) {
  if (attachment.kind === "document") {
    const extension = getAttachmentFileExtension(attachment.name).slice(1).toUpperCase();
    return extension || "DOC";
  }
  return "IMG";
}

function revokeAttachmentResources(attachments, keepDraftIds = new Set()) {
  (attachments || []).forEach((attachment) => {
    if (!attachment || keepDraftIds.has(attachment.draftId)) {
      return;
    }

    if (attachment.objectUrl) {
      URL.revokeObjectURL(attachment.objectUrl);
    }
  });
}

function normalizeAttachment(attachment) {
  if (!attachment || typeof attachment !== "object") {
    return null;
  }

  const kind = attachment.kind === "document" ? "document" : attachment.kind === "image" ? "image" : "";
  if (!kind) {
    return null;
  }

  const name =
    typeof attachment.name === "string" && attachment.name.trim()
      ? attachment.name.trim()
      : kind === "document"
        ? "document"
        : "image";
  const mimeType = resolveAttachmentMimeType(attachment.mimeType, name) || (kind === "document"
    ? "text/plain"
    : "image/png");
  const url = typeof attachment.url === "string" ? attachment.url : "";
  const dataUrl = kind === "image" && typeof attachment.dataUrl === "string" ? attachment.dataUrl : "";
  const previewUrl =
    kind === "image"
      ? (typeof attachment.previewUrl === "string" && attachment.previewUrl.trim()
          ? attachment.previewUrl.trim()
          : url || dataUrl || "")
      : "";
  const storagePath =
    typeof attachment.storagePath === "string" && attachment.storagePath.trim()
      ? attachment.storagePath.trim()
      : "";
  const textStoragePath =
    kind === "document" &&
    typeof attachment.textStoragePath === "string" &&
    attachment.textStoragePath.trim()
      ? attachment.textStoragePath.trim()
      : "";
  const textPreview =
    kind === "document" &&
    typeof attachment.textPreview === "string" &&
    attachment.textPreview.trim()
      ? attachment.textPreview.trim()
      : "";
  const hasReference =
    kind === "image"
      ? Boolean(previewUrl || storagePath)
      : Boolean(
          (typeof attachment.id === "string" && attachment.id.trim()) ||
            url ||
            storagePath ||
            textStoragePath ||
            typeof attachment.draftId === "string" ||
            attachment.status === "uploading" ||
            attachment.status === "error"
        );

  if (!hasReference) {
    return null;
  }

  return {
    id: typeof attachment.id === "string" ? attachment.id.trim() : "",
    kind,
    name,
    mimeType,
    sizeBytes: Number.isFinite(Number(attachment.sizeBytes))
      ? Math.max(0, Number(attachment.sizeBytes))
      : 0,
    width:
      kind === "image" && Number.isFinite(Number(attachment.width))
        ? Math.max(0, Number(attachment.width))
        : 0,
    height:
      kind === "image" && Number.isFinite(Number(attachment.height))
        ? Math.max(0, Number(attachment.height))
        : 0,
    url,
    dataUrl,
    previewUrl,
    storagePath,
    textStoragePath,
    textPreview,
    source:
      attachment.source === "persisted" || attachment.source === "local"
        ? attachment.source
        : url || storagePath || textStoragePath
          ? "persisted"
          : "local",
    draftId:
      typeof attachment.draftId === "string" && attachment.draftId.trim()
        ? attachment.draftId.trim()
        : createId(`draft-${kind}`),
    objectUrl:
      typeof attachment.objectUrl === "string" && attachment.objectUrl.trim()
        ? attachment.objectUrl.trim()
        : "",
    status:
      attachment.status === "uploading" || attachment.status === "error"
        ? attachment.status
        : "ready",
    error:
      typeof attachment.error === "string" && attachment.error.trim() ? attachment.error.trim() : "",
    createdAt: attachment.createdAt || new Date().toISOString(),
  };
}

function normalizeMessageAttachments(attachments) {
  if (typeof attachments === "string" && attachments.trim()) {
    try {
      return normalizeMessageAttachments(JSON.parse(attachments));
    } catch (error) {
      return [];
    }
  }

  if (!Array.isArray(attachments)) {
    return [];
  }

  return attachments.map((attachment) => normalizeAttachment(attachment)).filter(Boolean);
}

function normalizeComposerAttachment(attachment) {
  if (!attachment || typeof attachment !== "object") {
    return null;
  }

  if (attachment.kind === "document") {
    const normalized = normalizeAttachment(attachment);
    if (!normalized) {
      return null;
    }

    return {
      ...normalized,
      previewUrl: "",
    };
  }

  if (attachment.kind === "image") {
    const normalized = normalizeAttachment(attachment);
    if (!normalized) {
      return null;
    }

    return {
      ...normalized,
      previewUrl: normalized.previewUrl || normalized.url || normalized.dataUrl || "",
    };
  }

  return null;
}

function setComposerAttachments(nextAttachments) {
  const normalized = (nextAttachments || [])
    .map((attachment) => normalizeComposerAttachment(attachment))
    .filter(Boolean);
  const keepDraftIds = new Set(normalized.map((attachment) => attachment.draftId));
  revokeAttachmentResources(state.composerAttachments, keepDraftIds);
  state.composerAttachments = normalized;
}

function replaceComposerAttachment(draftId, nextAttachment) {
  const index = state.composerAttachments.findIndex((attachment) => attachment.draftId === draftId);
  if (index === -1) {
    if (nextAttachment?.objectUrl) {
      URL.revokeObjectURL(nextAttachment.objectUrl);
    }
    return false;
  }

  const current = state.composerAttachments[index];
  if (current?.objectUrl && current.objectUrl !== nextAttachment?.objectUrl) {
    URL.revokeObjectURL(current.objectUrl);
  }

  const replacement = normalizeComposerAttachment({
    ...current,
    ...nextAttachment,
    draftId,
  });
  if (!replacement) {
    return false;
  }

  const nextAttachments = [...state.composerAttachments];
  nextAttachments[index] = replacement;
  state.composerAttachments = nextAttachments;
  return true;
}

function hydrateComposerAttachmentsFromMessage(message) {
  return (message?.attachments || [])
    .map((attachment) =>
      normalizeComposerAttachment({
        ...attachment,
        source: "persisted",
        status: "ready",
      })
    )
    .filter(Boolean);
}

function buildComposerRequestAttachments() {
  return state.composerAttachments
    .filter((attachment) => attachment.status !== "uploading" && attachment.status !== "error")
    .map((attachment) => {
      if (attachment.id) {
        return {
          id: attachment.id,
          kind: attachment.kind,
          name: attachment.name,
          mimeType: attachment.mimeType,
          sizeBytes: attachment.sizeBytes,
          textPreview: attachment.textPreview,
          width: attachment.width,
          height: attachment.height,
        };
      }

      if (attachment.kind === "image" && attachment.dataUrl) {
        return {
          kind: "image",
          name: attachment.name,
          mimeType: attachment.mimeType,
          sizeBytes: attachment.sizeBytes,
          width: attachment.width,
          height: attachment.height,
          dataUrl: attachment.dataUrl,
        };
      }

      return null;
    })
    .filter(Boolean);
}

function renderComposerToolMenu() {
  if (!elements.composerToolMenu) {
    return;
  }

  const composerMode = normalizeComposerModeValue(state.composerMode);
  const selectedTemplateId =
    typeof state.selectedComposerTemplate?.id === "string"
      ? state.selectedComposerTemplate.id.trim().toLowerCase()
      : "";
  elements.composerToolMenu.innerHTML = [
    '<button class="menu__item" type="button" role="menuitem" data-composer-tool-action="upload">',
    '<span class="menu__item-text"><strong>上传图片/文档</strong><span>支持 PNG、JPG、WEBP、PDF、DOCX、TXT、MD</span></span>',
    "</button>",
    `<button class="menu__item${selectedTemplateId === "deep-research" ? " menu__item--active" : ""}" type="button" role="menuitem" data-composer-tool-action="research">`,
    '<span class="menu__item-text"><strong>联网研究</strong><span>锁定联网研究路径，优先整理最新公开来源</span></span>',
    "</button>",
    `<button class="menu__item${selectedTemplateId === "fact-check" ? " menu__item--active" : ""}" type="button" role="menuitem" data-composer-tool-action="fact-check">`,
    '<span class="menu__item-text"><strong>联网核对</strong><span>锁定事实核查路径，优先给出结论和依据来源</span></span>',
    "</button>",
    `<button class="menu__item${composerMode === "image" ? " menu__item--active" : ""}" type="button" role="menuitemradio" aria-checked="${composerMode === "image" ? "true" : "false"}" data-composer-tool-action="image">`,
    '<span class="menu__item-text"><strong>生成图片</strong><span>进入参考图与生成提示的图片模式</span></span>',
    "</button>",
    `<button class="menu__item${composerMode === "problem" ? " menu__item--active" : ""}" type="button" role="menuitemradio" aria-checked="${composerMode === "problem" ? "true" : "false"}" data-composer-tool-action="problem">`,
    '<span class="menu__item-text"><strong>题目搜索</strong><span>搜题、思路启发、详细过程与结论</span></span>',
    "</button>",
  ].join("");
}

function renderComposerModePillContent(mode, label) {
  const iconKey =
    mode === "image"
      ? "image"
      : mode === "problem"
        ? "problem"
        : mode === "fact-check"
          ? "fact-check"
          : mode === "search"
            ? "deep-research"
            : "";
  return renderComposerPillContent(iconKey, label);
}

function renderComposerPillIcon(iconKey) {
  switch (iconKey) {
    case "image":
      return [
        '<svg viewBox="0 0 24 24" focusable="false">',
        '<rect x="4.5" y="5.5" width="12" height="13" rx="3"></rect>',
        '<path d="m7.5 14.5 2.4-2.6 2.2 2.3 1.8-1.9 2.6 3.2"></path>',
        '<path d="m18 6.4.75 1.85 1.85.75-1.85.75-.75 1.85-.75-1.85-1.85-.75 1.85-.75z"></path>',
        "</svg>",
      ].join("");
    case "problem":
    case "deep-research":
      return [
        '<svg viewBox="0 0 24 24" focusable="false">',
        '<circle cx="10.5" cy="10.5" r="4.75"></circle>',
        '<path d="m14.3 14.3 4.2 4.2"></path>',
        iconKey === "problem" ? '<path d="M8.9 10.5h3.2"></path><path d="M10.5 8.9v3.2"></path>' : "",
        "</svg>",
      ].join("");
    case "fact-check":
      return [
        '<svg viewBox="0 0 24 24" focusable="false">',
        '<rect x="4.5" y="4.5" width="15" height="15" rx="3"></rect>',
        '<path d="m8.25 12.1 2.5 2.55 5-5.35"></path>',
        "</svg>",
      ].join("");
    case "planning":
      return [
        '<svg viewBox="0 0 24 24" focusable="false">',
        '<path d="M5.5 17.5V7.5a2 2 0 0 1 2-2h9"></path>',
        '<path d="M8.5 9.5h10"></path>',
        '<path d="M8.5 13h8"></path>',
        '<path d="M8.5 16.5H14"></path>',
        "</svg>",
      ].join("");
    case "summary":
      return [
        '<svg viewBox="0 0 24 24" focusable="false">',
        '<rect x="5" y="4.5" width="14" height="15" rx="2.5"></rect>',
        '<path d="M8.5 9.5h7"></path>',
        '<path d="M8.5 13h7"></path>',
        '<path d="M8.5 16.5H13"></path>',
        "</svg>",
      ].join("");
    case "writing":
      return [
        '<svg viewBox="0 0 24 24" focusable="false">',
        '<path d="m6 16.5 7.9-7.9 3.5 3.5-7.9 7.9-4.5 1z"></path>',
        '<path d="m12.8 7.3 2.1-2.1a2 2 0 1 1 2.8 2.8l-2.1 2.1"></path>',
        "</svg>",
      ].join("");
    default:
      return "";
  }
}

function renderComposerPillContent(iconKey, label) {
  const safeLabel = escapeHtml(label);
  const iconMarkup = renderComposerPillIcon(iconKey);
  const dismissMarkup = [
    '<span class="composer-mode-pill__dismiss" aria-hidden="true">',
    '<svg viewBox="0 0 14 14" focusable="false">',
    '<path d="M3.5 3.5 10.5 10.5"></path>',
    '<path d="M10.5 3.5 3.5 10.5"></path>',
    "</svg>",
    "</span>",
  ].join("");
  if (!iconMarkup) {
    return [safeLabel, dismissMarkup].join("");
  }

  return [
    '<span class="composer-mode-pill__icon" aria-hidden="true">',
    iconMarkup,
    "</span>",
    `<span class="composer-mode-pill__label">${safeLabel}</span>`,
    dismissMarkup,
  ].join("");
}

function renderComposerTemplatePillContent(selection) {
  if (!selection) {
    return "";
  }

  return [
    '<span class="composer-mode-pill__dismiss" aria-hidden="true">',
    '<svg viewBox="0 0 16 16" focusable="false">',
    '<path d="M4 4l8 8"></path>',
    '<path d="M12 4 4 12"></path>',
    "</svg>",
    "</span>",
    `<span class="composer-mode-pill__label">${escapeHtml(selection.label)}</span>`,
  ].join("");
}

function getComposerModeMeta(mode, isEditing, isActiveConversation, effectiveModelLabel) {
  if (mode === "image") {
    return {
      context: `使用 ${IMAGE_GENERATION_MODEL_LABEL} 生成图片`,
      placeholder: isEditing
        ? "编辑这条提示后重新生成图片"
        : "描述想生成的图片，或上传参考图进行编辑",
      hint: "Enter 生成图片，Shift + Enter 换行",
      status: `图片模式：${IMAGE_GENERATION_MODEL_LABEL} · 支持参考图编辑`,
      submitLabel: isEditing ? "重新生成" : "生成",
      submitTitle: isEditing ? "重新生成图片" : "生成图片",
      pill: "生成图片",
    };
  }

  if (mode === "problem") {
    return {
      context: `题目搜索模式 · ${effectiveModelLabel}`,
      placeholder: isEditing
        ? "编辑题目后重新解析，支持文字、图片或文档"
        : "输入题目，支持文字、图片或文档",
      hint: "Enter 求解，Shift + Enter 换行",
      status: "题目搜索模式：优先思路启发、详细过程和结论",
      submitLabel: isEditing ? "重新解析" : "求解",
      submitTitle: isEditing ? "重新解析题目" : "开始解题",
      pill: "题目搜索",
    };
  }

  return {
    context: `给 ${effectiveModelLabel} 发送消息`,
    placeholder: isEditing
      ? "编辑这条提问后重新发送"
      : isActiveConversation
        ? "继续输入你的问题或补充要求"
        : "输入问题或任务，开始一段对话",
    hint: "Enter 发送，Shift + Enter 换行",
    status: `学习工作台 · 当前模型：${effectiveModelLabel}`,
    submitLabel: isEditing ? "重发" : "发送",
    submitTitle: isEditing ? "重发" : "发送",
    pill: "",
  };
}

function renderComposerAttachments() {
  if (!elements.composerAttachments) {
    return;
  }

  if (!state.composerAttachments.length) {
    elements.composerAttachments.hidden = true;
    elements.composerAttachments.innerHTML = "";
    return;
  }

  elements.composerAttachments.hidden = false;
  elements.composerAttachments.innerHTML = state.composerAttachments
    .map((attachment) => {
      const metaParts = [];
      if (attachment.sizeBytes) {
        metaParts.push(formatFileSize(attachment.sizeBytes));
      }

      if (attachment.kind === "image" && attachment.width && attachment.height) {
        metaParts.push(`${attachment.width} × ${attachment.height}`);
      }

      if (attachment.kind === "video" && attachment.durationSeconds) {
        metaParts.push(formatVideoDuration(attachment.durationSeconds));
      }

      const secondaryLabel =
        attachment.kind === "video"
          ? metaParts.join(" • ")
          : attachment.source === "persisted"
            ? "会随本次编辑一起保留"
            : metaParts.join(" • ");

      return [
        `<div class="composer-attachment composer-attachment--${attachment.kind}" data-draft-attachment-id="${escapeHtml(
          attachment.draftId
        )}">`,
        attachment.kind === "image"
          ? `<img class="composer-attachment__thumb" src="${escapeHtml(
              attachment.previewUrl
            )}" alt="${escapeHtml(attachment.name)}" />`
          : `<video class="composer-attachment__thumb composer-attachment__thumb--video" src="${escapeHtml(
              attachment.previewUrl
            )}" muted playsinline preload="metadata"></video>`,
        '<div class="composer-attachment__meta">',
        `<strong>${escapeHtml(attachment.name)}</strong>`,
        secondaryLabel ? `<span>${escapeHtml(secondaryLabel)}</span>` : "",
        attachment.kind === "video"
          ? '<span class="composer-attachment__support">预览已导入，发送前需先移除</span>'
          : "",
        "</div>",
        `<button class="composer-attachment__remove" type="button" data-action="remove-draft-attachment" data-draft-attachment-id="${escapeHtml(
          attachment.draftId
        )}" aria-label="移除附件" title="移除附件">×</button>`,
        "</div>",
      ].join("");
    })
    .join("");
}

function renderMessageAttachmentGallery(message) {
  const attachments = Array.isArray(message?.attachments) ? message.attachments : [];
  const imageAttachments = attachments.filter((attachment) => attachment.kind === "image");
  const documentAttachments = attachments.filter((attachment) => attachment.kind === "document");
  if (!imageAttachments.length && !documentAttachments.length) {
    return "";
  }

  const imageMarkup = imageAttachments.length
    ? [
        '<div class="message__attachments-gallery">',
        ...imageAttachments.map((attachment, index) => {
          const previewUrl = attachment.previewUrl || attachment.url || attachment.dataUrl || "";
          if (!previewUrl) {
            return "";
          }

          const downloadUrl = attachment.url || attachment.previewUrl || attachment.dataUrl || "";
          const downloadFileName = downloadUrl ? getAttachmentDownloadFileName(attachment, index) : "";
          const downloadLabel = downloadFileName ? `下载 ${downloadFileName}` : "下载图片";

          return [
            '<figure class="message-attachment-card">',
            '<div class="message-attachment-card__media">',
            downloadUrl
              ? `<a class="message-attachment-card__download" href="${escapeHtml(
                  downloadUrl
                )}" download="${escapeHtml(downloadFileName)}" aria-label="${escapeHtml(
                  downloadLabel
                )}" title="${escapeHtml(downloadLabel)}">${renderAttachmentDownloadIcon()}</a>`
              : "",
            `<img class="message-attachment-card__image" src="${escapeHtml(previewUrl)}" alt="${escapeHtml(
              attachment.name || "图片"
            )}" loading="lazy" />`,
            "</div>",
            attachment.name
              ? `<figcaption class="message-attachment-card__caption">${escapeHtml(attachment.name)}</figcaption>`
              : "",
            "</figure>",
          ].join("");
        }),
        "</div>",
      ].join("")
    : "";

  const documentMarkup = documentAttachments.length
    ? [
        '<div class="message-document-attachments">',
        ...documentAttachments.map((attachment, index) => {
          const fileName =
            typeof attachment.name === "string" && attachment.name.trim()
              ? attachment.name.trim()
              : `document-${index + 1}`;
          const meta = [
            attachment.textPreview || "",
            attachment.sizeBytes ? formatFileSize(attachment.sizeBytes) : "",
          ]
            .filter(Boolean)
            .join(" • ");
          const content = [
            '<span class="message-document-attachment__badge" aria-hidden="true">',
            escapeHtml(getAttachmentTypeLabel(attachment)),
            "</span>",
            '<span class="message-document-attachment__content">',
            `<strong>${escapeHtml(fileName)}</strong>`,
            meta ? `<span>${escapeHtml(meta)}</span>` : "",
            "</span>",
          ].join("");

          if (attachment.url) {
            return [
              `<a class="message-document-attachment" href="${escapeHtml(
                attachment.url
              )}" download="${escapeHtml(fileName)}">`,
              content,
              "</a>",
            ].join("");
          }

          return `<div class="message-document-attachment">${content}</div>`;
        }),
        "</div>",
      ].join("")
    : "";

  return [imageMarkup, documentMarkup].filter(Boolean).join("");
}

function getComposerBlockingReason() {
  const effectiveModelId = getEffectiveModelId();
  const activeConversation = getActiveConversation();
  const explicitComposerMode = normalizeComposerModeValue(state.composerMode);
  const autoRoute = inferComposerAutoTaskRoute({
    input: state.composerText,
    attachments: state.composerAttachments,
    composerMode: explicitComposerMode,
    selectedTemplate: state.selectedComposerTemplate,
    dismissedSignature: state.composerAutoRouteDismissedSignature,
  });
  const isImageMode =
    explicitComposerMode === "image" ||
    (explicitComposerMode === "chat" && autoRoute.mode === "image");

  if (composerHasPendingUploads()) {
    return "附件上传中，请稍候发送";
  }

  if (composerHasFailedUploads()) {
    return "有附件上传失败，请移除后重试";
  }

  if (
    !isImageMode &&
    !modelSupportsImageInput(effectiveModelId) &&
    conversationWillContainImagesAfterSend(activeConversation)
  ) {
    return "当前模型不支持图片输入，请切换到 GPT-5.4 或 Gemini 3.1 Pro";
  }

  return "";
}

function triggerComposerAttachmentAction(action, options = {}) {
  const { renderNow = true } = options;

  if (renderNow) {
    saveAndRender();
  } else {
    syncComposer();
  }

  if (action === "upload" || action === "mixed" || action === "image") {
    elements.composerAttachmentInput?.click();
  }
}

function syncComposer() {
  const isStreaming = Boolean(state.streamingTask);
  const activeConversation = getActiveConversation();
  const editingContext = getEditingMessageContext(activeConversation, state.editingMessageId);
  const effectiveModelId = getEffectiveModelId();
  const effectiveModelLabel = getModelLabel(effectiveModelId);
  const explicitComposerMode = normalizeComposerModeValue(state.composerMode);
  const autoRoute = inferComposerAutoTaskRoute({
    input: state.composerText,
    attachments: state.composerAttachments,
    composerMode: explicitComposerMode,
    selectedTemplate: state.selectedComposerTemplate,
    dismissedSignature: state.composerAutoRouteDismissedSignature,
  });
  const composerMode =
    explicitComposerMode === "chat" && autoRoute.mode !== "chat" ? autoRoute.mode : explicitComposerMode;
  const isImageMode = composerMode === "image";
  const isProblemMode = composerMode === "problem";
  const isEditing = Boolean(state.editingMessageId);
  const isActiveConversation = Boolean(activeConversation);
  const isLoading = isComposerConversationLoading();
  const hasTypedContent = Boolean(state.composerText.trim());
  const hasAttachments = state.composerAttachments.length > 0;
  const blockingReason = getComposerBlockingReason();
  const authGateVisible = isAuthGateVisible();
  const canSubmit = hasTypedContent || hasAttachments || isStreaming;
  const isSending = Boolean(runtime.composerSending);
  const isSendReady = (hasTypedContent || hasAttachments) && !isLoading && !isStreaming && !blockingReason;
  const modeMeta = getComposerModeMeta(
    composerMode,
    isEditing,
    isActiveConversation,
    effectiveModelLabel
  );
  const templateSelection =
    state.selectedComposerTemplate?.source === "hero-toolbelt"
      ? getHeroToolTemplateSelection(state.selectedComposerTemplate.id)
      : null;

  if (state.composerMode !== explicitComposerMode) {
    state.composerMode = explicitComposerMode;
  }
  if (state.selectedComposerTemplate && !templateSelection) {
    state.selectedComposerTemplate = null;
  }
  syncHeroStartSurface(templateSelection, composerMode);

  if (elements.composerInput.value !== state.composerText) {
    elements.composerInput.value = state.composerText;
  }

  syncSlashMenuState();
  const slashState = getSlashMenuState();
  const activeSlashItem = getActiveSlashMenuItem();

  if (elements.composerContextLabel) {
    elements.composerContextLabel.textContent = modeMeta.context;
  }

  elements.composerInput.placeholder = isLoading
    ? "正在同步会话内容"
    : authGateVisible
      ? "输入口令后才能继续使用工作台"
      : modeMeta.placeholder;

  elements.composerEditing.hidden = !isEditing;
  elements.composerEditingText.textContent = isEditing
    ? editingContext
      ? editingContext.isLatestUser
        ? `正在编辑第 ${editingContext.userIndex} 条${isProblemMode ? "题目" : "提问"}`
        : `正在编辑第 ${editingContext.userIndex} 条${isProblemMode ? "题目" : "提问"}，重发后将替换后续回复`
      : `正在编辑这条${isProblemMode ? "题目" : "提问"}`
    : "";

  if (elements.composerFrame) {
    elements.composerFrame.classList.toggle("is-focused", Boolean(state.composerFocused));
    elements.composerFrame.classList.toggle("is-streaming", isStreaming);
    elements.composerFrame.classList.toggle("is-sending", isSending);
    elements.composerFrame.classList.toggle("is-send-ready", isSendReady);
    elements.composerFrame.classList.toggle("is-image-mode", isImageMode);
    elements.composerFrame.classList.toggle("is-problem-mode", isProblemMode);
    elements.composerFrame.classList.toggle("has-content", hasTypedContent);
    elements.composerFrame.classList.toggle("has-attachments", hasAttachments);
    elements.composerFrame.classList.toggle("has-pending-attachments", composerHasPendingUploads());
    elements.composerFrame.classList.toggle("is-drag-active", runtime.composerDragActive);
  }

  if (elements.composerInput) {
    elements.composerInput.classList.toggle("is-sending", isSending);
    elements.composerInput.disabled = authGateVisible;
    elements.composerInput.setAttribute("aria-expanded", String(Boolean(slashState.open)));
    elements.composerInput.setAttribute("aria-controls", "composerSlashMenu");
    if (activeSlashItem) {
      elements.composerInput.setAttribute("aria-activedescendant", `composerSlashOption-${activeSlashItem.id}`);
    } else {
      elements.composerInput.removeAttribute("aria-activedescendant");
    }
  }

  renderSlashMenu();

  if (elements.composerInputGhost) {
    elements.composerInputGhost.textContent = runtime.composerSendingText;
    elements.composerInputGhost.classList.toggle("is-visible", isSending);
  }

  if (elements.composerSubmitLabel) {
    elements.composerSubmitLabel.textContent = isStreaming
      ? "停止生成"
      : autoRoute.active && composerMode === "chat"
        ? autoRoute.intent === "fact-check"
          ? "核对"
          : "研究"
        : modeMeta.submitLabel;
  }

  if (elements.composerSubmit) {
    elements.composerSubmit.disabled =
      authGateVisible ||
      isLoading ||
      (!canSubmit && !isStreaming) ||
      (Boolean(blockingReason) && !isStreaming);
    elements.composerSubmit.classList.toggle("is-active", isSendReady);
    elements.composerSubmit.classList.toggle("is-streaming", isStreaming);
    elements.composerSubmit.classList.toggle("is-sending", isSending && !isStreaming);
    elements.composerSubmit.classList.toggle(
      "is-focused",
      Boolean(state.composerFocused) && isSendReady
    );
    elements.composerSubmit.setAttribute(
      "aria-label",
      isStreaming
        ? "停止生成"
        : autoRoute.active && composerMode === "chat"
          ? autoRoute.intent === "fact-check"
            ? "发送并联网核对"
            : "发送并联网研究"
          : modeMeta.submitTitle
    );
    elements.composerSubmit.setAttribute(
      "title",
      isStreaming
        ? "停止生成"
        : autoRoute.active && composerMode === "chat"
          ? autoRoute.intent === "fact-check"
            ? "发送并联网核对"
            : "发送并联网研究"
          : modeMeta.submitTitle
    );
  }

  if (elements.composerStatus) {
    elements.composerStatus.textContent = authGateVisible
      ? "工作台已锁定 · 输入访问口令后继续"
      : isLoading
        ? "正在同步工作台"
        : blockingReason || autoRoute.statusText || modeMeta.status;
  }

  if (elements.composerHint) {
    elements.composerHint.classList.toggle("is-muted", hasTypedContent || hasAttachments || isSending);
    elements.composerHint.textContent = autoRoute.hintText || modeMeta.hint;
  }

  if (elements.composerActiveModelLabel) {
    elements.composerActiveModelLabel.textContent = effectiveModelLabel;
  }

  if (elements.composerImageGenButton) {
    elements.composerImageGenButton.hidden = true;
    elements.composerImageGenButton.setAttribute("aria-pressed", "false");
    elements.composerImageGenButton.classList.remove("is-selected");
  }

  if (elements.composerAttachmentButton) {
    elements.composerAttachmentButton.setAttribute("aria-label", "打开工具菜单");
    elements.composerAttachmentButton.setAttribute("title", "打开工具菜单");
    elements.composerAttachmentButton.setAttribute("aria-haspopup", "menu");
    elements.composerAttachmentButton.setAttribute(
      "aria-expanded",
      String(Boolean(state.composerToolMenuOpen))
    );
  }

  if (elements.composerTemplatePill) {
    elements.composerTemplatePill.hidden = !templateSelection || autoRoute.explicit;
    if (templateSelection) {
      elements.composerTemplatePill.innerHTML =
        renderComposerTemplatePillContent(templateSelection);
      elements.composerTemplatePill.setAttribute("aria-label", `取消${templateSelection.label}`);
      elements.composerTemplatePill.setAttribute("title", `取消${templateSelection.label}`);
    } else {
      elements.composerTemplatePill.innerHTML = "";
      elements.composerTemplatePill.removeAttribute("aria-label");
      elements.composerTemplatePill.removeAttribute("title");
    }
  }

  if (elements.composerModePill) {
    const showAutoRoutePill = explicitComposerMode === "chat" && autoRoute.active;
    const pillMode =
      showAutoRoutePill && autoRoute.mode === "chat"
        ? autoRoute.intent === "fact-check"
          ? "fact-check"
          : "search"
        : composerMode;
    elements.composerModePill.hidden = explicitComposerMode === "chat" && !showAutoRoutePill;
    if (explicitComposerMode !== "chat") {
      elements.composerModePill.innerHTML = renderComposerModePillContent(
        pillMode,
        modeMeta.pill
      );
      elements.composerModePill.setAttribute("aria-label", `退出${modeMeta.pill}模式`);
      elements.composerModePill.setAttribute("title", `退出${modeMeta.pill}模式`);
    } else if (showAutoRoutePill) {
      elements.composerModePill.innerHTML = renderComposerModePillContent(
        pillMode,
        autoRoute.pillLabel
      );
      elements.composerModePill.setAttribute(
        "aria-label",
        `${autoRoute.explicit ? "取消" : "忽略"}${autoRoute.pillLabel}`
      );
      elements.composerModePill.setAttribute(
        "title",
        `${autoRoute.explicit ? "取消" : "忽略"}${autoRoute.pillLabel}`
      );
    } else {
      elements.composerModePill.innerHTML = "";
      elements.composerModePill.removeAttribute("aria-label");
      elements.composerModePill.removeAttribute("title");
    }
    elements.composerModePill.classList.toggle("is-image", pillMode === "image");
    elements.composerModePill.classList.toggle("is-problem", pillMode === "problem");
    elements.composerModePill.classList.toggle("is-auto", showAutoRoutePill);
  }

  renderComposerToolMenu();
  if (elements.composerToolMenu) {
    const isOpen = Boolean(state.composerToolMenuOpen);
    elements.composerToolMenu.hidden = !isOpen;
    elements.composerToolMenu.classList.toggle("is-present", isOpen);
    elements.composerToolMenu.classList.toggle("is-open", isOpen);
    elements.composerToolMenu.classList.remove("menu--closing", "menu--opening");
    if (isOpen) {
      requestAnimationFrame(() => {
        syncComposerToolMenuPlacement();
      });
    } else {
      syncComposerToolMenuPlacement();
    }
  }

  renderComposerAttachments();
  autoResizeTextarea();
}

function createUploadingComposerAttachment(file, classification) {
  const objectUrl = classification.kind === "image" ? URL.createObjectURL(file) : "";
  return normalizeComposerAttachment({
    draftId: createId(`draft-${classification.kind}`),
    kind: classification.kind,
    name: file.name || classification.kind,
    mimeType: classification.mimeType,
    sizeBytes: file.size,
    previewUrl: objectUrl,
    objectUrl,
    source: "local",
    status: "uploading",
  });
}

async function uploadComposerFile(file) {
  const formData = new FormData();
  formData.append("files", file, file.name || "upload");

  const response = await fetch(`${API_BASE}/api/uploads`, {
    method: "POST",
    credentials: "same-origin",
    body: formData,
  });

  if (!response.ok) {
    throw await readApiErrorPayload(response, "上传附件失败，请重试");
  }

  const payload = await response.json();
  const attachment = Array.isArray(payload?.attachments) ? payload.attachments[0] : null;
  const normalized = normalizeComposerAttachment({
    ...attachment,
    source: "persisted",
    status: "ready",
  });

  if (!normalized) {
    throw new Error("上传完成，但返回的附件格式无效");
  }

  return normalized;
}

async function ingestComposerFiles(fileList) {
  const files = Array.from(fileList || []).filter((file) => file instanceof File);
  if (!files.length) {
    return;
  }

  const composerMode = normalizeComposerModeValue(state.composerMode);
  const nextAttachments = [...state.composerAttachments];
  let nextImageCount = getComposerImageAttachments().length;
  const uploadQueue = [];
  const notices = [];

  for (const file of files) {
    const classification = classifyComposerFile(file);

    if (classification.kind === "video") {
      notices.push("当前版本暂不支持发送视频，请改用图片或文档");
      continue;
    }

    if (classification.kind === "unsupported") {
      notices.push("仅支持 PNG、JPG、WEBP、PDF、DOCX、TXT、MD");
      continue;
    }

    if (composerMode === "image" && classification.kind === "document") {
      notices.push("生成图片模式仅支持参考图片，请切回普通聊天或题目搜索");
      continue;
    }

    if (classification.kind === "image" && file.size > MAX_COMPOSER_IMAGE_BYTES) {
      notices.push("单张图片不能超过 8MB");
      continue;
    }

    if (classification.kind === "image" && nextImageCount >= MAX_COMPOSER_IMAGE_ATTACHMENTS) {
      notices.push(`最多只能附带 ${MAX_COMPOSER_IMAGE_ATTACHMENTS} 张图片`);
      continue;
    }

    const draftAttachment = createUploadingComposerAttachment(file, classification);
    if (!draftAttachment) {
      notices.push("导入附件失败，请重试");
      continue;
    }

    nextAttachments.push(draftAttachment);
    uploadQueue.push({ file, draftId: draftAttachment.draftId });
    if (classification.kind === "image") {
      nextImageCount += 1;
    }
  }

  if (!uploadQueue.length) {
    if (notices.length) {
      showToast(notices[0]);
    }
    return;
  }

  setComposerAttachments(nextAttachments);
  saveAndRender();
  elements.composerInput?.focus();

  const failures = [];
  for (const entry of uploadQueue) {
    try {
      const uploadedAttachment = await uploadComposerFile(entry.file);
      replaceComposerAttachment(entry.draftId, uploadedAttachment);
      saveAndRender();
    } catch (error) {
      replaceComposerAttachment(entry.draftId, {
        status: "error",
        error: error?.message || "上传失败，请重试",
      });
      saveAndRender();
      failures.push(error?.message || "上传失败，请重试");
    }
  }

  if (failures.length) {
    showToast(failures[0]);
    return;
  }

  if (notices.length) {
    showToast(notices[0]);
  }
}

elements.newConversationButton.addEventListener("click", () => {
  runAsyncTask(() => resetToEmptyState(), "开始新对话失败，请重试");
});

elements.historyButton?.addEventListener("click", () => {
  openHistoryView({ scope: "all" });
  saveAndRender();
});

elements.promptLibraryButton.addEventListener("click", () => {
  togglePromptPanel(true, elements.promptLibraryButton);
});

elements.favoritesButton.addEventListener("click", () => {
  toggleFavoritesFilter();
});

elements.sidebarMoreButton?.addEventListener("click", () => {
  toggleMenuLayer("sidebarMoreMenu", elements.sidebarMoreButton, {
    beforeToggle: (nextOpen) => {
      if (!nextOpen) {
        return;
      }
      state.promptPanelOpen = false;
      state.workbenchPanelOpen = false;
    },
  });
});

elements.sidebarFolderTree?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-folder-filter]");
  if (!button) {
    return;
  }

  state.historyFolderId = button.getAttribute("data-folder-filter") || "all";
  state.sidebarFolderId = state.historyFolderId;
  state.sidebarMoreMenuOpen = false;
  saveAndRender();
});

elements.sidebarTagFilters?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-sidebar-tag]");
  if (!button) {
    return;
  }

  const nextTagId = button.getAttribute("data-sidebar-tag") || null;
  state.historyTagId = nextTagId || null;
  state.sidebarTagId = state.historyTagId;
  state.sidebarMoreMenuOpen = false;
  saveAndRender();
});

elements.historySearchInput?.addEventListener("input", (event) => {
  state.historyQuery = event.target.value || "";
  state.historyFolderMenuOpen = false;
  saveAndRender();
});

elements.historyScopeButtons?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-history-scope]");
  if (!button) {
    return;
  }

  state.historyScope = button.getAttribute("data-history-scope") || "all";
  state.sidebarFilter = state.historyScope === "favorites" ? "favorites" : "all";
  state.workspaceView = "history";
  state.historyFolderMenuOpen = false;
  saveAndRender();
});

elements.historyFolderMenuButton?.addEventListener("click", () => {
  toggleMenuLayer("historyFolderMenu", elements.historyFolderMenuButton);
});

elements.historyFolderMenu?.addEventListener("click", (event) => {
  const createButton = event.target.closest("[data-history-folder-create]");
  if (createButton) {
    runAsyncTask(async () => {
      const nextName = window.prompt("新建文件夹");
      if (!nextName || !nextName.trim()) {
        return;
      }
      const previousFolderCount = (state.organization?.folders || []).length;
      await createFolderRemote(nextName.trim());
      const folders = state.organization?.folders || [];
      const nextFolder =
        folders.find(
          (folder) =>
            !previousFolderCount ||
            folder.name === nextName.trim()
        ) || folders[folders.length - 1];
      state.historyFolderId = nextFolder?.id || "all";
      state.sidebarFolderId = state.historyFolderId;
      state.historyFolderMenuOpen = false;
      saveAndRender();
    }, "创建文件夹失败，请重试");
    return;
  }

  const optionButton = event.target.closest("[data-history-folder-option]");
  if (!optionButton) {
    return;
  }

  state.historyFolderId = optionButton.getAttribute("data-history-folder-option") || "all";
  state.sidebarFolderId = state.historyFolderId;
  state.historyFolderMenuOpen = false;
  saveAndRender();
});

elements.historyTagSelect?.addEventListener("change", (event) => {
  state.historyTagId = event.target.value || null;
  state.sidebarTagId = state.historyTagId;
  state.historyFolderMenuOpen = false;
  saveAndRender();
});

elements.historySortSelect?.addEventListener("change", (event) => {
  state.historySort = event.target.value || "updated-desc";
  state.historyFolderMenuOpen = false;
  saveAndRender();
});

elements.historyPageList?.addEventListener("click", (event) => {
  const menuButton = event.target.closest("[data-conversation-menu]");
  if (menuButton) {
    openContextMenu(
      menuButton.getAttribute("data-conversation-menu"),
      menuButton
    );
    return;
  }

  const resetButton = event.target.closest("[data-history-empty-action='reset']");
  if (resetButton) {
    state.historyQuery = "";
    state.historySort = "updated-desc";
    state.historyFolderId = "all";
    state.historyTagId = null;
    state.historyScope = "all";
    state.historyFolderMenuOpen = false;
    state.sidebarFilter = "all";
    state.sidebarFolderId = "all";
    state.sidebarTagId = null;
    saveAndRender();
    return;
  }

  const conversationButton = event.target.closest("[data-conversation-id]");
  if (conversationButton) {
    runAsyncTask(
      () => openConversation(conversationButton.getAttribute("data-conversation-id")),
      "加载会话失败，请重试"
    );
  }
});

elements.settingsButton.addEventListener("click", () => {
  toggleWorkbenchPanel(undefined, elements.settingsButton);
});

elements.sidebarToggle.addEventListener("click", () => {
  state.mobileSidebarOpen = !state.mobileSidebarOpen;
  saveAndRender();
});

elements.mobileBackdrop.addEventListener("click", () => {
  state.mobileSidebarOpen = false;
  saveAndRender();
});

elements.panelBackdrop.addEventListener("click", () => {
  if (state.workbenchPanelOpen) {
    toggleWorkbenchPanel(false);
    return;
  }
  if (state.organizationPanel.open) {
    closeOrganizationPanel();
    return;
  }
  if (state.promptPanelOpen) {
    togglePromptPanel(false);
    return;
  }
  if (state.artifactWorkspace.open) {
    closeArtifactWorkspace();
  }
});

elements.closeWorkbenchPanelButton?.addEventListener("click", () => {
  toggleWorkbenchPanel(false);
});

elements.closePromptPanelButton.addEventListener("click", () => {
  togglePromptPanel(false);
});

elements.closeOrganizationPanelButton?.addEventListener("click", () => {
  closeOrganizationPanel();
});

elements.artifactWorkspaceClose?.addEventListener("click", () => {
  closeArtifactWorkspace();
});

elements.artifactWorkspaceReset?.addEventListener("click", () => {
  resetActiveArtifactWorkspace();
});

elements.artifactWorkspaceCopy?.addEventListener("click", () => {
  const descriptor = state.artifactWorkspace.active;
  if (!descriptor) {
    return;
  }
  const workspaceMeta = getArtifactWorkspaceMeta(descriptor);
  const copyPayload =
    descriptor.copyPayload ||
    descriptor.source ||
    (descriptor.spec ? JSON.stringify(descriptor.spec, null, 2) : "");
  copyText(copyPayload, workspaceMeta.copyMessage);
});

elements.artifactWorkspaceBody?.addEventListener("click", (event) => {
  const visualizationButton = event.target.closest("[data-visualization-action]");
  if (!visualizationButton) {
    return;
  }

  const action = visualizationButton.getAttribute("data-visualization-action");
  if (action !== "retry-board") {
    return;
  }

  const descriptor = state.artifactWorkspace.active;
  if (!isVisualizationArtifactDescriptor(descriptor)) {
    return;
  }

  const stateSnapshot = getVisualizationState(descriptor.id);
  stateSnapshot.workspacePhase = "booting";
  stateSnapshot.workspaceError = "";
  stateSnapshot.workspaceMounting = false;
  destroyVisualizationCard(descriptor.id);
  runtime.activeArtifactCardId = null;
  syncArtifactWorkspace();
});

elements.artifactWorkspaceTabs?.addEventListener("click", (event) => {
  const button = event.target.closest('[data-action="switch-artifact"]');
  if (!button) {
    return;
  }

  const descriptor = resolveMessageArtifactDescriptor(
    button.getAttribute("data-message-id"),
    button.getAttribute("data-artifact-id")
  );
  if (!descriptor) {
    return;
  }

  switchArtifactWorkspaceDescriptor(descriptor, { restoreTabFocus: true });
});

elements.artifactWorkspaceTabs?.addEventListener("keydown", (event) => {
  const button = event.target.closest('[data-action="switch-artifact"]');
  if (!button) {
    return;
  }

  const tabButtons = Array.from(
    elements.artifactWorkspaceTabs.querySelectorAll('[data-action="switch-artifact"]')
  );
  if (!tabButtons.length) {
    return;
  }

  const currentIndex = tabButtons.indexOf(button);
  if (currentIndex === -1) {
    return;
  }

  let nextIndex = currentIndex;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    nextIndex = (currentIndex + 1) % tabButtons.length;
  } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    nextIndex = (currentIndex - 1 + tabButtons.length) % tabButtons.length;
  } else if (event.key === "Home") {
    nextIndex = 0;
  } else if (event.key === "End") {
    nextIndex = tabButtons.length - 1;
  } else {
    return;
  }

  event.preventDefault();
  const nextButton = tabButtons[nextIndex];
  const descriptor = resolveMessageArtifactDescriptor(
    nextButton.getAttribute("data-message-id"),
    nextButton.getAttribute("data-artifact-id")
  );
  if (!descriptor) {
    return;
  }
  switchArtifactWorkspaceDescriptor(descriptor, { restoreTabFocus: true });
});

elements.conversationGroups.addEventListener("click", (event) => {
  const menuButton = event.target.closest("[data-conversation-menu]");
  if (menuButton) {
    openContextMenu(
      menuButton.getAttribute("data-conversation-menu"),
      menuButton
    );
    return;
  }

  const actionButton = event.target.closest("[data-sidebar-empty-action]");
  if (actionButton) {
    const action = actionButton.getAttribute("data-sidebar-empty-action");
    if (action === "reload-workspace") {
      runAsyncTask(() => bootstrapWorkspace(), "重新加载会话失败，请重试");
      return;
    }
    if (action === "show-all") {
      state.sidebarFilter = "all";
      saveAndRender();
      return;
    }
    if (action === "reset-filters") {
      resetSidebarFilters();
      saveAndRender();
      return;
    }
    if (action === "new-chat") {
      runAsyncTask(() => resetToEmptyState(), "开始新对话失败，请重试");
      return;
    }
    if (action === "open-history") {
      openHistoryView();
      saveAndRender();
      return;
    }
  }

  const conversationButton = event.target.closest("[data-conversation-id]");
  if (conversationButton) {
    runAsyncTask(
      () => openConversation(conversationButton.getAttribute("data-conversation-id")),
      "加载会话失败，请重试"
    );
  }
});

elements.conversationGroups.addEventListener("dragstart", (event) => {
  if (window.innerWidth < 1024) {
    return;
  }

  const item = event.target.closest("[data-drag-conversation-id]");
  if (!item) {
    return;
  }

  const conversationId = item.getAttribute("data-drag-conversation-id");
  if (!conversationId) {
    return;
  }

  state.draggingConversationId = conversationId;
  state.dragOverFolderId = null;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", conversationId);
  }
  saveAndRender();
});

elements.conversationGroups.addEventListener("dragend", () => {
  if (!state.draggingConversationId && !state.dragOverFolderId) {
    return;
  }

  state.draggingConversationId = null;
  state.dragOverFolderId = null;
  saveAndRender();
});

elements.sidebarFolderTree?.addEventListener("dragover", (event) => {
  if (!state.draggingConversationId || window.innerWidth < 1024) {
    return;
  }

  const folderButton = event.target.closest("[data-folder-filter]");
  if (!folderButton || !folderButton.hasAttribute("data-drop-folder-id")) {
    return;
  }

  event.preventDefault();
  const filterId = folderButton.getAttribute("data-folder-filter");
  if (state.dragOverFolderId !== filterId) {
    state.dragOverFolderId = filterId;
    saveAndRender();
  }
});

elements.sidebarFolderTree?.addEventListener("dragleave", (event) => {
  const nextTarget = event.relatedTarget;
  if (
    nextTarget instanceof Element &&
    elements.sidebarFolderTree?.contains(nextTarget)
  ) {
    return;
  }

  if (!state.dragOverFolderId) {
    return;
  }

  state.dragOverFolderId = null;
  saveAndRender();
});

elements.sidebarFolderTree?.addEventListener("drop", (event) => {
  if (!state.draggingConversationId || window.innerWidth < 1024) {
    return;
  }

  const folderButton = event.target.closest("[data-folder-filter]");
  if (!folderButton || !folderButton.hasAttribute("data-drop-folder-id")) {
    return;
  }

  event.preventDefault();
  const conversationId = state.draggingConversationId;
  const folderId = folderButton.getAttribute("data-drop-folder-id") || null;
  state.draggingConversationId = null;
  state.dragOverFolderId = null;
  saveAndRender();

  runAsyncTask(
    async () => {
      const conversation = getConversationById(conversationId);
      if (!conversation) {
        return;
      }
      if ((conversation.folderId || null) === folderId) {
        return;
      }
      await updateConversationFolder(conversationId, folderId);
      showToast(folderId ? "会话已移动到文件夹" : "会话已移到未分类");
    },
    "移动会话失败，请重试"
  );
});

elements.conversationMenu.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-context-action]");
  if (!actionButton) return;
  runAsyncTask(
    () =>
      handleContextAction(
        actionButton.getAttribute("data-context-action"),
        actionButton.getAttribute("data-conversation-id")
      ),
    "会话操作失败，请重试"
  );
});

elements.organizationPanelBody?.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }

  const createFolderButton = target.closest("[data-org-create-folder]");
  if (createFolderButton) {
    runAsyncTask(
      () => handleOrganizationPanelAction("create-folder"),
      "创建文件夹失败，请重试"
    );
    return;
  }

  const renameFolderButton = target.closest("[data-org-rename-folder]");
  if (renameFolderButton) {
    runAsyncTask(
      () =>
        handleOrganizationPanelAction(
          "rename-folder",
          renameFolderButton.getAttribute("data-org-rename-folder")
        ),
      "更新文件夹失败，请重试"
    );
    return;
  }

  const deleteFolderButton = target.closest("[data-org-delete-folder]");
  if (deleteFolderButton) {
    runAsyncTask(
      () =>
        handleOrganizationPanelAction(
          "delete-folder",
          deleteFolderButton.getAttribute("data-org-delete-folder")
        ),
      "删除文件夹失败，请重试"
    );
    return;
  }

  const createTagButton = target.closest("[data-org-create-tag]");
  if (createTagButton) {
    runAsyncTask(
      () => handleOrganizationPanelAction("create-tag"),
      "创建标签失败，请重试"
    );
    return;
  }

  const renameTagButton = target.closest("[data-org-rename-tag]");
  if (renameTagButton) {
    runAsyncTask(
      () =>
        handleOrganizationPanelAction(
          "rename-tag",
          renameTagButton.getAttribute("data-org-rename-tag")
        ),
      "更新标签失败，请重试"
    );
    return;
  }

  const deleteTagButton = target.closest("[data-org-delete-tag]");
  if (deleteTagButton) {
    runAsyncTask(
      () =>
        handleOrganizationPanelAction(
          "delete-tag",
          deleteTagButton.getAttribute("data-org-delete-tag")
        ),
      "删除标签失败，请重试"
    );
    return;
  }

  const assignFolderButton = target.closest("[data-org-assign-folder]");
  if (assignFolderButton) {
    runAsyncTask(
      () =>
        handleOrganizationPanelAction(
          "assign-folder",
          assignFolderButton.getAttribute("data-org-assign-folder"),
          assignFolderButton.getAttribute("data-conversation-id")
        ),
      "更新文件夹归类失败，请重试"
    );
    return;
  }

  const toggleTagButton = target.closest("[data-org-toggle-tag]");
  if (toggleTagButton) {
    runAsyncTask(
      () =>
        handleOrganizationPanelAction(
          "toggle-tag",
          toggleTagButton.getAttribute("data-org-toggle-tag"),
          toggleTagButton.getAttribute("data-conversation-id")
        ),
      "更新标签失败，请重试"
    );
  }
});

elements.modelMenuButton.addEventListener("click", () => {
  toggleMenuLayer(getCurrentModelMenuLayerName(), elements.modelMenuButton);
});

elements.composerModelButton.addEventListener("click", () => {
  toggleMenuLayer(getCurrentModelMenuLayerName(), elements.composerModelButton);
});

elements.composerAttachmentButton?.addEventListener("click", () => {
  // Legacy direct-upload path intentionally disabled.
});

elements.composerImageGenButton?.addEventListener("click", () => {
  // Legacy standalone image-mode entry intentionally disabled.
});

elements.composerAttachmentButton?.addEventListener(
  "click",
  (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    toggleMenuLayer("composerToolMenu", elements.composerAttachmentButton);
  },
  true
);

elements.composerToolMenu?.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-composer-tool-action]");
  if (!actionButton) {
    return;
  }

  const action = actionButton.getAttribute("data-composer-tool-action");
  state.composerToolMenuOpen = false;

  if (action === "upload") {
    saveAndRender();
    triggerComposerAttachmentAction("upload", { renderNow: false });
    return;
  }

  if (state.streamingTask) {
    saveAndRender();
    return;
  }

  if (action === "research" || action === "fact-check") {
    applyComposerTemplateSelection(
      getHeroToolTemplateSelection(action === "research" ? "deep-research" : "fact-check"),
      { preserveExistingInput: true }
    );
    elements.composerInput?.focus();
    return;
  }

  if (action === "image" || action === "problem") {
    state.composerAutoRouteDismissedSignature = "";
    clearComposerTemplateSelection();
    state.composerMode = action;
    saveAndRender();
    elements.composerInput?.focus();
  }
});

elements.composerModePill?.addEventListener("click", () => {
  if (state.streamingTask) {
    return;
  }

  state.composerToolMenuOpen = false;
  const explicitComposerMode = normalizeComposerModeValue(state.composerMode);
  const draftSignature = buildComposerAutoRouteSignature({
    input: state.composerText,
    attachments: state.composerAttachments,
    selectedTemplateId: state.selectedComposerTemplate?.id || "",
  });
  if (explicitComposerMode !== "chat") {
    state.composerMode = "chat";
    state.composerAutoRouteDismissedSignature = "";
  } else {
    const autoRoute = inferComposerAutoTaskRoute({
      input: state.composerText,
      attachments: state.composerAttachments,
      composerMode: explicitComposerMode,
      selectedTemplate: state.selectedComposerTemplate,
      dismissedSignature: state.composerAutoRouteDismissedSignature,
    });
    if (autoRoute.explicit && getComposerTemplateSearchIntent(state.selectedComposerTemplate)) {
      state.composerAutoRouteDismissedSignature = buildComposerAutoRouteSignature({
        input: state.composerText,
        attachments: state.composerAttachments,
        selectedTemplateId: "",
      });
      clearComposerTemplateSelection();
    } else {
      state.composerAutoRouteDismissedSignature = autoRoute.draftSignature || draftSignature;
    }
  }
  saveAndRender();
  elements.composerInput?.focus();
});

elements.composerTemplatePill?.addEventListener("click", () => {
  clearComposerTemplateSelection();
  saveAndRender();
  elements.composerInput?.focus();
});

elements.userMenuButton.addEventListener("click", () => {
  toggleMenuLayer("userMenu", elements.userMenuButton);
});

elements.sidebarMoreMenu?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-sidebar-more-action]");
  if (!button) {
    return;
  }

  const action = button.getAttribute("data-sidebar-more-action");
  state.sidebarMoreMenuOpen = false;

  if (action === "organization") {
    openOrganizationPanel("manage", state.activeConversationId || null, elements.sidebarMoreButton);
    return;
  }

  if (action === "overview") {
    toggleWorkbenchPanel(true, elements.sidebarMoreButton);
    return;
  }

  saveAndRender();
});

elements.modelMenu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-model-id]");
  if (!button) return;
  runAsyncTask(() => applyModel(button.getAttribute("data-model-id")), "切换模型失败，请重试");
});

elements.composerModelMenu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-model-id]");
  if (!button) return;
  runAsyncTask(() => applyModel(button.getAttribute("data-model-id")), "切换模型失败，请重试");
});

elements.userMenu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-user-action]");
  if (!button) return;
  const action = button.getAttribute("data-user-action");
  state.userMenuOpen = false;

  if (action === "overview") {
    toggleWorkbenchPanel(true, elements.userMenuButton);
    return;
  }
  if (action === "prompt-library") {
    togglePromptPanel(true, elements.userMenuButton);
    return;
  }
  if (action === "logout") {
    runAsyncTask(
      async () => {
        if (state.session?.authenticated) {
          await submitSessionLogout();
        }
        handleAuthRequiredFailure("工作台已锁定，请重新输入访问口令。");
        saveAndRender();
      },
      "退出工作台失败，请重试"
    );
    return;
  }

  saveAndRender();
});

[
  ["userMenu", elements.userMenu],
  ["sidebarMoreMenu", elements.sidebarMoreMenu],
  ["historyFolderMenu", elements.historyFolderMenu],
  ["contextMenu", elements.conversationMenu],
  ["topModelMenu", elements.modelMenu],
  ["composerModelMenu", elements.composerModelMenu],
  ["composerToolMenu", elements.composerToolMenu],
].forEach(([menuName, menuElement]) => {
  menuElement?.addEventListener("keydown", (event) => {
    handleMenuKeyboardInteraction(menuName, event);
  });
});

document.addEventListener("keydown", (event) => {
  if (
    event.defaultPrevented ||
    (event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End" &&
      event.key !== "Escape" &&
      event.key !== "Tab")
  ) {
    return;
  }

  const openMenuLayer = getOpenMenuLayerName();
  if (!openMenuLayer) {
    return;
  }

  const descriptor = getMenuLayerDescriptor(openMenuLayer);
  const target = event.target;
  const targetInsideMenu =
    target instanceof Element && descriptor?.root instanceof HTMLElement
      ? descriptor.root.contains(target)
      : false;
  if (
    targetInsideMenu ||
    target === document.body ||
    target === document.documentElement ||
    target === window
  ) {
    handleMenuKeyboardInteraction(openMenuLayer, event);
  }
});

elements.authPasswordInput?.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  state.session = {
    ...state.session,
    password: target.value,
    error: "",
  };
  renderAuthGate();
});

elements.authGateForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const password = String(state.session?.password || "").trim();
  if (!password || state.session?.pending) {
    return;
  }

  runAsyncTask(
    async () => {
      state.session = {
        ...state.session,
        pending: true,
        error: "",
      };
      renderAuthGate();

      try {
        const sessionSnapshot = await submitSessionLogin(password);
        applySessionState(sessionSnapshot);
        saveAndRender();
        await bootstrapWorkspace();
      } catch (error) {
        state.session = {
          ...state.session,
          pending: false,
          password,
          error: error?.message || "登录失败，请重试",
          authRequired: true,
          authenticated: false,
          checked: true,
        };
        renderAuthGate();
        throw error;
      }
    },
    "登录失败，请重试"
  );
});

elements.promptLibraryList.addEventListener("click", (event) => {
  const card = event.target.closest("[data-prompt-index]");
  if (!card) return;
  const item = promptLibrary[Number(card.getAttribute("data-prompt-index"))];
  if (!item) return;

  state.composerText = item.prompt;
  state.promptPanelOpen = false;
  state.workbenchPanelOpen = false;
  saveAndRender();
  elements.composerInput.focus();
  elements.composerInput.setSelectionRange(
    elements.composerInput.value.length,
    elements.composerInput.value.length
  );
});

elements.composerSlashMenu?.addEventListener("mousedown", (event) => {
  event.preventDefault();
});

elements.composerSlashMenu?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-slash-index]");
  if (!button) return;
  const slashState = getSlashMenuState();
  const item = slashState.items[Number(button.getAttribute("data-slash-index"))];
  applySlashMenuItem(item);
});

elements.suggestionGrid.addEventListener("click", (event) => {
  const templateTrigger = event.target.closest("[data-template-prompt]");
  if (templateTrigger) {
    fillComposerTemplate(
      templateTrigger.getAttribute("data-template-prompt") || "",
      getHeroToolTemplateSelection(templateTrigger.getAttribute("data-template-tool"))
    );
    return;
  }

  const card = event.target.closest("[data-suggestion]");
  if (!card) return;
  runAsyncTask(
    () => sendPrompt(card.getAttribute("data-suggestion") || ""),
    "发送问题失败，请重试"
  );
});

elements.composerInput.addEventListener("input", (event) => {
  if (runtime.composerSending) {
    clearComposerSendAnimation({ sync: false });
  }
  state.composerText = event.target.value;
  syncComposer();
});

elements.composerInput.addEventListener("focus", () => {
  state.composerFocused = true;
  syncComposer();
});

elements.composerInput.addEventListener("blur", () => {
  state.composerFocused = false;
  resetSlashMenuState();
  syncComposer();
});

elements.composerInput.addEventListener("click", () => {
  syncComposer();
});

elements.composerInput.addEventListener("keyup", (event) => {
  if (
    event.key === "ArrowLeft" ||
    event.key === "ArrowRight" ||
    event.key === "ArrowUp" ||
    event.key === "ArrowDown" ||
    event.key === "Home" ||
    event.key === "End"
  ) {
    syncComposer();
  }
});

elements.composerInput.addEventListener("keydown", (event) => {
  const slashState = getSlashMenuState();
  if (slashState.open) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSlashMenuSelection(1);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSlashMenuSelection(-1);
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      applySlashMenuItem(getActiveSlashMenuItem());
      return;
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      applySlashMenuItem(getActiveSlashMenuItem());
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      resetSlashMenuState();
      syncComposer();
      return;
    }
  }

  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    if (state.streamingTask) {
      runAsyncTask(() => stopStreaming(false), "停止生成失败，请重试");
      return;
    }
    runAsyncTask(() => sendPrompt(state.composerText), "发送问题失败，请重试");
  }
});

elements.composerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.streamingTask) {
    runAsyncTask(() => stopStreaming(false), "停止生成失败，请重试");
    return;
  }
  runAsyncTask(() => sendPrompt(state.composerText), "发送问题失败，请重试");
});

elements.composerForm.addEventListener("click", (event) => {
  const removeButton = event.target.closest('[data-action="remove-draft-attachment"]');
  if (!removeButton) {
    return;
  }

  removeComposerAttachment(removeButton.getAttribute("data-draft-attachment-id"));
  syncComposer();
});

elements.composerEditingCancel.addEventListener("click", () => {
  cancelEditingMode(true);
  elements.composerInput.focus();
});

elements.composerAttachmentInput?.addEventListener("change", (event) => {
  const files = event.target.files;
  runAsyncTask(() => ingestComposerFiles(files), "导入附件失败，请重试");
  event.target.value = "";
});

elements.composerImageInput?.addEventListener("change", (event) => {
  const files = event.target.files;
  runAsyncTask(() => ingestComposerFiles(files), "导入图片失败，请重试");
  event.target.value = "";
});

elements.composerVideoInput?.addEventListener("change", (event) => {
  const files = event.target.files;
  runAsyncTask(() => ingestComposerFiles(files), "导入视频失败，请重试");
  event.target.value = "";
});

window.addEventListener("dragover", (event) => {
  if (!dataTransferHasFiles(event.dataTransfer)) {
    return;
  }
  event.preventDefault();
});

window.addEventListener("drop", (event) => {
  if (!dataTransferHasFiles(event.dataTransfer)) {
    return;
  }
  event.preventDefault();
  resetComposerDragState();
});

elements.workspaceShell?.addEventListener("dragenter", (event) => {
  if (window.innerWidth <= 767 || !dataTransferHasFiles(event.dataTransfer)) {
    return;
  }

  event.preventDefault();
  runtime.composerDragDepth += 1;
  if (!runtime.composerDragActive) {
    runtime.composerDragActive = true;
    syncComposer();
  }
});

elements.workspaceShell?.addEventListener("dragover", (event) => {
  if (window.innerWidth <= 767 || !dataTransferHasFiles(event.dataTransfer)) {
    return;
  }

  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = "copy";
  }
  if (!runtime.composerDragActive) {
    runtime.composerDragActive = true;
    syncComposer();
  }
});

elements.workspaceShell?.addEventListener("dragleave", (event) => {
  if (window.innerWidth <= 767 || !dataTransferHasFiles(event.dataTransfer)) {
    return;
  }

  event.preventDefault();
  runtime.composerDragDepth = Math.max(0, runtime.composerDragDepth - 1);
  if (runtime.composerDragDepth === 0 && runtime.composerDragActive) {
    runtime.composerDragActive = false;
    syncComposer();
  }
});

elements.workspaceShell?.addEventListener("drop", (event) => {
  if (window.innerWidth <= 767 || !dataTransferHasFiles(event.dataTransfer)) {
    return;
  }

  event.preventDefault();
  const files = event.dataTransfer?.files;
  resetComposerDragState();
  runAsyncTask(() => ingestComposerFiles(files), "导入附件失败，请重试");
});

elements.thread.addEventListener("click", (event) => {
  const visualizationButton = event.target.closest("[data-visualization-action]");
  if (visualizationButton) {
    const card = visualizationButton.closest("[data-visualization-card]");
    const cardId = card?.getAttribute("data-visualization-card");
    if (!card || !cardId) {
      return;
    }

    const action = visualizationButton.getAttribute("data-visualization-action");

    if (action === "open-artifact") {
      openArtifactWorkspace(buildArtifactDescriptor(card));
      return;
    }

    if (action === "copy-spec") {
      const encodedSpec = card.getAttribute("data-visualization-spec");
      if (encodedSpec) {
        copyText(JSON.stringify(decodeDataAttribute(encodedSpec), null, 2), "图形配置已复制");
      }
      return;
    }
  }

  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;

  const action = actionButton.getAttribute("data-action");
  const messageId = actionButton.getAttribute("data-message-id");

  if (action === "copy-code") {
    const codeText =
      actionButton.closest(".code-block")?.querySelector("code")?.textContent || "";
    copyText(codeText, "代码已复制");
    return;
  }

  if (action === "open-artifact") {
    const descriptor = resolveMessageArtifactDescriptor(
      actionButton.getAttribute("data-message-id"),
      actionButton.getAttribute("data-artifact-id")
    );
    if (descriptor) {
      openArtifactWorkspace(descriptor);
    }
    return;
  }

  if (action === "open-solution-sheet") {
    const descriptor = resolveMessageArtifactDescriptor(
      actionButton.getAttribute("data-message-id"),
      actionButton.getAttribute("data-artifact-id")
    );
    if (descriptor) {
      openArtifactWorkspace(descriptor);
    }
    return;
  }

  if (action === "jump-problem-answer-section") {
    const targetId = actionButton.getAttribute("data-target-id");
    if (targetId) {
      document.getElementById(targetId)?.scrollIntoView({
        block: "start",
        inline: "nearest",
        behavior: runtime.prefersReducedMotion ? "auto" : "smooth",
      });
    }
    return;
  }

  if (action === "toggle-thinking-summary") {
    return;
  }

  if (action === "toggle-search-sources") {
    toggleSearchSourcesExpanded(messageId);
    return;
  }

  const conversation = getActiveConversation();
  const message = conversation?.messages.find((item) => item.id === messageId);
  if (!conversation || !message) return;

  if (action === "copy-insight") {
    const insight = state.insightPanels[messageId];
    if (insight?.copyText) {
      copyText(insight.copyText, "要点已复制");
    }
    return;
  }

  if (action === "copy-message") {
    copyText(getMessageArtifacts(message.content).cleanContent, "内容已复制");
    return;
  }

  if (action === "toggle-favorite-conversation") {
    runAsyncTask(
      () => toggleConversationFavorite(conversation.id, false),
      "更新收藏状态失败，请重试"
    );
    return;
  }

  if (action === "continue-problem-plan") {
    runAsyncTask(() => continueProblemPlan(messageId), "生成问题链失败，请重试");
    return;
  }

  if (action === "continue-problem-blueprint") {
    runAsyncTask(() => continueProblemBlueprint(messageId), "继续解答失败，请重试");
    return;
  }

  if (action === "retry-problem-blueprint") {
    runAsyncTask(() => retryProblemBlueprint(messageId), "重试问题链失败，请重试");
    return;
  }

  if (action === "replan-problem") {
    runAsyncTask(() => replanProblemPlan(messageId), "重试题眼失败，请重试");
    return;
  }

  if (action === "regenerate-message") {
    runAsyncTask(() => regenerateLatestAssistantMessage(messageId), "重新生成失败，请重试");
    return;
  }

  if (action === "generate-graph") {
    runAsyncTask(() => generateArtifactForMessage(messageId, "graph"), "生成函数图失败，请重试");
    return;
  }

  if (action === "generate-geometry") {
    runAsyncTask(
      () => generateArtifactForMessage(messageId, "geometry"),
      "生成动态几何失败，请重试"
    );
    return;
  }

  if (action === "retry-artifact-job") {
    const kind = actionButton.getAttribute("data-artifact-kind");
    if (!kind) {
      return;
    }
    runAsyncTask(
      () => generateArtifactForMessage(messageId, kind),
      kind === "graph" ? "生成函数图失败，请重试" : "生成动态几何失败，请重试"
    );
    return;
  }

  if (action === "retry-message") {
    runAsyncTask(() => retryErrorMessage(messageId), "重试失败，请重试");
    return;
  }

  if (action === "edit-user") {
    editLatestUserMessage(messageId);
    return;
  }

  if (
    action === "learning-followup" ||
    action === "learning-summary" ||
    action === "learning-keypoints"
  ) {
    toggleInsight(messageId, action);
  }
});

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const insideModelMenu =
    elements.modelMenuContainer.contains(target) ||
    elements.composerModelMenuContainer.contains(target);
  const insideUserMenu = elements.userMenuContainer.contains(target);
  const insideContextMenu = elements.conversationMenu.contains(target);
  const insideSidebarMoreMenu =
    elements.sidebarMoreMenu?.contains(target) || elements.sidebarMoreButton?.contains(target);
  const insideHistoryFolderMenu =
    elements.historyFolderMenu?.contains(target) ||
    elements.historyFolderMenuButton?.contains(target);
  const insideSlashMenu = elements.composerSlashMenu?.contains(target);
  const clickedConversationMore = target.closest("[data-conversation-menu]");
  const insidePromptPanel = elements.promptPanel.contains(target);
  const insideWorkbenchPanel = elements.workbenchPanel?.contains(target);
  const insideOrganizationPanel = elements.organizationPanel?.contains(target);
  const clickedPromptTrigger = elements.promptLibraryButton.contains(target);
  const clickedWorkbenchTrigger =
    elements.settingsButton?.contains(target) ||
    target.closest('[data-user-action="overview"]') ||
    target.closest('[data-sidebar-more-action="overview"]');
  const clickedOrganizationTrigger =
    target.closest('[data-context-action="move-folder"]') ||
    target.closest('[data-context-action="edit-tags"]') ||
    target.closest('[data-sidebar-more-action="organization"]');
  const clickedPanelBackdrop = elements.panelBackdrop.contains(target);

  let changed = false;

  if (!insideModelMenu && state.modelMenuOpen) {
    changed = closeMenuLayer(getCurrentModelMenuLayerName()) || changed;
  }

  if (!insideUserMenu && state.userMenuOpen) {
    changed = closeMenuLayer("userMenu") || changed;
  }

  if (!insideSidebarMoreMenu && state.sidebarMoreMenuOpen) {
    changed = closeMenuLayer("sidebarMoreMenu") || changed;
  }

  if (!insideHistoryFolderMenu && state.historyFolderMenuOpen) {
    changed = closeMenuLayer("historyFolderMenu") || changed;
  }

  if (!insideContextMenu && !clickedConversationMore && state.contextMenu.open) {
    changed = closeMenuLayer("contextMenu") || changed;
  }

  if (
    state.promptPanelOpen &&
    !insidePromptPanel &&
    !clickedPromptTrigger &&
    !clickedPanelBackdrop
  ) {
    state.promptPanelOpen = false;
    changed = true;
  }

  if (
    state.workbenchPanelOpen &&
    !insideWorkbenchPanel &&
    !clickedWorkbenchTrigger &&
    !clickedPanelBackdrop
  ) {
    state.workbenchPanelOpen = false;
    changed = true;
  }

  if (
    state.organizationPanel.open &&
    !insideOrganizationPanel &&
    !clickedOrganizationTrigger &&
    !clickedPanelBackdrop
  ) {
    state.organizationPanel.open = false;
    changed = true;
  }

  if (
    getSlashMenuState().open &&
    target !== elements.composerInput &&
    !insideSlashMenu
  ) {
    resetSlashMenuState();
    changed = true;
  }

  if (changed) {
    saveAndRender();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") {
    return;
  }

  const activeModalLayer = getActiveModalLayerName();
  if (!activeModalLayer) {
    return;
  }

  const modalRoot = getModalRootElement(activeModalLayer);
  if (!(modalRoot instanceof HTMLElement) || modalRoot.hidden) {
    return;
  }

  const focusableElements = getFocusableElements(modalRoot);
  if (!focusableElements.length) {
    event.preventDefault();
    modalRoot.focus();
    return;
  }

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  const activeElement = getActiveFocusableElement();

  if (!activeElement || !modalRoot.contains(activeElement)) {
    event.preventDefault();
    (event.shiftKey ? lastElement : firstElement).focus();
    return;
  }

  if (!event.shiftKey && activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
    return;
  }

  if (event.shiftKey && activeElement === firstElement) {
    event.preventDefault();
    lastElement.focus();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  if (getSlashMenuState().open) {
    resetSlashMenuState();
    saveAndRender();
    return;
  }

  if (state.editingMessageId) {
    cancelEditingMode(true);
    return;
  }

  if (closeActiveModalLayer()) {
    return;
  }

  if (state.mobileSidebarOpen) {
    state.mobileSidebarOpen = false;
    saveAndRender();
    return;
  }

  const openMenuLayer = getOpenMenuLayerName();
  if (openMenuLayer) {
    closeMenuLayer(openMenuLayer, { preserveFocusTarget: true });
    saveAndRender();
    restoreMenuFocus(openMenuLayer);
    return;
  }
});

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element) || !state.composerToolMenuOpen) {
    return;
  }

  const insideComposerToolMenu =
    elements.composerToolMenu?.contains(target) ||
    elements.composerAttachmentButton?.contains(target);

  if (!insideComposerToolMenu) {
    closeMenuLayer("composerToolMenu");
    saveAndRender();
  }
});

window.addEventListener("resize", () => {
  const previousSearchPreviewLimit = runtime.searchSourcesPreviewLimit;
  runtime.searchSourcesPreviewLimit = getSearchSourcesPreviewLimit();
  if (window.innerWidth > 767 && state.mobileSidebarOpen) {
    state.mobileSidebarOpen = false;
    saveAndRender();
    return;
  }
    syncSidebarState();
    autoResizeTextarea();
    if (
      elements.artifactWorkspace.classList.contains("artifact-workspace--docked") !==
      shouldDockArtifactWorkspace(state.artifactWorkspace.active)
    ) {
      render();
      return;
    }
  if (previousSearchPreviewLimit !== runtime.searchSourcesPreviewLimit) {
    render();
    return;
  }
  runtime.visualizationBoards.forEach((entry, cardId) => {
    snapshotVisualizationState(cardId, entry);
    entry.board?.resizeContainer?.(
      entry.node.querySelector("[data-visualization-board]")?.clientWidth || 0,
      entry.node.querySelector("[data-visualization-board]")?.clientHeight || 0,
      true
    );
    entry.board?.update?.();
  });
  if (state.composerToolMenuOpen) {
    syncComposerToolMenuPlacement();
  }
});

window.addEventListener("optional-script-ready", (event) => {
  const src =
    typeof event?.detail?.src === "string" && event.detail.src.trim()
      ? event.detail.src.trim()
      : "";
  if (!src) {
    return;
  }

  if (src.includes("marked") && window.marked?.parse) {
    const shouldStickToBottom = isThreadNearBottom();
    render();
    if (shouldStickToBottom) {
      scrollThreadToBottom();
    }
    return;
  }

  if (src.includes("highlight") && window.hljs) {
    applyCodeHighlighting();
    return;
  }

  if (
    (src.includes("katex") || src.includes("auto-render")) &&
    typeof window.renderMathInElement === "function"
  ) {
    queueMathEnhancementRootsFrom(elements.thread || document.body);
    applyMathRendering();
  }
});

window.addEventListener("load", () => {
  queueMathEnhancementRootsFrom(elements.thread || document.body);
  applyMathRendering();
});

if (state.activeConversationId && state.conversations.length && !getActiveConversation()) {
  state.activeConversationId = null;
}

render();
autoResizeTextarea();
scheduleMountAnimation();
runAsyncTask(() => bootstrapWorkspace(), "初始化工作台失败，请刷新重试");

