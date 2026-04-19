"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { MODEL_CATALOG, DEFAULT_MODEL_ID, getModelById } = require("./models");

const PROVIDERS = {
  zetatechs: {
    envKey: "ZETATECHS_API_KEY",
    envBaseUrl: "ZETATECHS_BASE_URL",
    defaultBaseUrl: "https://api.zetatechs.com/v1",
  },
  zetatechsGemini: {
    envKey: "ZETATECHS_GEMINI_API_KEY",
    fallbackEnvKey: "ZETATECHS_API_KEY",
    envBaseUrl: "ZETATECHS_GEMINI_BASE_URL",
    fallbackEnvBaseUrl: "ZETATECHS_BASE_URL",
    defaultBaseUrl: "https://api.zetatechs.com/v1",
  },
  deepseek: {
    envKey: "DEEPSEEK_API_KEY",
    envBaseUrl: "DEEPSEEK_BASE_URL",
    defaultBaseUrl: "https://api.deepseek.com",
  },
};

const IMAGE_GENERATION_MODEL_ID = "gemini-3.1-flash-image-preview";
const IMAGE_GENERATION_MODEL_LABEL = "Nano Banana 2";
const IMAGE_GENERATION_MODEL_CANDIDATES = [
  IMAGE_GENERATION_MODEL_ID,
  "gemini.3.1-flash-image-preview",
];
const GEMINI_STREAM_TIMEOUT_MS = 120000;
const IMAGE_GENERATION_TIMEOUT_MS = 120000;
const BAIDU_SEARCH_DEFAULT_BASE_URL = "https://qianfan.baidubce.com/v2/ai_search";
const TAVILY_DEFAULT_BASE_URL = "https://api.tavily.com";
const DEFAULT_WEB_SEARCH_TIMEOUT_MS = 4000;
const PROVIDER_MODEL_CATALOG_TTL_MS = 5 * 60 * 1000;
const providerModelCatalogCache = new Map();

