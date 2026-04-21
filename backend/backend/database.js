"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const { SEED_CONVERSATIONS, buildPreviewTitle } = require("./mock-chat");
const {
  MODEL_CATALOG,
  DEFAULT_MODEL_ID,
  LEGACY_MODEL_ALIASES,
} = require("./models");
const { distillReasoningText } = require("./ai-service");

function createId(prefix) {
  return `${prefix}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
}

function createDatabase(databaseFile) {
  fs.mkdirSync(path.dirname(databaseFile), { recursive: true });
  const uploadsDir = path.join(path.dirname(databaseFile), "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });

  const db = new DatabaseSync(databaseFile);

  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      model_id TEXT NOT NULL,
      folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL,
      is_favorited INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      model_id TEXT NOT NULL DEFAULT '',
      composer_mode TEXT NOT NULL DEFAULT 'chat',
      message_kind TEXT NOT NULL DEFAULT 'standard',
      thinking_summary TEXT NOT NULL DEFAULT '',
      attachments_json TEXT NOT NULL DEFAULT '[]',
      sources_json TEXT NOT NULL DEFAULT '[]',
      search_status_json TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'done',
      error TEXT NOT NULL DEFAULT '',
      stopped INTEGER NOT NULL DEFAULT 0,
      sequence INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_messages_conversation_sequence
      ON messages(conversation_id, sequence);

    CREATE TABLE IF NOT EXISTS conversation_tags (
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (conversation_id, tag_id)
    );

    CREATE INDEX IF NOT EXISTS idx_conversation_tags_conversation
      ON conversation_tags(conversation_id);

    CREATE INDEX IF NOT EXISTS idx_conversation_tags_tag
      ON conversation_tags(tag_id);

    CREATE UNIQUE INDEX IF NOT EXISTS idx_folders_name_nocase
      ON folders(name COLLATE NOCASE);

    CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_name_nocase
      ON tags(name COLLATE NOCASE);

    CREATE TABLE IF NOT EXISTS attachment_index (
      attachment_id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      attachment_json TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_attachment_index_conversation
      ON attachment_index(conversation_id);

    CREATE TABLE IF NOT EXISTS staged_attachments (
      attachment_id TEXT PRIMARY KEY,
      attachment_json TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_staged_attachments_expires_at
      ON staged_attachments(expires_at);
  `);

  ensureMessageSchema(db);
  ensureOrganizationSchema(db);
  ensureAttachmentSchema(db);
  seedIfNeeded(db);
  normalizeStoredModelIds(db);

  return {
    getOrganizationSnapshot: () => getOrganizationSnapshot(db),
    listConversationSummaries: () => listConversationSummaries(db),
    getConversationDetail: (conversationId) => getConversationDetail(db, conversationId),
    findAttachmentById: (attachmentId) => findAttachmentById(db, attachmentId),
    findStagedAttachmentById: (attachmentId) => findStagedAttachmentById(db, attachmentId),
    saveStagedAttachment: (attachment, options) => saveStagedAttachment(db, attachment, options),
    deleteStagedAttachmentById: (attachmentId) => deleteStagedAttachmentById(db, attachmentId),
    purgeExpiredStagedAttachments: (now) => purgeExpiredStagedAttachments(db, now),
    createConversation: (payload) => createConversation(db, payload),
    updateConversation: (conversationId, payload) => updateConversation(db, conversationId, payload),
    createFolder: (payload) => createFolder(db, payload),
    updateFolder: (folderId, payload) => updateFolder(db, folderId, payload),
    deleteFolder: (folderId) => deleteFolder(db, folderId),
    createTag: (payload) => createTag(db, payload),
    updateTag: (tagId, payload) => updateTag(db, tagId, payload),
    deleteTag: (tagId) => deleteTag(db, tagId),
    deleteConversation: (conversationId) => deleteConversation(db, uploadsDir, conversationId),
    replaceAssistantMessageContent: (conversationId, messageId, payload) =>
      replaceAssistantMessageContent(db, conversationId, messageId, payload),
    prepareStreamMutation: (conversationId, payload) =>
      prepareStreamMutation(db, uploadsDir, conversationId, payload),
    completeAssistantMessage: (conversationId, assistantMessageId, payload) =>
      completeAssistantMessage(db, conversationId, assistantMessageId, payload),
    markAssistantErrored: (conversationId, assistantMessageId, payload) =>
      markAssistantErrored(db, conversationId, assistantMessageId, payload),
    markAssistantStopped: (conversationId, assistantMessageId, payload) =>
      markAssistantStopped(db, conversationId, assistantMessageId, payload),
  };
}

function ensureMessageSchema(db) {
  const columns = db.prepare("PRAGMA table_info(messages)").all();
  const columnNames = new Set(columns.map((column) => column.name));

  if (!columnNames.has("thinking_summary")) {
    db.exec("ALTER TABLE messages ADD COLUMN thinking_summary TEXT NOT NULL DEFAULT ''");
  }

  if (!columnNames.has("attachments_json")) {
    db.exec("ALTER TABLE messages ADD COLUMN attachments_json TEXT NOT NULL DEFAULT '[]'");
  }

  if (!columnNames.has("sources_json")) {
    db.exec("ALTER TABLE messages ADD COLUMN sources_json TEXT NOT NULL DEFAULT '[]'");
  }

  if (!columnNames.has("search_status_json")) {
    db.exec("ALTER TABLE messages ADD COLUMN search_status_json TEXT NOT NULL DEFAULT ''");
  }

  if (!columnNames.has("composer_mode")) {
    db.exec("ALTER TABLE messages ADD COLUMN composer_mode TEXT NOT NULL DEFAULT 'chat'");
  }

  if (!columnNames.has("message_kind")) {
    db.exec("ALTER TABLE messages ADD COLUMN message_kind TEXT NOT NULL DEFAULT 'standard'");
  }

  db.exec(`
    UPDATE messages
    SET composer_mode = 'chat'
    WHERE composer_mode IS NULL OR TRIM(composer_mode) = '';

    UPDATE messages
    SET message_kind = 'standard'
    WHERE message_kind IS NULL
      OR TRIM(message_kind) = ''
      OR LOWER(TRIM(message_kind)) NOT IN ('standard', 'problem_plan', 'problem_blueprint');

    UPDATE messages
    SET thinking_summary = ''
    WHERE thinking_summary IS NULL;

    UPDATE messages
    SET attachments_json = '[]'
    WHERE attachments_json IS NULL OR TRIM(attachments_json) = '';

    UPDATE messages
    SET sources_json = '[]'
    WHERE sources_json IS NULL OR TRIM(sources_json) = '';

    UPDATE messages
    SET search_status_json = ''
    WHERE search_status_json IS NULL;
  `);

  const rows = db
    .prepare(
      `SELECT id, thinking_summary
       FROM messages
       WHERE COALESCE(TRIM(thinking_summary), '') <> ''`
    )
    .all();
  const updateThinkingSummary = db.prepare(
    "UPDATE messages SET thinking_summary = ? WHERE id = ?"
  );

  for (const row of rows) {
    const nextThinkingSummary = sanitizeStoredThinkingSummary(row.thinking_summary);
    if (nextThinkingSummary !== (row.thinking_summary || "")) {
      updateThinkingSummary.run(nextThinkingSummary, row.id);
    }
  }
}

function ensureOrganizationSchema(db) {
  const conversationColumns = db.prepare("PRAGMA table_info(conversations)").all();
  const conversationColumnNames = new Set(conversationColumns.map((column) => column.name));

  if (!conversationColumnNames.has("folder_id")) {
    db.exec("ALTER TABLE conversations ADD COLUMN folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL");
  }

  db.exec(`
    UPDATE conversations
    SET folder_id = NULL
    WHERE folder_id IS NOT NULL AND TRIM(folder_id) = '';
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_conversations_folder_id
      ON conversations(folder_id);
  `);
}

function ensureAttachmentSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS attachment_index (
      attachment_id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      attachment_json TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_attachment_index_conversation
      ON attachment_index(conversation_id);

    CREATE TABLE IF NOT EXISTS staged_attachments (
      attachment_id TEXT PRIMARY KEY,
      attachment_json TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_staged_attachments_expires_at
      ON staged_attachments(expires_at);
  `);

  rebuildAttachmentIndex(db);
}

function seedIfNeeded(db) {
  const row = db.prepare("SELECT COUNT(*) AS count FROM conversations").get();
  if (row.count > 0) {
    return;
  }

  withTransaction(db, () => {
    const insertConversation = db.prepare(`
      INSERT INTO conversations (id, title, model_id, is_favorited, updated_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insertMessage = db.prepare(`
      INSERT INTO messages (
        id,
        conversation_id,
        role,
        content,
        model_id,
        message_kind,
        thinking_summary,
        attachments_json,
        status,
        error,
        stopped,
        sequence,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const conversation of SEED_CONVERSATIONS) {
      insertConversation.run(
        conversation.id,
        conversation.title,
        resolveModelId(conversation.modelId),
        conversation.isFavorited ? 1 : 0,
        conversation.updatedAt,
        conversation.createdAt || conversation.updatedAt
      );

      conversation.messages.forEach((message, index) => {
        insertMessage.run(
          message.id || createId(`msg-${message.role}`),
          conversation.id,
          message.role,
          message.content || "",
          message.role === "assistant" ? resolveModelId(message.modelId) : message.modelId || "",
          normalizeMessageKind(message.messageKind),
          message.thinkingSummary || "",
          "[]",
          message.status || "done",
          message.error || "",
          message.stopped ? 1 : 0,
          index + 1,
          message.createdAt || conversation.updatedAt
        );
      });
    }
  });
}

function normalizeStoredModelIds(db) {
  const allowedIds = MODEL_CATALOG.map((model) => model.id);
  const quotedAllowedIds = allowedIds.map((id) => `'${id.replace(/'/g, "''")}'`).join(", ");

  withTransaction(db, () => {
    Object.entries(LEGACY_MODEL_ALIASES).forEach(([legacyId, nextId]) => {
      db.prepare("UPDATE conversations SET model_id = ? WHERE model_id = ?").run(nextId, legacyId);
      db.prepare("UPDATE messages SET model_id = ? WHERE model_id = ?").run(nextId, legacyId);
    });

    db.prepare("UPDATE conversations SET model_id = ? WHERE COALESCE(TRIM(model_id), '') = ''").run(
      DEFAULT_MODEL_ID
    );

    db.exec(`
      UPDATE conversations
      SET model_id = '${DEFAULT_MODEL_ID}'
      WHERE model_id NOT IN (${quotedAllowedIds});

      UPDATE messages
      SET model_id = '${DEFAULT_MODEL_ID}'
      WHERE role = 'assistant'
        AND COALESCE(TRIM(model_id), '') <> ''
        AND model_id NOT IN (${quotedAllowedIds});
    `);
  });
}

function withTransaction(db, callback) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = callback();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function createPublicError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.expose = true;
  return error;
}

function resolveModelId(modelId) {
  if (typeof modelId !== "string" || !modelId.trim()) {
    return DEFAULT_MODEL_ID;
  }

  const trimmed = modelId.trim();
  return LEGACY_MODEL_ALIASES[trimmed] || trimmed;
}

function normalizeOrganizationName(value, label) {
  const normalized = typeof value === "string" ? value.trim() : "";
  if (!normalized) {
    throw createPublicError(`${label}名称不能为空`);
  }
  return normalized;
}

function isConstraintError(error) {
  return (
    error?.errcode === 2067 ||
    error?.errcode === 1555 ||
    String(error?.code || "").includes("SQLITE") ||
    String(error?.message || "").includes("constraint failed")
  );
}

function normalizeConversationRow(row) {
  return {
    id: row.id,
    title: row.title,
    modelId: row.model_id,
    folderId: row.folder_id || null,
    folderName: row.folder_name || "",
    isFavorited: Boolean(row.is_favorited),
    updatedAt: row.updated_at,
    createdAt: row.created_at,
  };
}

function normalizeFolderRow(row) {
  return {
    id: row.id,
    name: row.name,
    updatedAt: row.updated_at,
    createdAt: row.created_at,
  };
}

function normalizeTagRow(row) {
  return {
    id: row.id,
    name: row.name,
    updatedAt: row.updated_at,
    createdAt: row.created_at,
  };
}

function normalizeComposerMode(value) {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (normalized === "image" || normalized === "problem") {
    return normalized;
  }
  return "chat";
}

function normalizePersistedAttachment(attachment) {
  if (!attachment || typeof attachment !== "object") {
    return null;
  }

  const kind = typeof attachment.kind === "string" ? attachment.kind.trim().toLowerCase() : "";
  const id = typeof attachment.id === "string" ? attachment.id.trim() : "";
  const storagePath = typeof attachment.storagePath === "string" ? attachment.storagePath.trim() : "";
  const url = typeof attachment.url === "string" ? attachment.url.trim() : "";

  if (!id || !storagePath || !url) {
    return null;
  }

  if (kind === "image") {
    return {
      id,
      kind: "image",
      name: typeof attachment.name === "string" ? attachment.name : "image",
      mimeType:
        typeof attachment.mimeType === "string" && attachment.mimeType.trim()
          ? attachment.mimeType.trim()
          : "image/png",
      sizeBytes: Number.isFinite(Number(attachment.sizeBytes))
        ? Math.max(0, Number(attachment.sizeBytes))
        : 0,
      width: Number.isFinite(Number(attachment.width)) ? Math.max(0, Number(attachment.width)) : 0,
      height: Number.isFinite(Number(attachment.height))
        ? Math.max(0, Number(attachment.height))
        : 0,
      url,
      storagePath,
      createdAt:
        typeof attachment.createdAt === "string" && attachment.createdAt.trim()
          ? attachment.createdAt.trim()
          : new Date().toISOString(),
    };
  }

  if (kind !== "document") {
    return null;
  }

  const textStoragePath =
    typeof attachment.textStoragePath === "string" && attachment.textStoragePath.trim()
      ? attachment.textStoragePath.trim()
      : "";

  if (!textStoragePath) {
    return null;
  }

  return {
    id,
    kind: "document",
    name: typeof attachment.name === "string" ? attachment.name : "document",
    mimeType:
      typeof attachment.mimeType === "string" && attachment.mimeType.trim()
        ? attachment.mimeType.trim()
        : "application/octet-stream",
    sizeBytes: Number.isFinite(Number(attachment.sizeBytes))
      ? Math.max(0, Number(attachment.sizeBytes))
      : 0,
    url,
    storagePath,
    textStoragePath,
    textPreview:
      typeof attachment.textPreview === "string" && attachment.textPreview.trim()
        ? attachment.textPreview.trim()
        : "",
    createdAt:
      typeof attachment.createdAt === "string" && attachment.createdAt.trim()
        ? attachment.createdAt.trim()
        : new Date().toISOString(),
  };
}

function parseAttachmentsJson(rawValue) {
  if (typeof rawValue !== "string" || !rawValue.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((attachment) => normalizePersistedAttachment(attachment))
      .filter(Boolean);
  } catch (error) {
    return [];
  }
}

function serializeAttachments(attachments) {
  return JSON.stringify(
    Array.isArray(attachments)
      ? attachments
          .map((attachment) => normalizePersistedAttachment(attachment))
          .filter(Boolean)
      : []
  );
}

function parseAttachmentJson(rawValue) {
  if (typeof rawValue !== "string" || !rawValue.trim()) {
    return null;
  }

  try {
    return normalizePersistedAttachment(JSON.parse(rawValue));
  } catch (error) {
    return null;
  }
}

function serializeAttachment(attachment) {
  const normalized = normalizePersistedAttachment(attachment);
  return normalized ? JSON.stringify(normalized) : "";
}

function syncMessageAttachmentIndex(db, conversationId, messageId, attachments) {
  const normalizedConversationId = String(conversationId || "").trim();
  const normalizedMessageId = String(messageId || "").trim();
  if (!normalizedConversationId || !normalizedMessageId) {
    return;
  }

  const normalizedAttachments = Array.isArray(attachments)
    ? attachments.map((attachment) => normalizePersistedAttachment(attachment)).filter(Boolean)
    : [];

  db.prepare("DELETE FROM attachment_index WHERE message_id = ?").run(normalizedMessageId);
  if (!normalizedAttachments.length) {
    return;
  }

  const insert = db.prepare(`
    INSERT INTO attachment_index (attachment_id, message_id, conversation_id, attachment_json)
    VALUES (?, ?, ?, ?)
  `);

  normalizedAttachments.forEach((attachment) => {
    insert.run(
      attachment.id,
      normalizedMessageId,
      normalizedConversationId,
      JSON.stringify(attachment)
    );
  });
}

