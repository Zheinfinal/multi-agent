"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ROOT_DIR = path.join(__dirname, "..");
const SERVER_FILE = path.join(ROOT_DIR, "server.js");
const ACTIVE_IMPORTS = [
  "./backend/backend/database",
  "./backend/backend/document-parser",
  "./backend/backend/ai-service",
  "./backend/backend/models",
];
const REQUIRED_STORE_METHODS = [
  "findAttachmentById",
  "findStagedAttachmentById",
  "saveStagedAttachment",
  "deleteStagedAttachmentById",
  "purgeExpiredStagedAttachments",
];

function loadModule(relativePath) {
  return require(path.join(ROOT_DIR, relativePath));
}

function assertServerUsesActiveBackend() {
  const source = fs.readFileSync(SERVER_FILE, "utf8");
  for (const requestPath of ACTIVE_IMPORTS) {
    assert.ok(
      source.includes(`require("${requestPath}")`) || source.includes(`require('${requestPath}')`),
      `server.js must import ${requestPath}`
    );
  }
}

function assertModuleExports() {
  const modules = [
    ["backend/backend/ai-service", ["createAiService", "distillReasoningText"]],
    ["backend/backend/document-parser", ["extractDocumentText"]],
    ["backend/backend/models", ["MODEL_CATALOG", "getModelById"]],
    ["backend/backend/mock-chat", ["SEED_CONVERSATIONS", "buildPreviewTitle"]],
  ];

  for (const [modulePath, requiredKeys] of modules) {
    const loaded = loadModule(modulePath);
    for (const key of requiredKeys) {
      assert.ok(
        Object.prototype.hasOwnProperty.call(loaded, key),
        `${modulePath} is missing export ${key}`
      );
    }
  }
}

function withTempDatabaseFile(callback) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-workbench-runtime-"));
  const databaseFile = path.join(tempDir, "runtime-check.sqlite");
  try {
    return callback(databaseFile);
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (error) {
      if (error?.code !== "EPERM" && error?.code !== "EBUSY") {
        throw error;
      }
    }
  }
}

function assertDatabaseSurface() {
  withTempDatabaseFile((databaseFile) => {
    const output = execFileSync(
      process.execPath,
      [
        "-e",
        `
          const { createDatabase } = require(${JSON.stringify(
            path.join(ROOT_DIR, "backend", "backend", "database")
          )});
          const store = createDatabase(process.argv[1]);
          const conversation = store.createConversation({ modelId: "gpt-5.4-2026-03-05" });
          const planMutation = store.prepareStreamMutation(conversation.id, {
            input: "请先给出解题规划",
            composerMode: "problem",
            attachments: [],
          });
          store.completeAssistantMessage(conversation.id, planMutation.assistantMessageId, {
            content: "这是规划",
            modelId: planMutation.modelId,
            thinkingSummary: "",
            attachments: [],
            sources: [],
            searchStatus: null,
          });

          const blueprintMutation = store.prepareStreamMutation(conversation.id, {
            mode: "continue-problem-plan",
            targetMessageId: planMutation.assistantMessageId,
            attachments: [],
          });
          store.completeAssistantMessage(conversation.id, blueprintMutation.assistantMessageId, {
            content: "这是蓝图",
            modelId: blueprintMutation.modelId,
            thinkingSummary: "",
            attachments: [],
            sources: [],
            searchStatus: null,
          });

          const answerMutation = store.prepareStreamMutation(conversation.id, {
            mode: "continue-problem-blueprint",
            targetMessageId: blueprintMutation.assistantMessageId,
            attachments: [],
          });

          const detail = store.getConversationDetail(conversation.id);
          const messages = detail.messages.map((message) => ({
            id: message.id,
            role: message.role,
            kind: message.messageKind,
            status: message.status,
          }));

          process.stdout.write(
            JSON.stringify({
              storeKeys: Object.keys(store).sort(),
              planMessageKind:
                messages.find((message) => message.id === planMutation.assistantMessageId)?.kind || "",
              blueprintMessageKind:
                messages.find((message) => message.id === blueprintMutation.assistantMessageId)?.kind || "",
              answerMessageKind:
                messages.find((message) => message.id === answerMutation.assistantMessageId)?.kind || "",
            })
          );
        `,
        databaseFile,
      ],
      { encoding: "utf8" }
    );
    const result = JSON.parse(output);
    const storeKeys = result.storeKeys;
    for (const methodName of REQUIRED_STORE_METHODS) {
      assert.ok(storeKeys.includes(methodName), `database store is missing method ${methodName}`);
    }
    assert.equal(result.planMessageKind, "problem_plan", "plan step must persist as problem_plan");
    assert.equal(
      result.blueprintMessageKind,
      "problem_blueprint",
      "blueprint step must persist as problem_blueprint"
    );
    assert.equal(result.answerMessageKind, "standard", "answer continuation must persist as standard");
  });
}

function main() {
  assertServerUsesActiveBackend();
  assertModuleExports();
  assertDatabaseSurface();
  process.stdout.write("Runtime surface OK\n");
}

main();