function loadLocalEnv(rootDir) {
  const envFile = path.join(rootDir, ".env.local");
  if (!fs.existsSync(envFile)) {
    return;
  }

  const raw = fs.readFileSync(envFile, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function resolveProviderCredentials(providerKey) {
  const provider = PROVIDERS[providerKey];
  if (!provider) {
    return null;
  }

  const apiKey =
    process.env[provider.envKey] ||
    (provider.fallbackEnvKey ? process.env[provider.fallbackEnvKey] : "");
  if (!apiKey) {
    return null;
  }

  const baseUrl =
    process.env[provider.envBaseUrl] ||
    (provider.fallbackEnvBaseUrl ? process.env[provider.fallbackEnvBaseUrl] : "") ||
    provider.defaultBaseUrl;

  return {
    providerKey,
    provider,
    apiKey,
    baseUrl,
    usingFallbackApiKey:
      Boolean(provider.fallbackEnvKey) &&
      !process.env[provider.envKey] &&
      Boolean(process.env[provider.fallbackEnvKey]),
  };
}

function hasProviderCredentials(providerKey) {
  return Boolean(resolveProviderCredentials(providerKey));
}

function hasExplicitGeminiProviderOverride() {
  return Boolean(String(process.env.ZETATECHS_GEMINI_API_KEY || "").trim());
}

function isGeminiModel(model) {
  return /^gemini(?:[.-]|$)/i.test(String(model?.id || "").trim());
}

function resolveProviderKeyForModel(model) {
  if (isGeminiModel(model) && hasExplicitGeminiProviderOverride()) {
    return "zetatechsGemini";
  }

  return model?.provider || "zetatechs";
}

function resolveImageGenerationProviderKey() {
  return hasExplicitGeminiProviderOverride() ? "zetatechsGemini" : "zetatechs";
}

function getProviderModelsUrl(baseUrl) {
  return `${String(baseUrl || "").replace(/\/+$/g, "")}/models`;
}

async function fetchProviderModelCatalog(providerKey) {
  const now = Date.now();
  const cached = providerModelCatalogCache.get(providerKey);
  if (cached?.value && now - cached.timestamp < PROVIDER_MODEL_CATALOG_TTL_MS) {
    return cached.value;
  }

  if (cached?.promise) {
    return cached.promise;
  }

  const credentials = resolveProviderCredentials(providerKey);
  if (!credentials) {
    return null;
  }

  const promise = (async () => {
    try {
      const response = await fetch(getProviderModelsUrl(credentials.baseUrl), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${credentials.apiKey}`,
        },
      });

      if (!response.ok) {
        return null;
      }

      const payload = await response.json();
      const ids = new Set(
        Array.isArray(payload?.data)
          ? payload.data
              .map((item) => (typeof item?.id === "string" ? item.id.trim() : ""))
              .filter(Boolean)
          : []
      );

      return ids;
    } catch (error) {
      return null;
    }
  })();

  providerModelCatalogCache.set(providerKey, {
    promise,
    timestamp: now,
  });

  const value = await promise;
  providerModelCatalogCache.set(providerKey, {
    value,
    timestamp: Date.now(),
  });
  return value;
}

function getModelCandidateIds(model) {
  const candidates = new Set();
  if (typeof model?.id === "string" && model.id.trim()) {
    candidates.add(model.id.trim());
  }
  if (Array.isArray(model?.upstreamModelIds)) {
    model.upstreamModelIds.forEach((item) => {
      const candidate = typeof item === "string" ? item.trim() : "";
      if (candidate) {
        candidates.add(candidate);
      }
    });
  }
  return Array.from(candidates);
}

async function providerSupportsModel(providerKey, modelCandidates) {
  const catalog = await fetchProviderModelCatalog(providerKey);
  if (!(catalog instanceof Set) || !catalog.size) {
    return true;
  }

  return modelCandidates.some((candidate) => catalog.has(candidate));
}

function createGeminiRoutingError(label) {
  const error = new Error(
    `${label} 当前令牌所在分组下没有可用的 Gemini 渠道。` +
      "请先到 Zeta 后台编辑当前令牌分组并切到 official；如需把 Gemini 单独分流，再额外配置 ZETATECHS_GEMINI_API_KEY。"
  );
  error.statusCode = 503;
  error.expose = true;
  return error;
}

function createAiService(options = {}) {
  const rootDir = options.rootDir || process.cwd();
  loadLocalEnv(rootDir);

  const enabledModels = MODEL_CATALOG.filter((model) => {
    return hasProviderCredentials(resolveProviderKeyForModel(model));
  });

  const fallbackPublicModels = (enabledModels.length ? enabledModels : MODEL_CATALOG).map((model) => ({
    id: model.id,
    label: model.label,
    description: model.description,
    capabilities: {
      imageInput: Boolean(model.capabilities?.imageInput),
      videoInput: Boolean(model.capabilities?.videoInput),
    },
  }));

  return {
    async getModels() {
      const candidates = enabledModels.length ? enabledModels : MODEL_CATALOG;
      const visibleModels = [];

      for (const model of candidates) {
        const providerKey = resolveProviderKeyForModel(model);
        if (!(await providerSupportsModel(providerKey, getModelCandidateIds(model)))) {
          continue;
        }

        visibleModels.push({
          id: model.id,
          label: model.label,
          description: model.description,
          capabilities: {
            imageInput: Boolean(model.capabilities?.imageInput),
            videoInput: Boolean(model.capabilities?.videoInput),
          },
        });
      }

      return visibleModels.length ? visibleModels : fallbackPublicModels;
    },

    getDefaultModelId() {
      return enabledModels[0]?.id || DEFAULT_MODEL_ID;
    },

    hasEnabledModels() {
      return enabledModels.length > 0;
    },

    getThinkingMode(modelId) {
      const model = getModelById(modelId) || getModelById(DEFAULT_MODEL_ID);
      if (!model) {
        return "none";
      }

      if (model.id === "gpt-5.4-2026-03-05") {
        return "summary";
      }

      if (model.id === "gemini-3.1-pro-preview") {
        return "summary";
      }

      if (model.id === "deepseek-reasoner") {
        return "summary";
      }

      return "none";
    },

    getImageGenerationModelId() {
      return IMAGE_GENERATION_MODEL_ID;
    },

    getImageGenerationModelLabel() {
      return IMAGE_GENERATION_MODEL_LABEL;
    },

    async streamChatCompletion({ modelId, messages, signal, onEvent }) {
      const model = getModelById(modelId) || getModelById(DEFAULT_MODEL_ID);
      const preparedMessages = withVisualizationGuidance(messages);
      const providerKey = resolveProviderKeyForModel(model);
      const credentials = resolveProviderCredentials(providerKey);
      const apiKey = credentials?.apiKey || "";
      const baseUrl = credentials?.baseUrl || "";

      if (!apiKey) {
        const error = new Error(`模型 ${model.label} 尚未配置可用的 API Key`);
        error.statusCode = 503;
        throw error;
      }

      if (isGeminiModel(model) && !(await providerSupportsModel(providerKey, getModelCandidateIds(model)))) {
        throw createGeminiRoutingError(model.label);
      }

      if (model.id === "gpt-5.4-2026-03-05") {
        return streamZetaResponses({
          apiKey,
          baseUrl,
          rootDir,
          model,
          messages: preparedMessages,
          signal,
          onEvent,
        });
      }

      if (model.id === "gemini-3.1-pro-preview") {
        return streamGeminiGenerateContent({
          apiKey,
          baseUrl,
          rootDir,
          model,
          messages: preparedMessages,
          signal,
          onEvent,
        });
      }

      return streamChatCompletions({
        apiKey,
        baseUrl,
        model,
        messages: preparedMessages,
        signal,
        onEvent,
      });
    },

    async generateImage({ messages, signal }) {
      const providerKey = resolveImageGenerationProviderKey();
      const credentials = resolveProviderCredentials(providerKey);
      const apiKey = credentials?.apiKey || "";
      const baseUrl = credentials?.baseUrl || "";

      if (!apiKey) {
        const error = new Error(`${IMAGE_GENERATION_MODEL_LABEL} 尚未配置可用的 Zeta API Key`);
        error.statusCode = 503;
        throw error;
      }

      if (!(await providerSupportsModel(providerKey, IMAGE_GENERATION_MODEL_CANDIDATES))) {
        throw createGeminiRoutingError(IMAGE_GENERATION_MODEL_LABEL);
      }

      return generateGeminiImage({
        apiKey,
        baseUrl,
        rootDir,
        modelId: IMAGE_GENERATION_MODEL_ID,
        messages,
        signal,
      });
    },

    async searchWeb({ query, topic = "general", includeDomains = [], signal }) {
      const timeoutMs = Number(process.env.WEB_SEARCH_TIMEOUT_MS || DEFAULT_WEB_SEARCH_TIMEOUT_MS);
      const baiduApiKey =
        process.env.BAIDU_SEARCH_API_KEY ||
        process.env.BAIDU_APPBUILDER_API_KEY ||
        process.env.BAIDU_API_KEY ||
        "";
      if (baiduApiKey) {
        return searchBaiduWeb({
          apiKey: baiduApiKey,
          baseUrl: process.env.BAIDU_SEARCH_BASE_URL || BAIDU_SEARCH_DEFAULT_BASE_URL,
          query,
          topic,
          includeDomains,
          timeoutMs,
          signal,
        });
      }

      const tavilyApiKey = process.env.TAVILY_API_KEY;
      if (tavilyApiKey) {
        return searchTavily({
          apiKey: tavilyApiKey,
          baseUrl: process.env.TAVILY_BASE_URL || TAVILY_DEFAULT_BASE_URL,
          query,
          topic,
          includeDomains,
          timeoutMs,
          signal,
        });
      }

      const error = new Error("未配置百度 AI 搜索或 Tavily 的 API Key，暂时无法联网搜索");
      error.statusCode = 503;
      error.expose = true;
      throw error;
    },
  };
}

function inferVisualizationIntent(messages) {
  const latestUserMessage = [...(messages || [])]
    .reverse()
    .find((message) => message?.role === "user" && typeof message.content === "string");

  if (!latestUserMessage) {
    return "none";
  }

  const text = latestUserMessage.content;
  if (/```(?:graph|geometry)/i.test(text)) {
    return "none";
  }

  const graphPattern =
    /(函数图|图像|画图|绘图|坐标系|曲线|图表|graph|plot|desmos|滑块|参数变化)/i;
  const geometryPattern =
    /(几何|动态几何|geogebra|圆锥曲线|椭圆|双曲线|抛物线|圆与弦|切线|勾股|拖拽顶点)/i;

  const hasGraphIntent = graphPattern.test(text);
  const hasGeometryIntent = geometryPattern.test(text);

  if (hasGraphIntent && !hasGeometryIntent) {
    return "graph";
  }

  if (hasGeometryIntent && !hasGraphIntent) {
    return "geometry";
  }

  if (hasGraphIntent || hasGeometryIntent) {
    return "either";
  }

  return "none";
}

function buildVisualizationGuidance(intent) {
  if (intent === "none") {
    return "";
  }

  return [
    "如果这次回答适合附带可交互图形，请在正文末尾额外补充一个 fenced code block。",
    "函数与参数图使用 ```graph 包裹严格 JSON；动态几何使用 ```geometry 包裹严格 JSON。",
    "JSON 不能包含注释、尾逗号或额外说明。",
    intent === "graph"
      ? 'graph schema: {"version":1,"title":"...","viewport":{"xmin":-10,"xmax":10,"ymin":-10,"ymax":10},"axes":{"grid":true},"sliders":[{"name":"k","min":-5,"max":5,"step":0.1,"value":1}],"expressions":[{"id":"line","expr":"k*x+b","color":"#2563eb"}],"points":[{"x":0,"y":0,"label":"O"}]}'
      : intent === "geometry"
        ? 'geometry schema: {"version":1,"title":"...","viewport":{"xmin":-8,"xmax":8,"ymin":-8,"ymax":8},"objects":[{"id":"A","type":"point","x":-3,"y":-1,"label":"A","draggable":true},{"id":"B","type":"point","x":3,"y":-1,"label":"B","draggable":true},{"id":"AB","type":"segment","through":["A","B"]}]}'
        : '优先根据内容选择 graph 或 geometry：函数/参数图用 graph，几何关系与可拖拽点用 geometry。',
    "正文解释照常输出，但代码块外不要再重复 schema 说明。",
  ].join("\n");
}

function inferVisualizationIntentStable(messages) {
  const latestUserMessage = [...(messages || [])]
    .reverse()
    .find((message) => message?.role === "user" && typeof message.content === "string");

  if (!latestUserMessage) {
    return "none";
  }

  const text = latestUserMessage.content;
  if (/```(?:graph|geometry)/i.test(text)) {
    return "none";
  }

  const graphTerms = [
    /\u51fd\u6570/i,
    /\u56fe\u50cf/i,
    /\u753b\u56fe/i,
    /\u7ed8\u56fe/i,
    /\u5750\u6807\u7cfb/i,
    /\u66f2\u7ebf/i,
    /\u56fe\u8868/i,
    /\u629b\u7269\u7ebf/i,
    /\u76f4\u7ebf/i,
    /\u659c\u7387/i,
    /\u6ed1\u5757/i,
    /\u53c2\u6570/i,
    /\u4ea4\u4e92/i,
    /graph/i,
    /plot/i,
    /desmos/i,
  ];

  const geometryTerms = [
    /\u51e0\u4f55/i,
    /\u52a8\u6001\u51e0\u4f55/i,
    /\u5706\u9525\u66f2\u7ebf/i,
    /\u692d\u5706/i,
    /\u53cc\u66f2\u7ebf/i,
    /\u629b\u7269\u7ebf/i,
    /\u5706\b/i,
    /\u5207\u7ebf/i,
    /\u5f26/i,
    /\u52fe\u80a1/i,
    /\u62d6\u62fd/i,
    /\u9876\u70b9/i,
    /\u5b9a\u7406/i,
    /\u4e09\u89d2\u5f62/i,
    /geometry/i,
    /geogebra/i,
  ];

  const hasGraphIntent = graphTerms.some((pattern) => pattern.test(text));
  const hasGeometryIntent = geometryTerms.some((pattern) => pattern.test(text));

  if (hasGraphIntent && !hasGeometryIntent) {
    return "graph";
  }

  if (hasGeometryIntent && !hasGraphIntent) {
    return "geometry";
  }

  if (hasGraphIntent || hasGeometryIntent) {
    return "either";
  }

  return "none";
}

function buildVisualizationGuidanceStable(intent) {
  if (intent === "none") {
    return "";
  }

  const commonRules = [
    "\u5982\u679c\u8fd9\u6b21\u56de\u7b54\u9002\u5408\u9644\u5e26\u4ea4\u4e92\u5f0f\u56fe\u5f62\uff0c\u8bf7\u5728\u6b63\u6587\u672b\u5c3e\u989d\u5916\u8865\u5145\u4e00\u4e2a fenced code block\u3002",
    "\u51fd\u6570\u4e0e\u6570\u636e\u56fe\u4f7f\u7528 ```graph \u5305\u88f9 JSON\uff0c\u52a8\u6001\u51e0\u4f55\u4f7f\u7528 ```geometry \u5305\u88f9 JSON\u3002",
    "\u53ea\u8f93\u51fa\u4e00\u4e2a\u5bf9\u5e94\u7684 block\uff0c\u4e0d\u8981\u8f93\u51fa ASCII \u5b57\u7b26\u753b\uff0c\u4e0d\u8981\u8f93\u51fa ```text \u4ee3\u7801\u5757\uff0c\u4e5f\u4e0d\u8981\u7528\u666e\u901a Markdown \u8868\u683c\u6216\u7b26\u53f7\u6a21\u62df\u56fe\u5f62\u3002",
    "JSON \u5fc5\u987b\u4e25\u683c\u5408\u6cd5\uff0c\u4e0d\u80fd\u5305\u542b\u6ce8\u91ca\u3001\u5c3e\u9017\u53f7\u6216\u989d\u5916\u8bf4\u660e\u3002",
    "\u6b63\u6587\u89e3\u91ca\u7167\u5e38\u8f93\u51fa\uff0c\u4f46\u4ee3\u7801\u5757\u5916\u4e0d\u8981\u91cd\u590d schema \u89c4\u5219\u3002",
  ];

  if (intent === "graph") {
    return [
      ...commonRules,
      "\u8fd9\u6b21\u8bf7\u4f18\u5148\u8f93\u51fa graph block\uff0c\u9002\u7528\u4e8e\u5750\u6807\u7cfb\u3001\u51fd\u6570\u56fe\u50cf\u3001\u629b\u7269\u7ebf\u3001\u76f4\u7ebf\u3001\u53c2\u6570\u6ed1\u5757\u7b49\u5185\u5bb9\u3002",
      'graph schema: {"version":1,"title":"...","viewport":{"xmin":-10,"xmax":10,"ymin":-10,"ymax":10},"axes":{"xLabel":"x","yLabel":"y","grid":true},"sliders":[{"name":"k","min":-5,"max":5,"step":0.1,"value":1}],"definitions":[{"name":"f","arg":"x","expr":"x^2+k"}],"drawables":[{"kind":"function","expr":"f(x)","color":"#2563eb","label":"y=f(x)"},{"kind":"vertical-line","expr":"k","color":"#d97706","label":"x=k"},{"kind":"point","id":"A","label":"A","coordinate":["k","f(k)"],"color":"#0f172a"}]}',
    ].join("\n");
  }

  if (intent === "geometry") {
    return [
      ...commonRules,
      "\u8fd9\u6b21\u8bf7\u4f18\u5148\u8f93\u51fa geometry block\uff0c\u9002\u7528\u4e8e\u52a8\u6001\u51e0\u4f55\u3001\u5706\u9525\u66f2\u7ebf\u3001\u52fe\u80a1\u5b9a\u7406\u3001\u53ef\u62d6\u62fd\u9876\u70b9\u7b49\u5185\u5bb9\u3002",
      'geometry schema: {"version":1,"title":"...","viewport":{"xmin":-8,"xmax":8,"ymin":-8,"ymax":8},"objects":[{"id":"A","type":"point","x":-3,"y":-1,"label":"A","draggable":true},{"id":"B","type":"point","x":3,"y":-1,"label":"B","draggable":true},{"id":"C","type":"point","x":0,"y":3,"label":"C","draggable":true},{"id":"triangle","type":"polygon","points":["A","B","C"],"fillColor":"#dbeafe","fillOpacity":0.22}]}',
    ].join("\n");
  }

  return [
    ...commonRules,
    "\u8bf7\u6839\u636e\u5185\u5bb9\u81ea\u884c\u9009\u62e9\uff1a\u51fd\u6570\u3001\u5750\u6807\u7cfb\u3001\u56fe\u50cf\u53d8\u5316\u3001\u6ed1\u5757\u53c2\u6570\u7528 graph\uff1b\u51e0\u4f55\u5173\u7cfb\u3001\u5706\u9525\u66f2\u7ebf\u3001\u62d6\u62fd\u9876\u70b9\u7528 geometry\u3002",
      "\u5982\u679c\u9700\u8981\u753b\u629b\u7269\u7ebf\u3001\u51fd\u6570\u56fe\u50cf\u6216\u5750\u6807\u7cfb\uff0c\u8bf7\u4f18\u5148\u7528 graph\uff0c\u4e0d\u8981\u7528\u5b57\u7b26\u753b\u3002",
    ].join("\n");
}

function withVisualizationGuidance(messages) {
  const normalizedMessages = toChatMessages(messages);
  const latestUserEntry = [...normalizedMessages]
    .map((message, index) => ({ message, index }))
    .reverse()
    .find((entry) => entry.message.role === "user");

  if (!latestUserEntry) {
    return normalizedMessages;
  }

  const explicitVisualDirective = latestUserEntry.message.visualDirective || "";
  const intent = explicitVisualDirective || inferVisualizationIntentStable(normalizedMessages);
  if (intent === "none") {
    return normalizedMessages;
  }

  const latestUserIndex = latestUserEntry.index;

  if (typeof latestUserIndex !== "number") {
    return normalizedMessages;
  }

  return normalizedMessages.map((message, index) => {
    if (index !== latestUserIndex) {
      return message;
    }

    return {
      ...message,
      content: `${message.content}\n\n${buildVisualizationGuidanceStable(intent)}`,
    };
  });
}

async function streamChatCompletions({ apiKey, baseUrl, model, messages, signal, onEvent }) {
  const payload = {
    model: model.id,
    stream: true,
    messages: toChatMessages(messages).map((message) => ({
      role: message.role,
      content: message.content,
    })),
  };

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw await createProviderError(response);
  }

  ensureReadableBody(response);

  let content = "";
  let rawReasoning = "";
  let resolvedModelId = model.id;

  await readSseResponse(response, async ({ payload: parsed }) => {
    if (typeof parsed?.model === "string" && parsed.model.trim()) {
      resolvedModelId = parsed.model.trim();
    }

    if (model.id === "deepseek-reasoner") {
      const reasoningDelta = extractChatReasoningDelta(parsed);
      if (reasoningDelta) {
        rawReasoning += reasoningDelta;
        await emitEvent(onEvent, {
          type: "thinking_delta",
          chunk: reasoningDelta,
          modelId: resolvedModelId,
        });
      }
    }

    const delta = extractChatDelta(parsed);
    if (!delta) {
      return;
    }

    content += delta;
    await emitEvent(onEvent, {
      type: "delta",
      chunk: delta,
      modelId: resolvedModelId,
    });
  });

  return {
    content,
    modelId: resolvedModelId,
    thinkingSummary: model.id === "deepseek-reasoner" ? distillReasoningText(rawReasoning) : "",
  };
}

async function streamZetaResponses({ apiKey, baseUrl, rootDir, model, messages, signal, onEvent }) {
  const payload = {
    model: model.id,
    stream: true,
    reasoning: {
      effort: "high",
      summary: "detailed",
    },
    input: toResponsesInput(messages, rootDir),
  };

  const response = await fetch(`${baseUrl}/responses`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw await createProviderError(response);
  }

  ensureReadableBody(response);

  let content = "";
  let resolvedModelId = model.id;
  let thinkingSummary = "";

  await readSseResponse(response, async ({ eventName, payload: parsed }) => {
    const nextModelId = extractResponsesModelId(parsed);
    if (nextModelId) {
      resolvedModelId = nextModelId;
    }

    const summaryText =
      extractResponsesReasoningSummaryDelta(eventName, parsed) ||
      extractResponsesCompletedSummary(eventName, parsed);
    if (summaryText) {
      const summaryDelta = diffText(thinkingSummary, summaryText);
      if (summaryDelta) {
        thinkingSummary = summaryText.startsWith(thinkingSummary)
          ? summaryText
          : `${thinkingSummary}${summaryDelta}`;
        await emitEvent(onEvent, {
          type: "thinking_delta",
          chunk: summaryDelta,
          modelId: resolvedModelId,
        });
      }
    }

    const textDelta = extractResponsesOutputTextDelta(eventName, parsed);
    if (textDelta) {
      content += textDelta;
      await emitEvent(onEvent, {
        type: "delta",
        chunk: textDelta,
        modelId: resolvedModelId,
      });
      return;
    }

    const completedText = extractResponsesCompletedText(eventName, parsed);
    if (!content && completedText) {
      content = completedText;
    }
  });

  await emitEvent(onEvent, {
    type: "thinking_done",
    summary: thinkingSummary,
    modelId: resolvedModelId,
  });

  return {
    content,
    modelId: resolvedModelId,
    thinkingSummary,
  };
}

async function streamGeminiGenerateContent({ apiKey, baseUrl, rootDir, model, messages, signal, onEvent }) {
  const providerRoot = baseUrl.replace(/\/v1\/?$/i, "").replace(/\/$/, "");
  const url =
    `${providerRoot}/v1beta/models/${encodeURIComponent(model.id)}` +
    `:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
  const timeoutControl = createTimeoutAbortController(
    signal,
    GEMINI_STREAM_TIMEOUT_MS,
    "Gemini 响应超时，请检查当前令牌分组和渠道状态后重试"
  );

  const payload = {
    contents: toGeminiContents(messages, rootDir, baseUrl),
    generationConfig: {
      thinkingConfig: {
        includeThoughts: true,
        thinkingLevel: "high",
      },
    },
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: timeoutControl.signal,
  });

  try {
    if (!response.ok) {
      throw await createProviderError(response);
    }

    ensureReadableBody(response);

    let content = "";
    let renderedText = "";
    let renderedThought = "";
    let thinkingSummary = "";
    let resolvedModelId = model.id;
    let thinkingDone = false;

    await readSseResponse(response, async ({ payload: parsed }) => {
      const hasThought = hasGeminiThought(parsed);
      const thoughtText = extractGeminiThoughtText(parsed);
      const visibleText = extractGeminiVisibleText(parsed);

      if (typeof parsed?.modelVersion === "string" && parsed.modelVersion.trim()) {
        resolvedModelId = parsed.modelVersion.trim();
      }

      if (thoughtText) {
        const thoughtDelta = diffText(renderedThought, thoughtText);
        if (thoughtDelta) {
          renderedThought = thoughtText.startsWith(renderedThought)
            ? thoughtText
            : `${renderedThought}${thoughtDelta}`;
          thinkingSummary += thoughtDelta;

          await emitEvent(onEvent, {
            type: "thinking_delta",
            chunk: thoughtDelta,
            modelId: resolvedModelId,
          });
        }
      }

      if (visibleText) {
        const textDelta = diffText(renderedText, visibleText);
        if (textDelta) {
          renderedText = visibleText.startsWith(renderedText)
            ? visibleText
            : `${renderedText}${textDelta}`;
          content += textDelta;

          if (!thinkingDone) {
            thinkingDone = true;
            await emitEvent(onEvent, {
              type: "thinking_done",
              summary: thinkingSummary,
              modelId: resolvedModelId,
            });
          }

          await emitEvent(onEvent, {
            type: "delta",
            chunk: textDelta,
            modelId: resolvedModelId,
          });
        }
      } else if (hasThought) {
        resolvedModelId = model.id;
      }
    });

    if (!thinkingDone) {
      await emitEvent(onEvent, {
        type: "thinking_done",
        summary: thinkingSummary,
        modelId: resolvedModelId,
      });
    }

    return {
      content,
      modelId: resolvedModelId,
      thinkingSummary,
    };
  } catch (error) {
    if (timeoutControl.didTimeout()) {
      const timeoutError = new Error(
        "Gemini 响应超时，请检查当前令牌分组和渠道状态后重试"
      );
      timeoutError.statusCode = 504;
      timeoutError.expose = true;
      throw timeoutError;
    }
    throw error;
  } finally {
    timeoutControl.cleanup();
  }
}

async function generateGeminiImage({ apiKey, baseUrl, rootDir, modelId, messages, signal }) {
  const providerRoot = baseUrl.replace(/\/v1\/?$/i, "").replace(/\/$/, "");
  const url =
    `${providerRoot}/v1beta/models/${encodeURIComponent(modelId)}` +
    `:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payload = {
    contents: toGeminiContents(messages, rootDir, baseUrl),
    generationConfig: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  };

  const timeoutControl = createTimeoutAbortController(
    signal,
    IMAGE_GENERATION_TIMEOUT_MS,
    "图片生成超时，请稍后重试"
  );

  try {
    let parsed = null;
    let lastNetworkError = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          signal: timeoutControl.signal,
        });

        if (!response.ok) {
          throw await createProviderError(response);
        }

        parsed = await response.json();
        lastNetworkError = null;
        break;
      } catch (error) {
        if (timeoutControl.didTimeout()) {
          throw error;
        }

        if (!shouldRetryGeminiImageRequest(error) || attempt >= 2) {
          throw error;
        }

        lastNetworkError = error;
      }
    }

    if (!parsed) {
      throw lastNetworkError || new Error("图片服务暂时不可用，请稍后重试");
    }

    const result = extractGeminiImageResult(parsed);

    if (!result.images.length && !result.content) {
      const error = new Error("模型未返回可展示的图片或文字，请重试，或把描述写得更具体一些");
      error.statusCode = 502;
      error.expose = true;
      throw error;
    }

    return result;
  } catch (error) {
    if (timeoutControl.didTimeout()) {
      const timeoutError = new Error(
        "Gemini 图片生成超时，请检查当前令牌分组和渠道状态后重试"
      );
      timeoutError.statusCode = 504;
      timeoutError.expose = true;
      throw timeoutError;
    }
    if (shouldRetryGeminiImageRequest(error)) {
      const networkError = new Error("图片服务连接不稳定，请稍后重试");
      networkError.statusCode = 502;
      networkError.expose = true;
      throw networkError;
    }
    throw error;
  } finally {
    timeoutControl.cleanup();
  }
}

