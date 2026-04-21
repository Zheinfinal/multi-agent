"use strict";

const MODEL_CATALOG = [
  {
    id: "gpt-5.4-2026-03-05",
    label: "GPT-5.4",
    description: "高质量复杂问答与结构化输出。",
    provider: "zetatechs",
    capabilities: {
      imageInput: true,
      videoInput: false,
    },
  },
  {
    id: "gemini-3.1-pro-preview",
    label: "Gemini 3.1 Pro",
    description: "Google Gemini 系列模型，适合长文理解与多轮推理。",
    provider: "zetatechs",
    upstreamModelIds: ["gemini-3.1-pro-preview", "gemini.3.1-pro-preview"],
    capabilities: {
      imageInput: true,
      videoInput: false,
    },
  },
  {
    id: "deepseek-chat",
    label: "DeepSeek Chat",
    description: "DeepSeek 官方通用对话模型，响应自然稳定。",
    provider: "deepseek",
    capabilities: {
      imageInput: false,
      videoInput: false,
    },
  },
  {
    id: "deepseek-reasoner",
    label: "DeepSeek Reasoner",
    description: "DeepSeek 思考模式模型，更适合复杂推理与多步分析。",
    provider: "deepseek",
    capabilities: {
      imageInput: false,
      videoInput: false,
    },
  },
];

const DEFAULT_MODEL_ID = MODEL_CATALOG[0].id;

const LEGACY_MODEL_ALIASES = {
  "gpt-4.1": "gpt-5.4-2026-03-05",
  "gemini-2.0": "gemini-3.1-pro-preview",
  "claude-3.7": "deepseek-chat",
  "gemini.3.1-pro-preview": "gemini-3.1-pro-preview",
  "gpt-5.4-pro-2026-03-05": "gpt-5.4-2026-03-05",
  "gemini-3.1-pro-preview-customtools": "gemini-3.1-pro-preview",
};

function getModelById(modelId) {
  return MODEL_CATALOG.find((model) => model.id === modelId) || null;
}

module.exports = {
  MODEL_CATALOG,
  DEFAULT_MODEL_ID,
  LEGACY_MODEL_ALIASES,
  getModelById,
};