function rebuildAttachmentIndex(db) {
  const rows = db
    .prepare(
      `SELECT id, conversation_id, attachments_json
       FROM messages
       WHERE attachments_json IS NOT NULL
         AND TRIM(attachments_json) <> ''
         AND attachments_json <> '[]'`
    )
    .all();

  withTransaction(db, () => {
    db.prepare("DELETE FROM attachment_index").run();
    rows.forEach((row) => {
      syncMessageAttachmentIndex(
        db,
        row.conversation_id,
        row.id,
        parseAttachmentsJson(row.attachments_json)
      );
    });
  });
}

function deriveDomainFromUrl(url) {
  try {
    return new URL(String(url || "")).hostname.replace(/^www\./i, "");
  } catch (error) {
    return "";
  }
}

function normalizePersistedSource(source) {
  if (!source || typeof source !== "object") {
    return null;
  }

  const id = Number(source.id);
  const url = typeof source.url === "string" ? source.url.trim() : "";
  const title = typeof source.title === "string" ? source.title.trim() : "";
  if (!Number.isFinite(id) || id <= 0 || !url || !title) {
    return null;
  }

  const domain =
    typeof source.domain === "string" && source.domain.trim()
      ? source.domain.trim()
      : deriveDomainFromUrl(url);

  return {
    id,
    title,
    url,
    domain,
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

function parseSourcesJson(rawValue) {
  if (typeof rawValue !== "string" || !rawValue.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((source) => normalizePersistedSource(source)).filter(Boolean);
  } catch (error) {
    return [];
  }
}

function serializeSources(sources) {
  return JSON.stringify(
    Array.isArray(sources)
      ? sources.map((source) => normalizePersistedSource(source)).filter(Boolean)
      : []
  );
}

function normalizePersistedSearchStatus(searchStatus) {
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

function parseSearchStatusJson(rawValue) {
  if (typeof rawValue !== "string" || !rawValue.trim()) {
    return null;
  }

  try {
    return normalizePersistedSearchStatus(JSON.parse(rawValue));
  } catch (error) {
    return null;
  }
}

function serializeSearchStatus(searchStatus) {
  const normalized = normalizePersistedSearchStatus(searchStatus);
  return normalized ? JSON.stringify(normalized) : "";
}

function normalizeMessageRow(row) {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role,
    content: row.content,
    modelId: row.model_id,
    composerMode: normalizeComposerMode(row.composer_mode),
    messageKind: normalizeMessageKind(row.message_kind),
    thinkingSummary: sanitizeStoredThinkingSummary(row.thinking_summary),
    attachments: parseAttachmentsJson(row.attachments_json),
    sources: parseSourcesJson(row.sources_json),
    searchStatus: parseSearchStatusJson(row.search_status_json),
    status: row.status,
    error: row.error,
    stopped: Boolean(row.stopped),
    createdAt: row.created_at,
  };
}

function sanitizeStoredThinkingSummary(value) {
  return distillReasoningText(value || "");
}

function normalizeMessageKind(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "problem_plan" || normalized === "problem_blueprint") {
    return normalized;
  }
  return "standard";
}

function stripVisualizationBlocks(text) {
  return String(text || "")
    .replace(/```(?:graph|geometry)(?:[\s_-]+json)?\s*[\s\S]*?```/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function getImageAttachmentCount(attachments) {
  return (attachments || []).filter((attachment) => attachment.kind === "image").length;
}

function getDocumentAttachmentCount(attachments) {
  return (attachments || []).filter((attachment) => attachment.kind === "document").length;
}

function buildAttachmentPreview(attachments) {
  const imageCount = getImageAttachmentCount(attachments);
  const documentCount = getDocumentAttachmentCount(attachments);
  if (!imageCount && !documentCount) {
    return "";
  }

  return imageCount === 1 ? "[图片]" : `[图片 x${imageCount}]`;
}

function buildConversationTitle(input, attachments) {
  const fallback = buildAttachmentPreview(attachments);
  if (fallback) {
    const preview = buildPreviewTitle(input);
    return preview && preview !== "新对话" ? preview : "图片消息";
  }

  return buildPreviewTitle(input);
}

function buildMessagePreview(content, attachments) {
  const textPreview = stripVisualizationBlocks(String(content || "").replace(/\s+/g, " ").trim());
  if (textPreview) {
    return textPreview;
  }

  return buildAttachmentPreview(attachments);
}

function buildAttachmentPreview(attachments) {
  const imageCount = getImageAttachmentCount(attachments);
  const documentCount = getDocumentAttachmentCount(attachments);
  if (!imageCount && !documentCount) {
    return "";
  }

  const parts = [];
  if (imageCount) {
    parts.push(imageCount === 1 ? "图片" : `图片 x${imageCount}`);
  }
  if (documentCount) {
    parts.push(documentCount === 1 ? "文档" : `文档 x${documentCount}`);
  }

  return `[${parts.join(" · ")}]`;
}

function buildConversationTitle(input, attachments) {
  const fallback = buildAttachmentPreview(attachments);
  if (fallback) {
    const preview = buildPreviewTitle(input);
    if (preview && preview !== "新对话") {
      return preview;
    }
    return getDocumentAttachmentCount(attachments) ? "文档消息" : "图片消息";
  }

  return buildPreviewTitle(input);
}

function listFolders(db) {
  return db
    .prepare(`
      SELECT id, name, updated_at, created_at
      FROM folders
      ORDER BY name COLLATE NOCASE ASC, created_at ASC
    `)
    .all()
    .map(normalizeFolderRow);
}

function listTags(db) {
  return db
    .prepare(`
      SELECT id, name, updated_at, created_at
      FROM tags
      ORDER BY name COLLATE NOCASE ASC, created_at ASC
    `)
    .all()
    .map(normalizeTagRow);
}

function getOrganizationSnapshot(db) {
  return {
    folders: listFolders(db),
    tags: listTags(db),
  };
}

function getConversationTagsMap(db, conversationIds) {
  const normalizedIds = Array.isArray(conversationIds)
    ? [...new Set(conversationIds.map((value) => String(value || "").trim()).filter(Boolean))]
    : [];

  if (!normalizedIds.length) {
    return new Map();
  }

  const placeholders = normalizedIds.map(() => "?").join(", ");
  const rows = db
    .prepare(`
      SELECT
        ct.conversation_id,
        t.id,
        t.name,
        t.updated_at,
        t.created_at
      FROM conversation_tags ct
      INNER JOIN tags t ON t.id = ct.tag_id
      WHERE ct.conversation_id IN (${placeholders})
      ORDER BY t.name COLLATE NOCASE ASC, t.created_at ASC
    `)
    .all(...normalizedIds);

  const tagsByConversation = new Map();
  rows.forEach((row) => {
    const conversationId = row.conversation_id;
    if (!tagsByConversation.has(conversationId)) {
      tagsByConversation.set(conversationId, []);
    }
    tagsByConversation.get(conversationId).push(normalizeTagRow(row));
  });

  normalizedIds.forEach((conversationId) => {
    if (!tagsByConversation.has(conversationId)) {
      tagsByConversation.set(conversationId, []);
    }
  });

  return tagsByConversation;
}

function getFolderRowById(db, folderId) {
  return db
    .prepare(
      `
        SELECT id, name, updated_at, created_at
        FROM folders
        WHERE id = ?
        LIMIT 1
      `
    )
    .get(folderId);
}

function getTagRowsByIds(db, tagIds) {
  const normalizedIds = Array.isArray(tagIds)
    ? [...new Set(tagIds.map((value) => String(value || "").trim()).filter(Boolean))]
    : [];

  if (!normalizedIds.length) {
    return [];
  }

  const placeholders = normalizedIds.map(() => "?").join(", ");
  return db
    .prepare(
      `
        SELECT id, name, updated_at, created_at
        FROM tags
        WHERE id IN (${placeholders})
      `
    )
    .all(...normalizedIds);
}

function resolveConversationFolderAssignment(db, folderId, currentFolderId = null) {
  if (typeof folderId === "undefined") {
    return currentFolderId || null;
  }

  if (folderId === null) {
    return null;
  }

  const normalizedFolderId = typeof folderId === "string" ? folderId.trim() : "";
  if (!normalizedFolderId) {
    return null;
  }

  const folderRow = getFolderRowById(db, normalizedFolderId);
  if (!folderRow) {
    throw createPublicError("指定的文件夹不存在", 404);
  }

  return folderRow.id;
}

function resolveConversationTagAssignments(db, tagIds, currentTagIds = []) {
  if (typeof tagIds === "undefined") {
    return [...new Set((currentTagIds || []).map((value) => String(value || "").trim()).filter(Boolean))];
  }

  if (!Array.isArray(tagIds)) {
    throw createPublicError("tagIds 必须是数组");
  }

  const normalizedTagIds = [...new Set(tagIds.map((value) => String(value || "").trim()).filter(Boolean))];
  if (!normalizedTagIds.length) {
    return [];
  }

  const rows = getTagRowsByIds(db, normalizedTagIds);
  if (rows.length !== normalizedTagIds.length) {
    throw createPublicError("存在无效的标签", 404);
  }

  return normalizedTagIds;
}

function syncConversationTags(db, conversationId, tagIds, now = new Date().toISOString()) {
  db.prepare("DELETE FROM conversation_tags WHERE conversation_id = ?").run(conversationId);

  if (!Array.isArray(tagIds) || !tagIds.length) {
    return;
  }

  const insertTag = db.prepare(`
    INSERT INTO conversation_tags (conversation_id, tag_id, created_at)
    VALUES (?, ?, ?)
  `);

  tagIds.forEach((tagId) => {
    insertTag.run(conversationId, tagId, now);
  });
}

function createFolder(db, payload = {}) {
  const now = new Date().toISOString();
  const folderId = createId("folder");
  const name = normalizeOrganizationName(payload.name, "文件夹");

  try {
    db.prepare(`
      INSERT INTO folders (id, name, updated_at, created_at)
      VALUES (?, ?, ?, ?)
    `).run(folderId, name, now, now);
  } catch (error) {
    if (isConstraintError(error)) {
      throw createPublicError("文件夹名称已存在");
    }
    throw error;
  }

  return getOrganizationSnapshot(db);
}

function updateFolder(db, folderId, payload = {}) {
  const existing = getFolderRowById(db, folderId);
  if (!existing) {
    return null;
  }

  const now = new Date().toISOString();
  const name =
    typeof payload.name === "string" ? normalizeOrganizationName(payload.name, "文件夹") : existing.name;

  try {
    db.prepare(`
      UPDATE folders
      SET name = ?, updated_at = ?
      WHERE id = ?
    `).run(name, now, folderId);
  } catch (error) {
    if (isConstraintError(error)) {
      throw createPublicError("文件夹名称已存在");
    }
    throw error;
  }

  return getOrganizationSnapshot(db);
}

function deleteFolder(db, folderId) {
  const existing = getFolderRowById(db, folderId);
  if (!existing) {
    return false;
  }

  withTransaction(db, () => {
    db.prepare("UPDATE conversations SET folder_id = NULL WHERE folder_id = ?").run(folderId);
    db.prepare("DELETE FROM folders WHERE id = ?").run(folderId);
  });

  return true;
}

function createTag(db, payload = {}) {
  const now = new Date().toISOString();
  const tagId = createId("tag");
  const name = normalizeOrganizationName(payload.name, "标签");

  try {
    db.prepare(`
      INSERT INTO tags (id, name, updated_at, created_at)
      VALUES (?, ?, ?, ?)
    `).run(tagId, name, now, now);
  } catch (error) {
    if (isConstraintError(error)) {
      throw createPublicError("标签名称已存在");
    }
    throw error;
  }

  return getOrganizationSnapshot(db);
}

function updateTag(db, tagId, payload = {}) {
  const existing = db
    .prepare(
      `
        SELECT id, name, updated_at, created_at
        FROM tags
        WHERE id = ?
        LIMIT 1
      `
    )
    .get(tagId);

  if (!existing) {
    return null;
  }

  const now = new Date().toISOString();
  const name =
    typeof payload.name === "string" ? normalizeOrganizationName(payload.name, "标签") : existing.name;

  try {
    db.prepare(`
      UPDATE tags
      SET name = ?, updated_at = ?
      WHERE id = ?
    `).run(name, now, tagId);
  } catch (error) {
    if (isConstraintError(error)) {
      throw createPublicError("标签名称已存在");
    }
    throw error;
  }

  return getOrganizationSnapshot(db);
}

function deleteTag(db, tagId) {
  const existing = db
    .prepare(
      `
        SELECT id
        FROM tags
        WHERE id = ?
        LIMIT 1
      `
    )
    .get(tagId);

  if (!existing) {
    return false;
  }

  db.prepare("DELETE FROM tags WHERE id = ?").run(tagId);
  return true;
}

function listConversationSummaries(db) {
  const rows = db.prepare(`
    SELECT
      c.id,
      c.title,
      c.model_id,
      c.folder_id,
      f.name AS folder_name,
      c.is_favorited,
      c.updated_at,
      c.created_at,
      COALESCE((
        SELECT m.content
        FROM messages m
        WHERE m.conversation_id = c.id
        ORDER BY m.sequence DESC
        LIMIT 1
      ), '') AS last_message_content,
      COALESCE((
        SELECT m.attachments_json
        FROM messages m
        WHERE m.conversation_id = c.id
        ORDER BY m.sequence DESC
        LIMIT 1
      ), '[]') AS last_message_attachments_json
    FROM conversations c
    LEFT JOIN folders f ON f.id = c.folder_id
    ORDER BY c.updated_at DESC
  `).all();

  const tagsByConversation = getConversationTagsMap(
    db,
    rows.map((row) => row.id)
  );

  return rows.map((row) => ({
    ...normalizeConversationRow(row),
    tags: tagsByConversation.get(row.id) || [],
    lastMessagePreview: buildMessagePreview(
      row.last_message_content,
      parseAttachmentsJson(row.last_message_attachments_json)
    ),
  }));
}

function getConversationDetail(db, conversationId) {
  const conversationRow = db
    .prepare(
      `SELECT
         c.id,
         c.title,
         c.model_id,
         c.folder_id,
         f.name AS folder_name,
         c.is_favorited,
         c.updated_at,
       c.created_at
       FROM conversations c
       LEFT JOIN folders f ON f.id = c.folder_id
       WHERE c.id = ?`
    )
    .get(conversationId);

  if (!conversationRow) {
    return null;
  }

  const messageRows = db
    .prepare(
      `SELECT
         id,
         conversation_id,
         role,
         content,
         model_id,
         composer_mode,
         message_kind,
         thinking_summary,
         attachments_json,
         sources_json,
         search_status_json,
         status,
         error,
         stopped,
         created_at
       FROM messages
       WHERE conversation_id = ?
       ORDER BY sequence ASC`
    )
    .all(conversationId);

  return {
    ...normalizeConversationRow(conversationRow),
    tags: getConversationTagsMap(db, [conversationId]).get(conversationId) || [],
    messages: messageRows.map(normalizeMessageRow),
  };
}

function findAttachmentById(db, attachmentId) {
  const normalizedAttachmentId = typeof attachmentId === "string" ? attachmentId.trim() : "";
  if (!normalizedAttachmentId) {
    return null;
  }

  const row = db
    .prepare(
      `SELECT attachment_json
       FROM attachment_index
       WHERE attachment_id = ?
       LIMIT 1`
    )
    .get(normalizedAttachmentId);

  return row ? parseAttachmentJson(row.attachment_json) : null;
}

function findStagedAttachmentById(db, attachmentId) {
  const normalizedAttachmentId = typeof attachmentId === "string" ? attachmentId.trim() : "";
  if (!normalizedAttachmentId) {
    return null;
  }

  const row = db
    .prepare(
      `SELECT attachment_json, expires_at
       FROM staged_attachments
       WHERE attachment_id = ?
       LIMIT 1`
    )
    .get(normalizedAttachmentId);

  if (!row) {
    return null;
  }

  const expiresAt = Date.parse(row.expires_at || "");
  if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
    deleteStagedAttachmentById(db, normalizedAttachmentId);
    return null;
  }

  return parseAttachmentJson(row.attachment_json);
}

function saveStagedAttachment(db, attachment, options = {}) {
  const normalized = normalizePersistedAttachment(attachment);
  if (!normalized) {
    return null;
  }

  const expiresAt =
    typeof options.expiresAt === "string" && options.expiresAt.trim()
      ? options.expiresAt.trim()
      : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO staged_attachments (attachment_id, attachment_json, expires_at)
    VALUES (?, ?, ?)
    ON CONFLICT(attachment_id) DO UPDATE SET
      attachment_json = excluded.attachment_json,
      expires_at = excluded.expires_at
  `).run(normalized.id, serializeAttachment(normalized), expiresAt);

  return normalized;
}

function deleteStagedAttachmentById(db, attachmentId) {
  const normalizedAttachmentId = typeof attachmentId === "string" ? attachmentId.trim() : "";
  if (!normalizedAttachmentId) {
    return false;
  }

  const result = db
    .prepare("DELETE FROM staged_attachments WHERE attachment_id = ?")
    .run(normalizedAttachmentId);
  return Boolean(result.changes);
}

function purgeExpiredStagedAttachments(db, now = new Date().toISOString()) {
  const normalizedNow =
    typeof now === "string" && now.trim() ? now.trim() : new Date().toISOString();
  db.prepare("DELETE FROM staged_attachments WHERE expires_at <= ?").run(normalizedNow);
}

function createConversation(db, payload = {}) {
  const now = new Date().toISOString();
  const conversationId = createId("conversation");
  const modelId = resolveModelId(payload.modelId);
  const folderId = resolveConversationFolderAssignment(db, payload.folderId, null);
  const tagIds = resolveConversationTagAssignments(db, payload.tagIds, []);

  withTransaction(db, () => {
    db.prepare(`
      INSERT INTO conversations (id, title, model_id, folder_id, is_favorited, updated_at, created_at)
      VALUES (?, ?, ?, ?, 0, ?, ?)
    `).run(conversationId, "新对话", modelId, folderId, now, now);

    syncConversationTags(db, conversationId, tagIds, now);
  });

  return getConversationDetail(db, conversationId);
}

function updateConversation(db, conversationId, payload = {}) {
  const existing = getConversationDetail(db, conversationId);
  if (!existing) {
    return null;
  }

  const nextTitle =
    typeof payload.title === "string" && payload.title.trim() ? payload.title.trim() : existing.title;
  const nextModelId =
    typeof payload.modelId === "string" && payload.modelId.trim()
      ? resolveModelId(payload.modelId.trim())
      : existing.modelId;
  const nextFavorited =
    typeof payload.isFavorited === "boolean" ? payload.isFavorited : existing.isFavorited;
  const nextFolderId = resolveConversationFolderAssignment(db, payload.folderId, existing.folderId);
  const nextTagIds = resolveConversationTagAssignments(
    db,
    payload.tagIds,
    (existing.tags || []).map((tag) => tag.id)
  );
  const nextUpdatedAt = new Date().toISOString();

  withTransaction(db, () => {
    db.prepare(`
      UPDATE conversations
      SET title = ?, model_id = ?, folder_id = ?, is_favorited = ?, updated_at = ?
      WHERE id = ?
    `).run(
      nextTitle,
      nextModelId,
      nextFolderId,
      nextFavorited ? 1 : 0,
      nextUpdatedAt,
      conversationId
    );

    syncConversationTags(db, conversationId, nextTagIds, nextUpdatedAt);
  });

  return getConversationDetail(db, conversationId);
}

function collectStoragePathsFromAttachments(attachments) {
  const storagePaths = [];
  (attachments || []).forEach((attachment) => {
    const storagePath =
      typeof attachment?.storagePath === "string" ? attachment.storagePath.trim() : "";
    const textStoragePath =
      typeof attachment?.textStoragePath === "string"
        ? attachment.textStoragePath.trim()
        : "";
    if (storagePath) {
      storagePaths.push(storagePath);
    }
    if (textStoragePath) {
      storagePaths.push(textStoragePath);
    }
  });
  return storagePaths;
}

function collectStoragePathsFromConversation(conversation) {
  const storagePaths = new Set();
  (conversation?.messages || []).forEach((message) => {
    collectStoragePathsFromAttachments(message.attachments).forEach((storagePath) => {
      storagePaths.add(storagePath);
    });
  });
  return Array.from(storagePaths);
}

function isPathInside(parentDir, targetPath) {
  const relative = path.relative(parentDir, targetPath);
  return Boolean(relative) && !relative.startsWith("..") && !path.isAbsolute(relative);
}

function deleteStoredFiles(uploadsDir, storagePaths) {
  const absoluteUploadsDir = path.resolve(uploadsDir);
  const seen = new Set();

  (storagePaths || []).forEach((storagePath) => {
    if (typeof storagePath !== "string" || !storagePath.trim()) {
      return;
    }

    const normalizedRelative = storagePath.replace(/^[/\\]+/, "");
    if (!normalizedRelative || seen.has(normalizedRelative)) {
      return;
    }

    seen.add(normalizedRelative);

    const absolutePath = path.resolve(absoluteUploadsDir, normalizedRelative);
    if (!isPathInside(absoluteUploadsDir, absolutePath)) {
      return;
    }

    try {
      fs.unlinkSync(absolutePath);
    } catch (error) {
      if (error?.code !== "ENOENT") {
        console.warn("Failed to remove stored attachment:", absolutePath, error);
      }
    }

    tryPruneEmptyParentDirs(absoluteUploadsDir, path.dirname(absolutePath));
  });
}

function tryPruneEmptyParentDirs(rootDir, startDir) {
  let currentDir = path.resolve(startDir);
  const absoluteRootDir = path.resolve(rootDir);

  while (isPathInside(absoluteRootDir, currentDir)) {
    try {
      fs.rmdirSync(currentDir);
    } catch (error) {
      break;
    }

    currentDir = path.dirname(currentDir);
  }
}

function deleteConversation(db, uploadsDir, conversationId) {
  const existing = getConversationDetail(db, conversationId);
  if (!existing) {
    return false;
  }

  const storagePaths = collectStoragePathsFromConversation(existing);
  db.prepare("DELETE FROM conversations WHERE id = ?").run(conversationId);
  deleteStoredFiles(uploadsDir, storagePaths);
  return true;
}

function replaceAssistantMessageContent(db, conversationId, messageId, payload = {}) {
  const existing = db
    .prepare(
      `SELECT
         id,
         conversation_id,
         role,
         content,
         model_id,
         composer_mode,
         thinking_summary,
         attachments_json,
         status,
         error,
         stopped,
         created_at
       FROM messages
       WHERE id = ? AND conversation_id = ?`
    )
    .get(messageId, conversationId);

  if (!existing) {
    return null;
  }

  if (existing.role !== "assistant") {
    const error = new Error("只能为 assistant 消息附加交互图配置");
    error.statusCode = 400;
    error.expose = true;
    throw error;
  }

  const now = new Date().toISOString();
  const nextContent =
    typeof payload.content === "string" ? payload.content : existing.content || "";
  const nextModelId =
    typeof payload.modelId === "string" && payload.modelId.trim()
      ? resolveModelId(payload.modelId.trim())
      : existing.model_id || "";
  const nextThinkingSummary =
    typeof payload.thinkingSummary === "string"
      ? payload.thinkingSummary
      : existing.thinking_summary || "";
  const nextStatus =
    typeof payload.status === "string" && payload.status.trim()
      ? payload.status.trim()
      : existing.status || "done";
  const nextError =
    typeof payload.error === "string" ? payload.error : existing.error || "";
  const nextStopped =
    typeof payload.stopped === "boolean" ? payload.stopped : Boolean(existing.stopped);

  withTransaction(db, () => {
    db.prepare(`
      UPDATE messages
      SET content = ?, model_id = ?, thinking_summary = ?, status = ?, error = ?, stopped = ?
      WHERE id = ? AND conversation_id = ?
    `).run(
      nextContent,
      nextModelId,
      nextThinkingSummary,
      nextStatus,
      nextError,
      nextStopped ? 1 : 0,
      messageId,
      conversationId
    );

    db.prepare(`
      UPDATE conversations
      SET updated_at = ?
      WHERE id = ?
    `).run(now, conversationId);
  });

  const detail = getConversationDetail(db, conversationId);
  return {
    conversation: detail,
    message: detail.messages.find((item) => item.id === messageId) || null,
    conversationSummary: listConversationSummaries(db).find((item) => item.id === conversationId) || null,
  };
}

function getLatestMessageByRole(db, conversationId, role) {
  const row = db
    .prepare(
      `SELECT
         id,
         conversation_id,
         role,
         content,
         model_id,
         composer_mode,
         message_kind,
         thinking_summary,
         attachments_json,
         sources_json,
         search_status_json,
         status,
         error,
         stopped,
         sequence,
         created_at
       FROM messages
       WHERE conversation_id = ? AND role = ?
       ORDER BY sequence DESC
       LIMIT 1`
    )
    .get(conversationId, role);

  return row || null;
}

function getMessageRowById(db, conversationId, messageId) {
  const row = db
    .prepare(
      `SELECT
         id,
         conversation_id,
         role,
         content,
         model_id,
         composer_mode,
         message_kind,
         thinking_summary,
         attachments_json,
         sources_json,
         search_status_json,
         status,
         error,
         stopped,
         sequence,
         created_at
       FROM messages
       WHERE conversation_id = ? AND id = ?
       LIMIT 1`
    )
    .get(conversationId, messageId);

  return row || null;
}

function getAdjacentMessageRow(db, conversationId, sequence, direction = "next") {
  const normalizedDirection = direction === "previous" ? "previous" : "next";
  const comparator = normalizedDirection === "previous" ? "<" : ">";
  const order = normalizedDirection === "previous" ? "DESC" : "ASC";

  const row = db
    .prepare(
      `SELECT
         id,
         conversation_id,
         role,
         content,
         model_id,
         composer_mode,
         message_kind,
         thinking_summary,
         attachments_json,
         sources_json,
         search_status_json,
         status,
         error,
         stopped,
         sequence,
         created_at
       FROM messages
       WHERE conversation_id = ? AND sequence ${comparator} ?
       ORDER BY sequence ${order}
       LIMIT 1`
    )
    .get(conversationId, sequence);

  return row || null;
}

function getPreviousUserMessageRow(db, conversationId, sequence) {
  const row = db
    .prepare(
      `SELECT
         id,
         conversation_id,
         role,
         content,
         model_id,
         composer_mode,
         message_kind,
         thinking_summary,
         attachments_json,
         sources_json,
         search_status_json,
         status,
         error,
         stopped,
         sequence,
         created_at
       FROM messages
       WHERE conversation_id = ? AND role = 'user' AND sequence < ?
       ORDER BY sequence DESC
       LIMIT 1`
    )
    .get(conversationId, sequence);

  return row || null;
}

function isRetryableAssistantRow(message) {
  return Boolean(
    message &&
      message.role === "assistant" &&
      (message.status === "error" || Boolean(message.stopped))
  );
}

function resolveEditableUserMessageRow(db, conversationId, mode, targetMessageId) {
  if (mode === "edit-latest-user") {
    const latestUser = getLatestMessageByRole(db, conversationId, "user");
    if (!latestUser) {
      const error = new Error("没有可编辑的用户消息");
      error.statusCode = 400;
      error.expose = true;
      throw error;
    }

    return latestUser;
  }

  if (mode === "edit-user-message") {
    const normalizedTargetMessageId =
      typeof targetMessageId === "string" ? targetMessageId.trim() : "";
    if (!normalizedTargetMessageId) {
      const error = new Error("缺少要编辑的用户消息");
      error.statusCode = 400;
      error.expose = true;
      throw error;
    }

    const targetMessage = getMessageRowById(db, conversationId, normalizedTargetMessageId);
    if (!targetMessage) {
      const error = new Error("要编辑的消息不存在");
      error.statusCode = 404;
      error.expose = true;
      throw error;
    }

    if (targetMessage.role !== "user") {
      const error = new Error("只能编辑用户消息");
      error.statusCode = 400;
      error.expose = true;
      throw error;
    }

    return targetMessage;
  }

  return null;
}

function getConversationOrThrow(db, conversationId) {
  const row = db
    .prepare(
      `SELECT id, title, model_id, is_favorited, updated_at, created_at
       FROM conversations
       WHERE id = ?`
    )
    .get(conversationId);

  if (!row) {
    const error = new Error("会话不存在");
    error.statusCode = 404;
    error.expose = true;
    throw error;
  }

  return normalizeConversationRow(row);
}

function getNextSequence(db, conversationId) {
  const row = db
    .prepare("SELECT COALESCE(MAX(sequence), 0) AS max_sequence FROM messages WHERE conversation_id = ?")
    .get(conversationId);
  return Number(row.max_sequence) + 1;
}

function resolveProblemPlanMutationContext(db, conversationId, targetMessageId) {
  const normalizedTargetMessageId =
    typeof targetMessageId === "string" ? targetMessageId.trim() : "";
  if (!normalizedTargetMessageId) {
    throw createPublicError("缺少题目规划卡片", 400);
  }

  const planMessage = getMessageRowById(db, conversationId, normalizedTargetMessageId);
  if (!planMessage) {
    throw createPublicError("题目规划卡片不存在", 404);
  }

  if (planMessage.role !== "assistant" || normalizeMessageKind(planMessage.message_kind) !== "problem_plan") {
    throw createPublicError("目标消息不是题目规划卡片", 400);
  }

  const previousUser = getPreviousUserMessageRow(db, conversationId, planMessage.sequence);
  if (!previousUser) {
    throw createPublicError("没有找到对应的题目消息", 400);
  }

  const nextMessage = getAdjacentMessageRow(db, conversationId, planMessage.sequence, "next");
  const blueprintMessage =
    nextMessage?.role === "assistant" &&
    normalizeMessageKind(nextMessage.message_kind) === "problem_blueprint"
      ? nextMessage
      : null;
  const blueprintRetryable = isRetryableAssistantRow(blueprintMessage);
  const answerCandidate = blueprintMessage
    ? getAdjacentMessageRow(db, conversationId, blueprintMessage.sequence, "next")
    : nextMessage;
  const answerMessage =
    answerCandidate?.role === "assistant" &&
    normalizeMessageKind(answerCandidate.message_kind) === "standard"
      ? answerCandidate
      : null;
  const answerRetryable = isRetryableAssistantRow(answerMessage);
  const hasAnswer = Boolean(answerMessage);
  const retryable = Boolean(blueprintRetryable && !hasAnswer);

  return {
    planMessage,
    previousUser,
    nextMessage,
    continuationMessage: blueprintMessage,
    retryable,
    hasContinuation: Boolean(blueprintMessage),
    blueprintMessage,
    blueprintRetryable,
    answerMessage,
    answerRetryable,
    hasBlueprint: Boolean(blueprintMessage),
    hasAnswer,
  };
}

function resolveProblemBlueprintMutationContext(db, conversationId, targetMessageId) {
  const normalizedTargetMessageId =
    typeof targetMessageId === "string" ? targetMessageId.trim() : "";
  if (!normalizedTargetMessageId) {
    throw createPublicError("缺少作答蓝图卡片", 400);
  }

  const blueprintMessage = getMessageRowById(db, conversationId, normalizedTargetMessageId);
  if (!blueprintMessage) {
    throw createPublicError("作答蓝图卡片不存在", 404);
  }

  if (
    blueprintMessage.role !== "assistant" ||
    normalizeMessageKind(blueprintMessage.message_kind) !== "problem_blueprint"
  ) {
    throw createPublicError("目标消息不是作答蓝图卡片", 400);
  }

  const previousMessage = getAdjacentMessageRow(db, conversationId, blueprintMessage.sequence, "previous");
  if (
    !previousMessage ||
    previousMessage.role !== "assistant" ||
    normalizeMessageKind(previousMessage.message_kind) !== "problem_plan"
  ) {
    throw createPublicError("没有找到对应的题目规划卡片", 400);
  }

  const previousUser = getPreviousUserMessageRow(db, conversationId, previousMessage.sequence);
  if (!previousUser) {
    throw createPublicError("没有找到对应的题目消息", 400);
  }

  const nextMessage = getAdjacentMessageRow(db, conversationId, blueprintMessage.sequence, "next");
  const continuationMessage =
    nextMessage?.role === "assistant" && normalizeMessageKind(nextMessage.message_kind) === "standard"
      ? nextMessage
      : null;
  const retryable = isRetryableAssistantRow(continuationMessage);

  return {
    planMessage: previousMessage,
    blueprintMessage,
    previousUser,
    nextMessage,
    continuationMessage,
    retryable,
    hasContinuation: Boolean(continuationMessage),
  };
}

function prepareStreamMutation(db, uploadsDir, conversationId, payload = {}) {
  const input = typeof payload.input === "string" ? payload.input.trim() : "";
  const attachments = Array.isArray(payload.attachments)
    ? payload.attachments
        .map((attachment) => normalizePersistedAttachment(attachment))
        .filter(Boolean)
    : [];
  const requestedComposerMode = normalizeComposerMode(payload.composerMode);
  const mode = payload.mode || "append";
  const targetMessageId =
    typeof payload.targetMessageId === "string" ? payload.targetMessageId.trim() : "";
  const isProblemPlanControlMode =
    mode === "continue-problem-plan" ||
    mode === "continue-problem-blueprint" ||
    mode === "replan-problem";

  getConversationOrThrow(db, conversationId);

  if (!isProblemPlanControlMode && mode !== "regenerate-assistant" && !input && !attachments.length) {
    const error = new Error("输入内容不能为空");
    error.statusCode = 400;
    error.expose = true;
    throw error;
  }

  if ((mode === "regenerate-assistant" || isProblemPlanControlMode) && attachments.length) {
    const error = new Error("重新生成时不能附带新的图片");
    error.statusCode = 400;
    error.expose = true;
    throw error;
  }

  const cleanupStoragePaths = new Set();
  const result = withTransaction(db, () => {
    const currentConversation = getConversationOrThrow(db, conversationId);
    const now = new Date().toISOString();
    let userMessageId = null;
    let assistantMessageId = null;
    let promptText = input;
    let nextTitle = currentConversation.title;
    let composerMode = requestedComposerMode;
    let assistantMessageKind =
      composerMode === "problem" && !isProblemPlanControlMode ? "problem_plan" : "standard";

    if (mode === "append") {
      const userSequence = getNextSequence(db, conversationId);
      userMessageId = createId("msg-user");
      assistantMessageId = createId("msg-assistant");
      nextTitle =
        userSequence === 1 ? buildConversationTitle(input, attachments) : currentConversation.title;

      db.prepare(`
        INSERT INTO messages (
          id,
          conversation_id,
          role,
          content,
          model_id,
          composer_mode,
          message_kind,
          thinking_summary,
          attachments_json,
          status,
          error,
          stopped,
          sequence,
          created_at
        )
        VALUES (?, ?, 'user', ?, '', ?, 'standard', '', ?, 'done', '', 0, ?, ?)
      `).run(
        userMessageId,
        conversationId,
        input,
        composerMode,
        serializeAttachments(attachments),
        userSequence,
        now
      );
      syncMessageAttachmentIndex(db, conversationId, userMessageId, attachments);

      db.prepare(`
        INSERT INTO messages (
          id,
          conversation_id,
          role,
          content,
          model_id,
          composer_mode,
          message_kind,
          thinking_summary,
          attachments_json,
          status,
          error,
          stopped,
          sequence,
          created_at
        )
        VALUES (?, ?, 'assistant', '', ?, ?, ?, '', '[]', 'streaming', '', 0, ?, ?)
      `).run(
        assistantMessageId,
        conversationId,
        currentConversation.modelId,
        composerMode,
        assistantMessageKind,
        userSequence + 1,
        now
      );
    } else if (mode === "edit-latest-user" || mode === "edit-user-message") {
      const latestUser = resolveEditableUserMessageRow(db, conversationId, mode, targetMessageId);
      if (!latestUser) {
        const error = new Error("没有可编辑的用户消息");
        error.statusCode = 400;
        error.expose = true;
        throw error;
      }

      composerMode =
        typeof payload.composerMode === "undefined"
          ? normalizeComposerMode(latestUser.composer_mode)
          : requestedComposerMode;
      const previousAttachments = parseAttachmentsJson(latestUser.attachments_json);
      const trailingMessageRows = db
        .prepare(
          `SELECT attachments_json
           FROM messages
           WHERE conversation_id = ? AND sequence > ?`
        )
        .all(conversationId, latestUser.sequence);

      userMessageId = latestUser.id;
      assistantMessageId = createId("msg-assistant");
      nextTitle =
        Number(latestUser.sequence) === 1
          ? buildConversationTitle(input, attachments)
          : currentConversation.title;

      trailingMessageRows.forEach((row) => {
        collectStoragePathsFromAttachments(parseAttachmentsJson(row.attachments_json)).forEach(
          (storagePath) => {
            cleanupStoragePaths.add(storagePath);
          }
        );
      });

      const keptStoragePaths = new Set(collectStoragePathsFromAttachments(attachments));
      collectStoragePathsFromAttachments(previousAttachments).forEach((storagePath) => {
        if (!keptStoragePaths.has(storagePath)) {
          cleanupStoragePaths.add(storagePath);
        }
      });

      db.prepare("DELETE FROM messages WHERE conversation_id = ? AND sequence > ?").run(
        conversationId,
        latestUser.sequence
      );

      db.prepare(`
        UPDATE messages
        SET
          content = ?,
          composer_mode = ?,
          message_kind = 'standard',
          thinking_summary = '',
          attachments_json = ?,
          sources_json = '[]',
          search_status_json = '',
          status = 'done',
          error = '',
          stopped = 0,
          created_at = ?
        WHERE id = ?
      `).run(input, composerMode, serializeAttachments(attachments), now, latestUser.id);
      syncMessageAttachmentIndex(db, conversationId, latestUser.id, attachments);

      db.prepare(`
        INSERT INTO messages (
          id,
          conversation_id,
          role,
          content,
          model_id,
          composer_mode,
          message_kind,
          thinking_summary,
          attachments_json,
          status,
          error,
          stopped,
          sequence,
          created_at
        )
        VALUES (?, ?, 'assistant', '', ?, ?, ?, '', '[]', 'streaming', '', 0, ?, ?)
      `).run(
        assistantMessageId,
        conversationId,
        currentConversation.modelId,
        composerMode,
        assistantMessageKind,
        Number(latestUser.sequence) + 1,
        now
      );
    } else if (mode === "regenerate-assistant") {
      const latestAssistant = getLatestMessageByRole(db, conversationId, "assistant");
      if (!latestAssistant) {
        const error = new Error("没有可重新生成的助手消息");
        error.statusCode = 400;
        error.expose = true;
        throw error;
      }

      const previousUser = db
        .prepare(
          `SELECT id, content, composer_mode
           FROM messages
           WHERE conversation_id = ? AND role = 'user' AND sequence < ?
           ORDER BY sequence DESC
           LIMIT 1`
        )
        .get(conversationId, latestAssistant.sequence);

      if (!previousUser) {
        const error = new Error("没有找到上一条用户提问");
        error.statusCode = 400;
        error.expose = true;
        throw error;
      }

      userMessageId = previousUser.id;
      assistantMessageId = latestAssistant.id;
      promptText = previousUser.content;
      composerMode = normalizeComposerMode(previousUser.composer_mode);
      assistantMessageKind = normalizeMessageKind(latestAssistant.message_kind);

      collectStoragePathsFromAttachments(parseAttachmentsJson(latestAssistant.attachments_json)).forEach(
        (storagePath) => {
          cleanupStoragePaths.add(storagePath);
        }
      );

      db.prepare(`
        UPDATE messages
        SET
          content = '',
          model_id = ?,
          composer_mode = ?,
          message_kind = ?,
          thinking_summary = '',
          attachments_json = '[]',
          sources_json = '[]',
          search_status_json = '',
          status = 'streaming',
          error = '',
          stopped = 0,
          created_at = ?
        WHERE id = ?
      `).run(currentConversation.modelId, composerMode, assistantMessageKind, now, latestAssistant.id);
      syncMessageAttachmentIndex(db, conversationId, latestAssistant.id, []);
    } else if (mode === "continue-problem-plan") {
      const planContext = resolveProblemPlanMutationContext(db, conversationId, targetMessageId);
      if (planContext.answerMessage) {
        throw createPublicError("这张解题规划已经生成过作答蓝图了，请重新提交题目或编辑后重发", 400);
      }
      if (planContext.nextMessage && !planContext.retryable) {
        throw createPublicError("这张解题规划已经生成过作答蓝图了，请重新提交题目或编辑后重发", 400);
      }

      userMessageId = planContext.previousUser.id;
      promptText = planContext.previousUser.content;
      composerMode = "problem";
      assistantMessageKind = "problem_blueprint";

      if (planContext.retryable && planContext.continuationMessage) {
        assistantMessageId = planContext.continuationMessage.id;
        db.prepare(`
          UPDATE messages
          SET
            content = '',
            model_id = ?,
            composer_mode = ?,
            message_kind = ?,
            thinking_summary = '',
            attachments_json = '[]',
            sources_json = '[]',
            search_status_json = '',
            status = 'streaming',
            error = '',
            stopped = 0,
            created_at = ?
          WHERE id = ?
        `).run(currentConversation.modelId, composerMode, assistantMessageKind, now, assistantMessageId);
        syncMessageAttachmentIndex(db, conversationId, assistantMessageId, []);
      } else {
        assistantMessageId = createId("msg-assistant");
        db.prepare(`
          INSERT INTO messages (
            id,
            conversation_id,
            role,
            content,
            model_id,
            composer_mode,
            message_kind,
            thinking_summary,
            attachments_json,
            status,
            error,
            stopped,
            sequence,
            created_at
          )
          VALUES (?, ?, 'assistant', '', ?, ?, ?, '', '[]', 'streaming', '', 0, ?, ?)
        `).run(
          assistantMessageId,
          conversationId,
          currentConversation.modelId,
          composerMode,
          assistantMessageKind,
          getNextSequence(db, conversationId),
          now
        );
      }
    } else if (mode === "continue-problem-blueprint") {
      const blueprintContext = resolveProblemBlueprintMutationContext(db, conversationId, targetMessageId);
      if (blueprintContext.nextMessage && !blueprintContext.retryable) {
        throw createPublicError("这张作答蓝图已经继续过了，请重新提交题目或编辑后重发", 400);
      }

      userMessageId = blueprintContext.previousUser.id;
      promptText = blueprintContext.previousUser.content;
      composerMode = "problem";
      assistantMessageKind = "standard";

      if (blueprintContext.retryable && blueprintContext.continuationMessage) {
        assistantMessageId = blueprintContext.continuationMessage.id;
        db.prepare(`
          UPDATE messages
          SET
            content = '',
            model_id = ?,
            composer_mode = ?,
            message_kind = ?,
            thinking_summary = '',
            attachments_json = '[]',
            sources_json = '[]',
            search_status_json = '',
            status = 'streaming',
            error = '',
            stopped = 0,
            created_at = ?
          WHERE id = ?
        `).run(currentConversation.modelId, composerMode, assistantMessageKind, now, assistantMessageId);
        syncMessageAttachmentIndex(db, conversationId, assistantMessageId, []);
      } else {
        assistantMessageId = createId("msg-assistant");
        db.prepare(`
          INSERT INTO messages (
            id,
            conversation_id,
            role,
            content,
            model_id,
            composer_mode,
            message_kind,
            thinking_summary,
            attachments_json,
            status,
            error,
            stopped,
            sequence,
            created_at
          )
          VALUES (?, ?, 'assistant', '', ?, ?, ?, '', '[]', 'streaming', '', 0, ?, ?)
        `).run(
          assistantMessageId,
          conversationId,
          currentConversation.modelId,
          composerMode,
          assistantMessageKind,
          getNextSequence(db, conversationId),
          now
        );
      }
    } else if (mode === "replan-problem") {
      const planContext = resolveProblemPlanMutationContext(db, conversationId, targetMessageId);
      if (planContext.nextMessage) {
        throw createPublicError("这张解题规划已经继续过了，不能再原位换思路", 400);
      }

      userMessageId = planContext.previousUser.id;
      assistantMessageId = planContext.planMessage.id;
      promptText = planContext.previousUser.content;
      composerMode = "problem";
      assistantMessageKind = "problem_plan";

      db.prepare(`
        UPDATE messages
        SET
          content = '',
          model_id = ?,
          composer_mode = ?,
          message_kind = ?,
          thinking_summary = '',
          attachments_json = '[]',
          sources_json = '[]',
          search_status_json = '',
          status = 'streaming',
          error = '',
          stopped = 0,
          created_at = ?
        WHERE id = ?
      `).run(
        currentConversation.modelId,
        composerMode,
        assistantMessageKind,
        now,
        planContext.planMessage.id
      );
      syncMessageAttachmentIndex(db, conversationId, planContext.planMessage.id, []);
    } else {
      const error = new Error("不支持的消息模式");
      error.statusCode = 400;
      error.expose = true;
      throw error;
    }

    db.prepare(`
      UPDATE conversations
      SET title = ?, updated_at = ?
      WHERE id = ?
    `).run(nextTitle, now, conversationId);

    return {
      conversationId,
      userMessageId,
      assistantMessageId,
      modelId: currentConversation.modelId,
      promptText,
      conversation: getConversationDetail(db, conversationId),
    };
  });

  if (cleanupStoragePaths.size) {
    deleteStoredFiles(uploadsDir, Array.from(cleanupStoragePaths));
  }

  return result;
}

function completeAssistantMessage(db, conversationId, assistantMessageId, payload = {}) {
  const now = new Date().toISOString();
  const thinkingSummary = sanitizeStoredThinkingSummary(payload.thinkingSummary);

  db.prepare(`
    UPDATE messages
    SET content = ?, model_id = ?, thinking_summary = ?, attachments_json = ?, sources_json = ?, search_status_json = ?, status = 'done', error = '', stopped = 0
    WHERE id = ? AND conversation_id = ?
  `).run(
    payload.content || "",
    payload.modelId || "",
    thinkingSummary,
    serializeAttachments(payload.attachments),
    serializeSources(payload.sources),
    serializeSearchStatus(payload.searchStatus),
    assistantMessageId,
    conversationId
  );
  syncMessageAttachmentIndex(db, conversationId, assistantMessageId, payload.attachments);

  db.prepare(`
    UPDATE conversations
    SET updated_at = ?
    WHERE id = ?
  `).run(now, conversationId);

  const detail = getConversationDetail(db, conversationId);
  return {
    conversation: detail,
    assistantMessage: detail.messages.find((item) => item.id === assistantMessageId) || null,
    conversationSummary: listConversationSummaries(db).find((item) => item.id === conversationId) || null,
  };
}

function markAssistantErroredLegacy(db, conversationId, assistantMessageId, payload = {}) {
  const now = new Date().toISOString();
  const thinkingSummary = sanitizeStoredThinkingSummary(payload.thinkingSummary);

  db.prepare(`
    UPDATE messages
    SET content = ?, model_id = ?, thinking_summary = ?, status = 'error', error = ?, stopped = 0
    WHERE id = ? AND conversation_id = ?
  `).run(
    payload.content || "",
    payload.modelId || "",
    thinkingSummary,
    payload.error || "当前回复未能完成生成，请重试。",
    assistantMessageId,
    conversationId
  );

  db.prepare(`
    UPDATE conversations
    SET updated_at = ?
    WHERE id = ?
  `).run(now, conversationId);

  const detail = getConversationDetail(db, conversationId);
  return {
    conversation: detail,
    assistantMessage: detail.messages.find((item) => item.id === assistantMessageId) || null,
    conversationSummary: listConversationSummaries(db).find((item) => item.id === conversationId) || null,
  };
}

function markAssistantStopped(db, conversationId, assistantMessageId, payload = {}) {
  const now = new Date().toISOString();
  const thinkingSummary = sanitizeStoredThinkingSummary(payload.thinkingSummary);

  db.prepare(`
    UPDATE messages
    SET content = ?, model_id = ?, thinking_summary = ?, attachments_json = ?, sources_json = ?, search_status_json = ?, status = 'done', error = '', stopped = 1
    WHERE id = ? AND conversation_id = ?
  `).run(
    payload.content || "",
    payload.modelId || "",
    thinkingSummary,
    serializeAttachments(payload.attachments),
    serializeSources(payload.sources),
    serializeSearchStatus(payload.searchStatus),
    assistantMessageId,
    conversationId
  );
  syncMessageAttachmentIndex(db, conversationId, assistantMessageId, payload.attachments);

  db.prepare(`
    UPDATE conversations
    SET updated_at = ?
    WHERE id = ?
  `).run(now, conversationId);

  const detail = getConversationDetail(db, conversationId);
  return {
    conversation: detail,
    assistantMessage: detail.messages.find((item) => item.id === assistantMessageId) || null,
    conversationSummary: listConversationSummaries(db).find((item) => item.id === conversationId) || null,
  };
}

function markAssistantErrored(db, conversationId, assistantMessageId, payload = {}) {
  const now = new Date().toISOString();
  const thinkingSummary = sanitizeStoredThinkingSummary(payload.thinkingSummary);

  db.prepare(`
    UPDATE messages
    SET content = ?, model_id = ?, thinking_summary = ?, sources_json = ?, search_status_json = ?, status = 'error', error = ?, stopped = 0
    WHERE id = ? AND conversation_id = ?
  `).run(
    payload.content || "",
    payload.modelId || "",
    thinkingSummary,
    serializeSources(payload.sources),
    serializeSearchStatus(payload.searchStatus),
    payload.error || "当前回复未能完成生成，请重试。",
    assistantMessageId,
    conversationId
  );

  db.prepare(`
    UPDATE conversations
    SET updated_at = ?
    WHERE id = ?
  `).run(now, conversationId);

  const detail = getConversationDetail(db, conversationId);
  return {
    conversation: detail,
    assistantMessage: detail.messages.find((item) => item.id === assistantMessageId) || null,
    conversationSummary: listConversationSummaries(db).find((item) => item.id === conversationId) || null,
  };
}

module.exports = {
  createDatabase,
};