async function searchTavily({
  apiKey,
  baseUrl,
  query,
  topic = "general",
  includeDomains = [],
  timeoutMs = DEFAULT_WEB_SEARCH_TIMEOUT_MS,
  signal,
}) {
  const endpointRoot = String(baseUrl || TAVILY_DEFAULT_BASE_URL).replace(/\/+$/g, "");
  const url = /\/search$/i.test(endpointRoot) ? endpointRoot : `${endpointRoot}/search`;
  const timeoutControl = createTimeoutAbortController(
    signal,
    timeoutMs,
    "联网搜索超时，请稍后重试"
  );

  const payload = {
    query: String(query || "").trim(),
    topic: String(topic || "general").trim() || "general",
    search_depth: "basic",
    max_results: 4,
    include_raw_content: "markdown",
    include_favicon: true,
    include_answer: false,
  };

  if (Array.isArray(includeDomains) && includeDomains.length) {
    payload.include_domains = [...new Set(includeDomains.map((domain) => String(domain || "").trim()).filter(Boolean))];
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: timeoutControl.signal,
    });

    if (!response.ok) {
      const error = await createProviderError(response);
      error.message = error.message || "联网搜索失败";
      throw error;
    }

    const parsed = await response.json();
    const results = Array.isArray(parsed?.results) ? parsed.results : [];
    return results.map((result, index) => normalizeTavilySource(result, index)).filter(Boolean);
  } catch (error) {
    if (timeoutControl.didTimeout()) {
      const timeoutError = new Error("联网搜索超时，请稍后重试");
      timeoutError.statusCode = 504;
      timeoutError.expose = true;
      throw timeoutError;
    }

    if (shouldRetryGeminiImageRequest(error)) {
      const networkError = new Error("联网搜索暂时不可用，请稍后重试");
      networkError.statusCode = 502;
      networkError.expose = true;
      throw networkError;
    }

    throw error;
  } finally {
    timeoutControl.cleanup();
  }
}

async function searchBaiduWeb({
  apiKey,
  baseUrl,
  query,
  topic = "general",
  includeDomains = [],
  timeoutMs = DEFAULT_WEB_SEARCH_TIMEOUT_MS,
  signal,
}) {
  const endpointRoot = String(baseUrl || BAIDU_SEARCH_DEFAULT_BASE_URL).replace(/\/+$/g, "");
  const url = /\/web_search$/i.test(endpointRoot) ? endpointRoot : `${endpointRoot}/web_search`;
  const timeoutControl = createTimeoutAbortController(
    signal,
    timeoutMs,
    "百度联网搜索超时，请稍后重试"
  );

  const payload = {
    messages: [
      {
        role: "user",
        content: String(query || "").trim(),
      },
    ],
    edition: "standard",
    search_source: "baidu_search_v2",
    resource_type_filter: [
      {
        type: "web",
        top_k: 4,
      },
    ],
  };

  const recencyFilter = mapBaiduSearchRecency(topic, query);
  if (recencyFilter) {
    payload.search_recency_filter = recencyFilter;
  }

  const normalizedDomains = [...new Set(includeDomains.map((domain) => String(domain || "").trim()).filter(Boolean))];
  if (normalizedDomains.length) {
    payload.search_filter = {
      match: {
        site: normalizedDomains.slice(0, 20),
      },
    };
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-Appbuilder-Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: timeoutControl.signal,
    });

    if (!response.ok) {
      const error = await createProviderError(response);
      error.message = error.message || "百度联网搜索失败";
      throw error;
    }

    const parsed = await response.json();
    const references = Array.isArray(parsed?.references) ? parsed.references : [];
    return references.map((reference, index) => normalizeBaiduSearchSource(reference, index)).filter(Boolean);
  } catch (error) {
    if (timeoutControl.didTimeout()) {
      const timeoutError = new Error("百度联网搜索超时，请稍后重试");
      timeoutError.statusCode = 504;
      timeoutError.expose = true;
      throw timeoutError;
    }

    if (shouldRetryGeminiImageRequest(error)) {
      const networkError = new Error("百度联网搜索暂时不可用，请稍后重试");
      networkError.statusCode = 502;
      networkError.expose = true;
      throw networkError;
    }

    throw error;
  } finally {
    timeoutControl.cleanup();
  }
}

function shouldRetryGeminiImageRequest(error) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const directCode =
    typeof error.code === "string" && error.code.trim() ? error.code.trim().toUpperCase() : "";
  const causeCode =
    typeof error.cause?.code === "string" && error.cause.code.trim()
      ? error.cause.code.trim().toUpperCase()
      : "";
  const message =
    typeof error.message === "string" ? error.message.toLowerCase() : "";
  const candidateCodes = new Set([directCode, causeCode]);

  if (
    candidateCodes.has("ECONNRESET") ||
    candidateCodes.has("ETIMEDOUT") ||
    candidateCodes.has("ECONNREFUSED") ||
    candidateCodes.has("UND_ERR_CONNECT_TIMEOUT")
  ) {
    return true;
  }

  return message.includes("fetch failed") || message.includes("network");
}

function normalizeTavilySource(result, index) {
  if (!result || typeof result !== "object") {
    return null;
  }

  const url = typeof result.url === "string" ? result.url.trim() : "";
  if (!url) {
    return null;
  }

  const title =
    typeof result.title === "string" && result.title.trim()
      ? result.title.trim()
      : deriveHostname(url) || `来源 ${index + 1}`;
  const rawContent =
    typeof result.raw_content === "string" && result.raw_content.trim()
      ? result.raw_content.trim()
      : typeof result.rawContent === "string" && result.rawContent.trim()
        ? result.rawContent.trim()
        : "";
  const content =
    typeof result.content === "string" && result.content.trim()
      ? result.content.trim()
      : "";
  const snippet = truncateSearchSnippet(rawContent || content, rawContent ? 1800 : 800);

  return {
    id: index + 1,
    title,
    url,
    domain: deriveHostname(url),
    faviconUrl:
      typeof result.favicon === "string" && result.favicon.trim()
        ? result.favicon.trim()
        : typeof result.favicon_url === "string" && result.favicon_url.trim()
          ? result.favicon_url.trim()
          : typeof result.faviconUrl === "string" && result.faviconUrl.trim()
            ? result.faviconUrl.trim()
            : "",
    snippet,
  };
}

function normalizeBaiduSearchSource(reference, index) {
  if (!reference || typeof reference !== "object") {
    return null;
  }

  const url = typeof reference.url === "string" ? reference.url.trim() : "";
  if (!url) {
    return null;
  }

  const title =
    typeof reference.title === "string" && reference.title.trim()
      ? reference.title.trim()
      : deriveHostname(url) || `来源 ${index + 1}`;
  const domain =
    typeof reference.website === "string" &&
    reference.website.trim() &&
    !/^(?:无|未知|none|null|n\/a|na|-|--)$/i.test(reference.website.trim())
      ? reference.website.trim()
      : deriveHostname(url);

  return {
    id: Number(reference.id) > 0 ? Number(reference.id) : index + 1,
    title,
    url,
    domain,
    faviconUrl:
      typeof reference.icon === "string" && reference.icon.trim()
        ? reference.icon.trim()
        : "",
    snippet: truncateSearchSnippet(reference.content || "", 1800),
  };
}

function mapBaiduSearchRecency(topic, query) {
  const normalizedTopic = String(topic || "").trim().toLowerCase();
  const normalizedQuery = String(query || "").toLowerCase();

  if (/(今天|今日|最近7天|本周|本月|today|this week|this month|breaking|latest)/i.test(normalizedQuery)) {
    return "month";
  }

  if (normalizedTopic === "news" || normalizedTopic === "finance") {
    return "year";
  }

  return "";
}

function deriveHostname(url) {
  try {
    return new URL(String(url || "")).hostname.replace(/^www\./i, "");
  } catch (error) {
    return "";
  }
}

function truncateSearchSnippet(text, limit) {
  const normalized = String(text || "").replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "";
  }

  const maxLength = Number.isFinite(Number(limit)) ? Math.max(80, Number(limit)) : 800;
  if (normalized.length <= maxLength) {
    return normalized;
  }

  const sliced = normalized.slice(0, maxLength);
  const lastBoundary = Math.max(
    sliced.lastIndexOf(". "),
    sliced.lastIndexOf("! "),
    sliced.lastIndexOf("? "),
    sliced.lastIndexOf("。"),
    sliced.lastIndexOf("！"),
    sliced.lastIndexOf("？"),
    sliced.lastIndexOf(" ")
  );

  return `${(lastBoundary > 120 ? sliced.slice(0, lastBoundary) : sliced).trim()}…`;
}

function createTimeoutAbortController(parentSignal, timeoutMs, message) {
  const controller = new AbortController();
  let timeoutId = null;
  let timedOut = false;

  const forwardAbort = () => {
    if (!controller.signal.aborted) {
      controller.abort(parentSignal?.reason);
    }
  };

  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort(parentSignal.reason);
    } else {
      parentSignal.addEventListener("abort", forwardAbort, { once: true });
    }
  }

  if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
    timeoutId = setTimeout(() => {
      timedOut = true;
      const timeoutError = new Error(message);
      timeoutError.name = "AbortError";
      controller.abort(timeoutError);
    }, timeoutMs);
  }

  return {
    signal: controller.signal,
    didTimeout() {
      return timedOut;
    },
    cleanup() {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      if (parentSignal && !parentSignal.aborted) {
        parentSignal.removeEventListener("abort", forwardAbort);
      }
    },
  };
}

function ensureReadableBody(response) {
  if (!response.body) {
    const error = new Error("上游模型没有返回可读取的数据流");
    error.statusCode = 502;
    throw error;
  }
}

async function readSseResponse(response, onEvent) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    buffer = buffer.replace(/\r\n/g, "\n");

    let boundaryIndex = buffer.indexOf("\n\n");
    while (boundaryIndex !== -1) {
      const rawEvent = buffer.slice(0, boundaryIndex).trim();
      buffer = buffer.slice(boundaryIndex + 2);
      boundaryIndex = buffer.indexOf("\n\n");

      if (!rawEvent) {
        continue;
      }

      const event = parseSseEvent(rawEvent);
      if (!event || event.dataText === "[DONE]") {
        continue;
      }

      await onEvent(event);
    }

    if (done) {
      break;
    }
  }

  const trailing = buffer.trim();
  if (trailing) {
    const event = parseSseEvent(trailing);
    if (event && event.dataText !== "[DONE]") {
      await onEvent(event);
    }
  }
}

function parseSseEvent(rawEvent) {
  const lines = String(rawEvent || "").split("\n");
  let eventName = "message";
  const dataLines = [];

  for (const line of lines) {
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
      continue;
    }

    if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }

  const dataText = dataLines.join("\n").trim();
  if (!dataText) {
    return null;
  }

  return {
    eventName,
    dataText,
    payload: tryParseJson(dataText),
  };
}

function toChatMessages(messages) {
  return (Array.isArray(messages) ? messages : [])
    .filter((message) => message && typeof message.content === "string")
    .map((message) => {
      const content = message.content;
      const attachments = normalizeMessageAttachments(message.attachments);
      const visualDirective = normalizeVisualDirective(message.visualDirective);
      return {
        role:
          typeof message.role === "string" && message.role.trim() ? message.role.trim() : "user",
        content,
        attachments,
        visualDirective,
        hasText: Boolean(content.trim()),
      };
    })
    .filter((message) => {
      if (message.role === "assistant" && !message.hasText) {
        return false;
      }
      return message.hasText || message.attachments.length > 0;
    });
}

function normalizeVisualDirective(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "graph" || normalized === "geometry" || normalized === "none") {
    return normalized;
  }
  return "";
}

function toResponsesInput(messages, rootDir) {
  return toChatMessages(messages).map((message) => {
    if (message.role === "assistant") {
      return {
        role: message.role,
        content: message.content,
      };
    }

    if (!message.attachments.length) {
      return {
        role: message.role,
        content: message.content,
      };
    }

    const content = [];
    if (message.hasText) {
      content.push({
        type: "input_text",
        text: message.content,
      });
    }

    message.attachments.forEach((attachment) => {
      content.push({
        type: "input_image",
        image_url: readAttachmentAsDataUrl(rootDir, attachment),
      });
    });

    return {
      role: message.role,
      content,
    };
  });
}

function toGeminiContents(messages, rootDir, baseUrl) {
  const useZetaCompatKeys = isZetaBaseUrl(baseUrl);
  return toChatMessages(messages).map((message) => {
    const parts = [];
    if (message.hasText) {
      parts.push({
        text: message.content,
      });
    }

    message.attachments.forEach((attachment) => {
      parts.push(buildGeminiImagePart(rootDir, attachment, useZetaCompatKeys));
    });

    return {
      role: message.role === "assistant" ? "model" : "user",
      parts,
    };
  }).filter((message) => Array.isArray(message.parts) && message.parts.length > 0);
}

function normalizeMessageAttachments(attachments) {
  if (!Array.isArray(attachments)) {
    return [];
  }

  return attachments
    .filter(
      (attachment) =>
        attachment &&
        attachment.kind === "image" &&
        typeof attachment.storagePath === "string" &&
        attachment.storagePath.trim()
    )
    .map((attachment) => ({
      kind: "image",
      mimeType:
        typeof attachment.mimeType === "string" && attachment.mimeType.trim()
          ? attachment.mimeType.trim()
          : "image/png",
      storagePath: attachment.storagePath.trim(),
    }));
}

function readAttachmentFile(rootDir, attachment) {
  const uploadsDir = path.join(rootDir, "data", "uploads");
  const relativePath = String(attachment.storagePath || "").replace(/^[/\\]+/, "");
  const absolutePath = path.resolve(uploadsDir, relativePath);

  if (!absolutePath.startsWith(uploadsDir)) {
    throw new Error("附件路径无效，无法读取图片内容");
  }

  return fs.readFileSync(absolutePath);
}

function readAttachmentAsBase64(rootDir, attachment) {
  return readAttachmentFile(rootDir, attachment).toString("base64");
}

function readAttachmentAsDataUrl(rootDir, attachment) {
  return `data:${attachment.mimeType};base64,${readAttachmentAsBase64(rootDir, attachment)}`;
}

function isZetaBaseUrl(baseUrl) {
  try {
    const parsed = new URL(String(baseUrl || ""));
    return /(^|\.)zetatechs\.com$/i.test(parsed.hostname);
  } catch (error) {
    return /zetatechs\.com/i.test(String(baseUrl || ""));
  }
}

function buildGeminiImagePart(rootDir, attachment, useZetaCompatKeys) {
  const data = readAttachmentAsBase64(rootDir, attachment);
  if (useZetaCompatKeys) {
    return {
      inline_data: {
        mime_type: attachment.mimeType,
        data,
      },
    };
  }

  return {
    inlineData: {
      mimeType: attachment.mimeType,
      data,
    },
  };
}

function extractChatDelta(parsed) {
  const choice = parsed?.choices?.[0];
  const delta = choice?.delta;

  if (typeof delta?.content === "string") {
    return delta.content;
  }

  if (Array.isArray(delta?.content)) {
    return delta.content
      .map((item) => {
        if (typeof item === "string") return item;
        if (typeof item?.text === "string") return item.text;
        return "";
      })
      .join("");
  }

  if (typeof choice?.message?.content === "string") {
    return choice.message.content;
  }

  if (Array.isArray(choice?.message?.content)) {
    return choice.message.content
      .map((item) => {
        if (typeof item === "string") return item;
        if (typeof item?.text === "string") return item.text;
        return "";
      })
      .join("");
  }

  return "";
}

function extractChatReasoningDelta(parsed) {
  const choice = parsed?.choices?.[0];
  const delta = choice?.delta;

  if (typeof delta?.reasoning_content === "string") {
    return delta.reasoning_content;
  }

  if (typeof choice?.message?.reasoning_content === "string") {
    return choice.message.reasoning_content;
  }

  return "";
}

function extractResponsesModelId(parsed) {
  const candidates = [
    parsed?.model,
    parsed?.response?.model,
    parsed?.response?.output?.[0]?.model,
  ];

  const nextModelId = candidates.find((value) => typeof value === "string" && value.trim());
  return nextModelId ? nextModelId.trim() : "";
}

function extractResponsesOutputTextDelta(eventName, parsed) {
  if (!/output_text\.delta$/i.test(eventName)) {
    return "";
  }

  if (typeof parsed?.delta === "string") {
    return parsed.delta;
  }

  if (typeof parsed?.text === "string") {
    return parsed.text;
  }

  return "";
}

function extractResponsesReasoningSummaryDelta(eventName, parsed) {
  if (!/reasoning/i.test(eventName) || !/summary/i.test(eventName)) {
    return "";
  }

  const directText =
    (typeof parsed?.delta === "string" && parsed.delta) ||
    (typeof parsed?.text === "string" && parsed.text) ||
    "";

  if (directText) {
    return directText;
  }

  return extractTextFromUnknown(parsed?.summary || parsed?.part || parsed?.item || parsed);
}

function extractResponsesCompletedSummary(eventName, parsed) {
  if (!/response\.completed$/i.test(eventName)) {
    return "";
  }

  const response = parsed?.response || parsed;
  const outputItems = Array.isArray(response?.output) ? response.output : [];
  const summaries = [];

  outputItems.forEach((item) => {
    if (item?.type !== "reasoning") {
      return;
    }

    if (Array.isArray(item.summary)) {
      item.summary.forEach((summaryPart) => {
        const text = extractTextFromUnknown(summaryPart);
        if (text) {
          summaries.push(text);
        }
      });
      return;
    }

    const summaryText = extractTextFromUnknown(item.summary);
    if (summaryText) {
      summaries.push(summaryText);
    }
  });

  return summaries.join("").trim();
}

function extractResponsesCompletedText(eventName, parsed) {
  if (!/response\.completed$/i.test(eventName)) {
    return "";
  }

  const response = parsed?.response || parsed;
  const outputItems = Array.isArray(response?.output) ? response.output : [];
  const chunks = [];

  outputItems.forEach((item) => {
    if (item?.type !== "message") {
      return;
    }

    const contentItems = Array.isArray(item.content) ? item.content : [];
    contentItems.forEach((contentItem) => {
      const text = extractTextFromUnknown(contentItem);
      if (text) {
        chunks.push(text);
      }
    });
  });

  return chunks.join("");
}

function hasGeminiThought(parsed) {
  const parts = parsed?.candidates?.[0]?.content?.parts;
  return Array.isArray(parts) && parts.some((part) => part?.thought === true);
}

function extractGeminiThoughtText(parsed) {
  const parts = parsed?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) {
    return "";
  }

  return parts
    .filter((part) => part && part.thought === true)
    .map((part) => (typeof part.text === "string" ? part.text : ""))
    .join("");
}

function extractGeminiVisibleText(parsed) {
  const parts = parsed?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) {
    return "";
  }

  return parts
    .filter((part) => part && part.thought !== true)
    .map((part) => (typeof part.text === "string" ? part.text : ""))
    .join("");
}

function extractGeminiImageResult(parsed) {
  const parts = parsed?.candidates?.[0]?.content?.parts;
  const safeParts = Array.isArray(parts) ? parts : [];
  const images = [];

  safeParts.forEach((part) => {
    const imagePart = extractGeminiImagePartFromResponse(part, images.length);
    if (imagePart) {
      images.push(imagePart);
    }
  });

  return {
    content: extractGeminiVisibleText(parsed).trim(),
    images,
    modelId:
      (typeof parsed?.modelVersion === "string" && parsed.modelVersion.trim()) ||
      IMAGE_GENERATION_MODEL_ID,
  };
}

function extractGeminiImagePartFromResponse(part, index) {
  if (!part || typeof part !== "object") {
    return null;
  }

  const inlineData = part.inlineData || part.inline_data || null;
  if (!inlineData || typeof inlineData !== "object") {
    return null;
  }

  const mimeType =
    (typeof inlineData.mimeType === "string" && inlineData.mimeType.trim()) ||
    (typeof inlineData.mime_type === "string" && inlineData.mime_type.trim()) ||
    "image/png";
  const data =
    (typeof inlineData.data === "string" && inlineData.data.trim()) ||
    (typeof inlineData.base64 === "string" && inlineData.base64.trim()) ||
    "";

  if (!data) {
    return null;
  }

  return {
    name: `nano-banana-${index + 1}`,
    mimeType,
    data,
  };
}

function extractTextFromUnknown(value) {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(extractTextFromUnknown).join("");
  }

  if (typeof value.text === "string") {
    return value.text;
  }

  if (typeof value.summary_text === "string") {
    return value.summary_text;
  }

  if (typeof value.content === "string") {
    return value.content;
  }

  if (Array.isArray(value.content)) {
    return value.content.map(extractTextFromUnknown).join("");
  }

  return "";
}

function diffText(previous, next) {
  if (!next) {
    return "";
  }

  if (!previous) {
    return next;
  }

  if (next.startsWith(previous)) {
    return next.slice(previous.length);
  }

  return next === previous ? "" : next;
}

function distillReasoningText(rawText) {
  const normalized = String(rawText || "")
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

async function emitEvent(onEvent, payload) {
  if (typeof onEvent === "function") {
    await onEvent(payload);
  }
}

async function createProviderError(response) {
  const fallbackMessage = "上游模型调用失败，请稍后重试";
  let message = fallbackMessage;

  try {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const payload = await response.json();
      message =
        payload?.error?.message ||
        payload?.error ||
        payload?.message ||
        payload?.detail ||
        fallbackMessage;
    } else {
      const text = await response.text();
      if (text && text.trim()) {
        message = text.trim();
      }
    }
  } catch (error) {
    message = fallbackMessage;
  }

  if (/gemini/i.test(message) && (/无可用渠道/i.test(message) || /渠道/i.test(message))) {
    message += "。请先到 Zeta 后台把当前令牌分组切到 official；如需单独分流，再额外配置 ZETATECHS_GEMINI_API_KEY。";
  }

  const providerError = new Error(message);
  providerError.statusCode = response.status || 502;
  providerError.expose = true;
  return providerError;
}

function tryParseJson(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

module.exports = {
  createAiService,
  distillReasoningText,
  IMAGE_GENERATION_MODEL_ID,
  IMAGE_GENERATION_MODEL_LABEL,
};
