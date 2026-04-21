"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const http = require("node:http");
const { URL } = require("node:url");
// Route the runtime through the consolidated backend implementation set
// until the legacy duplicate files are fully removed.
const { createDatabase } = require("./backend/backend/database");
const {
  extractDocumentText,
  DOCX_MIME_TYPES,
  PDF_MIME_TYPES,
  TEXT_MIME_TYPES,
} = require("./backend/backend/document-parser");
const {
  createAiService,
  distillReasoningText,
  IMAGE_GENERATION_MODEL_ID,
  IMAGE_GENERATION_MODEL_LABEL,
} = require("./backend/backend/ai-service");
const { getModelById } = require("./backend/backend/models");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";
const ROOT_DIR = __dirname;
const DB_FILE = path.join(ROOT_DIR, "data", "workbench.sqlite");
const UPLOADS_DIR = path.join(ROOT_DIR, "data", "uploads");
const SESSION_COOKIE_NAME = "workbench_session";
const SESSION_TTL_MS =
  Math.max(1, Number(process.env.WORKBENCH_SESSION_TTL_HOURS || 12)) * 60 * 60 * 1000;
const STAGED_UPLOAD_TTL_MS =
  Math.max(1, Number(process.env.WORKBENCH_STAGED_UPLOAD_TTL_HOURS || 24)) * 60 * 60 * 1000;
const LOGIN_RATE_LIMIT_WINDOW_MS = Math.max(
  60 * 1000,
  Number(process.env.WORKBENCH_LOGIN_WINDOW_MS || 10 * 60 * 1000)
);
const LOGIN_RATE_LIMIT_MAX_ATTEMPTS = Math.max(
  1,
  Number(process.env.WORKBENCH_LOGIN_MAX_ATTEMPTS || 8)
);
const LOGIN_RATE_LIMIT_BLOCK_MS = Math.max(
  60 * 1000,
  Number(process.env.WORKBENCH_LOGIN_BLOCK_MS || 15 * 60 * 1000)
);
const FORCE_SECURE_COOKIES = /^(1|true|yes|on)$/i.test(
  String(process.env.WORKBENCH_FORCE_SECURE_COOKIES || "").trim()
);
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1", "localhost"]);
const STATIC_PUBLIC_FILES = new Set(["/index.html", "/app.js", "/styles.css"]);
const STATIC_PUBLIC_PREFIXES = ["/assets/", "/vendor/"];
const CONFIGURED_ALLOWED_ORIGINS = parseConfiguredOriginList(
  process.env.WORKBENCH_ALLOWED_ORIGINS || process.env.ALLOWED_ORIGINS || ""
);
const ACCESS_PASSWORD = String(process.env.WORKBENCH_ACCESS_PASSWORD || "").trim();
const SESSION_SECRET = String(
  process.env.WORKBENCH_SESSION_SECRET || ACCESS_PASSWORD || "local-dev-session-secret"
).trim();
const MAX_JSON_BODY_BYTES = 26 * 1024 * 1024;
const MAX_UPLOAD_BODY_BYTES = 30 * 1024 * 1024;
const MAX_IMAGE_ATTACHMENTS = 4;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_TOTAL_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_DOCUMENT_TEXT_CHARS = 6000;
const MAX_TOTAL_DOCUMENT_TEXT_CHARS = 18000;

const ACCEPTED_IMAGE_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const ACCEPTED_DOCUMENT_MIME_TYPES = new Set([
  ...DOCX_MIME_TYPES,
  ...PDF_MIME_TYPES,
  ...TEXT_MIME_TYPES,
]);
const ACCEPTED_VIDEO_MIME_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const EXTENSION_BY_MIME_TYPE = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "text/plain": ".txt",
  "text/markdown": ".md",
  "text/x-markdown": ".md",
  "application/octet-stream": ".txt",
};

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const WEB_SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const WEB_SEARCH_QUERY_LIMIT = 240;
const webSearchCache = new Map();
const stagedAttachmentRegistry = new Map();
const loginAttemptRegistry = new Map();
const REQUIRED_STORE_METHODS = [
  "findAttachmentById",
  "findStagedAttachmentById",
  "saveStagedAttachment",
  "deleteStagedAttachmentById",
  "purgeExpiredStagedAttachments",
];

if ((process.env.NODE_ENV === "production" || !isLoopbackHost(HOST)) && !ACCESS_PASSWORD) {
  throw new Error(
    "WORKBENCH_ACCESS_PASSWORD is required when running in production or binding to a non-loopback host."
  );
}

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
const store = createDatabase(DB_FILE);
assertStoreCapabilities(store);
cleanupExpiredStagedUploads();
const aiService = createAiService({ rootDir: ROOT_DIR });

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    console.error(error);

    if (response.writableEnded) {
      return;
    }

    if ((request.url || "").startsWith("/api/")) {
      sendJson(response, error.statusCode || 500, {
        error: error.expose ? error.message : "服务器内部错误",
      });
      return;
    }

    response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("服务器内部错误");
  });
});

server.listen(PORT, HOST, () => {
  console.log(`AI 问答工作台已启动: http://${HOST}:${PORT}`);
});

function assertStoreCapabilities(databaseStore) {
  const missingMethods = REQUIRED_STORE_METHODS.filter(
    (methodName) => typeof databaseStore?.[methodName] !== "function"
  );
  if (!missingMethods.length) {
    return;
  }

  throw new Error(
    `Database layer is missing required methods: ${missingMethods.join(", ")}. ` +
      "Please keep server.js and the active backend implementation set on the same runtime version."
  );
}

function parseConfiguredOriginList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function isLoopbackHost(value) {
  return LOOPBACK_HOSTS.has(String(value || "").trim().toLowerCase());
}

function appendVaryValue(existingValue, nextValue) {
  const values = String(existingValue || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (!values.includes(nextValue)) {
    values.push(nextValue);
  }
  return values.join(", ");
}

function getForwardedProto(request) {
  const forwardedProto = String(request.headers["x-forwarded-proto"] || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  return forwardedProto === "https" ? "https" : "";
}

function getRequestProtocol(request) {
  if (getForwardedProto(request) === "https") {
    return "https";
  }
  if (request.socket?.encrypted) {
    return "https";
  }
  return "http";
}

function getRequestOrigin(request) {
  const protocol = getRequestProtocol(request);
  const host = String(request.headers.host || `${HOST}:${PORT}`).trim();
  return `${protocol}://${host}`;
}

function isOriginAllowed(request, origin) {
  const normalizedOrigin = String(origin || "").trim();
  if (!normalizedOrigin) {
    return true;
  }
  if (normalizedOrigin === getRequestOrigin(request)) {
    return true;
  }
  return CONFIGURED_ALLOWED_ORIGINS.includes(normalizedOrigin);
}

function setCorsHeaders(request, response) {
  const origin = String(request.headers.origin || "").trim();
  response.setHeader("Vary", appendVaryValue(response.getHeader("Vary"), "Origin"));
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  response.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  if (!origin) {
    return true;
  }
  if (!isOriginAllowed(request, origin)) {
    return false;
  }
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Credentials", "true");
  return true;
}

function createSessionToken() {
  const issuedAt = Date.now().toString(36);
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${issuedAt}.${nonce}`;
  const signature = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function isValidSessionToken(token) {
  const normalized = String(token || "").trim();
  if (!normalized) {
    return false;
  }
  const [issuedAtBase36, nonce, signature] = normalized.split(".");
  if (!issuedAtBase36 || !nonce || !signature) {
    return false;
  }
  const payload = `${issuedAtBase36}.${nonce}`;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return false;
  }
  const issuedAt = Number.parseInt(issuedAtBase36, 36);
  if (!Number.isFinite(issuedAt) || issuedAt <= 0) {
    return false;
  }
  return Date.now() - issuedAt <= SESSION_TTL_MS;
}

function parseCookies(request) {
  return String(request.headers.cookie || "")
    .split(";")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .reduce((cookies, entry) => {
      const separatorIndex = entry.indexOf("=");
      if (separatorIndex <= 0) {
        return cookies;
      }
      const name = entry.slice(0, separatorIndex).trim();
      const value = entry.slice(separatorIndex + 1).trim();
      cookies[name] = decodeURIComponent(value);
      return cookies;
    }, {});
}

function getAuthorizationBearerToken(request) {
  const authorization = String(request.headers.authorization || "").trim();
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || "";
}

function getClientAddress(request) {
  const forwardedFor = String(request.headers["x-forwarded-for"] || "")
    .split(",")[0]
    .trim();
  const remoteAddress = String(request.socket?.remoteAddress || "").trim();
  return forwardedFor || remoteAddress || "unknown";
}

function purgeExpiredLoginAttempts(now = Date.now()) {
  loginAttemptRegistry.forEach((entry, key) => {
    if (!entry) {
      loginAttemptRegistry.delete(key);
      return;
    }
    if (entry.blockedUntil && entry.blockedUntil > now) {
      return;
    }
    const recentAttempts = Array.isArray(entry.attempts)
      ? entry.attempts.filter((value) => now - value < LOGIN_RATE_LIMIT_WINDOW_MS)
      : [];
    if (!recentAttempts.length) {
      loginAttemptRegistry.delete(key);
      return;
    }
    loginAttemptRegistry.set(key, {
      attempts: recentAttempts,
      blockedUntil: 0,
    });
  });
}

function getActiveLoginThrottle(address, now = Date.now()) {
  purgeExpiredLoginAttempts(now);
  const key = String(address || "").trim() || "unknown";
  const entry = loginAttemptRegistry.get(key);
  if (!entry?.blockedUntil || entry.blockedUntil <= now) {
    return null;
  }
  return {
    key,
    retryAfterMs: entry.blockedUntil - now,
  };
}

function recordFailedLoginAttempt(address, now = Date.now()) {
  purgeExpiredLoginAttempts(now);
  const key = String(address || "").trim() || "unknown";
  const existing = loginAttemptRegistry.get(key);
  const attempts = Array.isArray(existing?.attempts)
    ? existing.attempts.filter((value) => now - value < LOGIN_RATE_LIMIT_WINDOW_MS)
    : [];
  attempts.push(now);

  const nextEntry = {
    attempts,
    blockedUntil:
      attempts.length >= LOGIN_RATE_LIMIT_MAX_ATTEMPTS ? now + LOGIN_RATE_LIMIT_BLOCK_MS : 0,
  };
  loginAttemptRegistry.set(key, nextEntry);
  return {
    key,
    retryAfterMs: nextEntry.blockedUntil > now ? nextEntry.blockedUntil - now : 0,
  };
}

function clearLoginAttemptState(address) {
  const key = String(address || "").trim();
  if (!key) {
    return;
  }
  loginAttemptRegistry.delete(key);
}

function setRetryAfterHeader(response, retryAfterMs) {
  if (!Number.isFinite(retryAfterMs) || retryAfterMs <= 0) {
    return;
  }
  response.setHeader("Retry-After", String(Math.max(1, Math.ceil(retryAfterMs / 1000))));
}

function isAuthenticatedRequest(request) {
  if (!ACCESS_PASSWORD) {
    return true;
  }
  const bearerToken = getAuthorizationBearerToken(request);
  if (bearerToken) {
    const bearerBuffer = Buffer.from(bearerToken);
    const passwordBuffer = Buffer.from(ACCESS_PASSWORD);
    return (
      bearerBuffer.length === passwordBuffer.length &&
      crypto.timingSafeEqual(bearerBuffer, passwordBuffer)
    );
  }
  const cookies = parseCookies(request);
  return isValidSessionToken(cookies[SESSION_COOKIE_NAME]);
}

function ensureAuthenticatedApiRequest(request, response) {
  if (isAuthenticatedRequest(request)) {
    return true;
  }
  sendJson(response, 401, {
    error: "请先登录工作台后再继续。",
    code: "auth_required",
  });
  return false;
}

function shouldUseSecureCookies(request) {
  if (FORCE_SECURE_COOKIES) {
    return true;
  }
  return getRequestProtocol(request) === "https";
}

function setSessionCookie(request, response, token) {
  const maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000);
  const secureAttribute = shouldUseSecureCookies(request) ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax${secureAttribute}; Max-Age=${maxAgeSeconds}`
  );
}

function clearSessionCookie(request, response) {
  const secureAttribute = shouldUseSecureCookies(request) ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax${secureAttribute}; Max-Age=0`
  );
}

async function handleSessionRequest(request, response) {
  if (request.method === "GET") {
    sendJson(response, 200, {
      authRequired: Boolean(ACCESS_PASSWORD),
      authenticated: isAuthenticatedRequest(request),
    });
    return;
  }

  if (request.method === "DELETE") {
    clearSessionCookie(request, response);
    sendJson(response, 200, {
      authRequired: Boolean(ACCESS_PASSWORD),
      authenticated: false,
    });
    return;
  }

  if (request.method !== "POST") {
    sendJson(response, 405, { error: "方法不被允许" });
    return;
  }

  if (!ACCESS_PASSWORD) {
    sendJson(response, 200, { authRequired: false, authenticated: true });
    return;
  }

  const clientAddress = getClientAddress(request);
  const activeThrottle = getActiveLoginThrottle(clientAddress);
  if (activeThrottle) {
    setRetryAfterHeader(response, activeThrottle.retryAfterMs);
    sendJson(response, 429, {
      error: "登录尝试过于频繁，请稍后再试。",
      code: "auth_rate_limited",
    });
    return;
  }

  const body = await readJsonBody(request, { maxBytes: 16 * 1024 });
  const password = typeof body.password === "string" ? body.password : "";
  const passwordBuffer = Buffer.from(password);
  const expectedPasswordBuffer = Buffer.from(ACCESS_PASSWORD);
  const passwordMatches =
    passwordBuffer.length === expectedPasswordBuffer.length &&
    crypto.timingSafeEqual(passwordBuffer, expectedPasswordBuffer);
  if (!passwordMatches) {
    const throttle = recordFailedLoginAttempt(clientAddress);
    if (throttle.retryAfterMs > 0) {
      setRetryAfterHeader(response, throttle.retryAfterMs);
      sendJson(response, 429, {
        error: "登录尝试过于频繁，请稍后再试。",
        code: "auth_rate_limited",
      });
      return;
    }
    sendJson(response, 401, {
      error: "口令不正确，请重试。",
      code: "auth_failed",
    });
    return;
  }

  clearLoginAttemptState(clientAddress);
  setSessionCookie(request, response, createSessionToken());
  sendJson(response, 200, {
    authRequired: true,
    authenticated: true,
  });
}

function buildAttachmentUrl(attachmentId) {
  return `/api/attachments/${encodeURIComponent(String(attachmentId || "").trim())}`;
}

function sanitizeAttachmentForClient(attachment) {
  if (!attachment || typeof attachment !== "object") {
    return null;
  }
  const id = typeof attachment.id === "string" ? attachment.id.trim() : "";
  if (!id) {
    return null;
  }
  const kind = attachment.kind === "document" ? "document" : attachment.kind === "image" ? "image" : "";
  if (!kind) {
    return null;
  }
  const safeUrl = buildAttachmentUrl(id);
  return {
    id,
    kind,
    name: typeof attachment.name === "string" && attachment.name.trim() ? attachment.name.trim() : kind,
    mimeType: normalizeMimeType(attachment.mimeType, attachment.name || ""),
    sizeBytes: Number.isFinite(Number(attachment.sizeBytes)) ? Math.max(0, Number(attachment.sizeBytes)) : 0,
    width: Number.isFinite(Number(attachment.width)) ? Math.max(0, Number(attachment.width)) : 0,
    height: Number.isFinite(Number(attachment.height)) ? Math.max(0, Number(attachment.height)) : 0,
    url: safeUrl,
    previewUrl: kind === "image" ? safeUrl : "",
    textPreview:
      kind === "document" && typeof attachment.textPreview === "string" ? attachment.textPreview : "",
    createdAt:
      typeof attachment.createdAt === "string" && attachment.createdAt.trim()
        ? attachment.createdAt.trim()
        : new Date().toISOString(),
  };
}

function sanitizeMessageForClient(message) {
  if (!message || typeof message !== "object") {
    return message;
  }
  return {
    ...message,
    attachments: Array.isArray(message.attachments)
      ? message.attachments.map(sanitizeAttachmentForClient).filter(Boolean)
      : [],
  };
}

function sanitizeConversationForClient(conversation) {
  if (!conversation || typeof conversation !== "object") {
    return conversation;
  }
  return {
    ...conversation,
    messages: Array.isArray(conversation.messages)
      ? conversation.messages.map((message) => sanitizeMessageForClient(message))
      : [],
  };
}

function registerStagedAttachment(attachment) {
  if (!attachment?.id) {
    return;
  }
  const expiresAt = Date.now() + STAGED_UPLOAD_TTL_MS;
  stagedAttachmentRegistry.set(attachment.id, {
    attachment: { ...attachment },
    expiresAt,
  });
  if (store?.saveStagedAttachment) {
    store.saveStagedAttachment(attachment, {
      expiresAt: new Date(expiresAt).toISOString(),
    });
  }
}

function unregisterStagedAttachment(attachmentId) {
  if (!attachmentId) {
    return;
  }
  const normalizedAttachmentId = String(attachmentId).trim();
  stagedAttachmentRegistry.delete(normalizedAttachmentId);
  if (store?.deleteStagedAttachmentById) {
    store.deleteStagedAttachmentById(normalizedAttachmentId);
  }
}

function getRegisteredStagedAttachment(attachmentId) {
  const normalizedAttachmentId = String(attachmentId || "").trim();
  const entry = stagedAttachmentRegistry.get(normalizedAttachmentId);
  if (!entry) {
    return store?.findStagedAttachmentById ? store.findStagedAttachmentById(normalizedAttachmentId) : null;
  }
  if (entry.expiresAt <= Date.now()) {
    stagedAttachmentRegistry.delete(normalizedAttachmentId);
    if (store?.deleteStagedAttachmentById) {
      store.deleteStagedAttachmentById(normalizedAttachmentId);
    }
    return null;
  }
  return { ...entry.attachment };
}

function purgeExpiredStagedAttachmentRegistry() {
  const now = Date.now();
  stagedAttachmentRegistry.forEach((entry, attachmentId) => {
    if (!entry || entry.expiresAt <= now) {
      stagedAttachmentRegistry.delete(attachmentId);
    }
  });
}

function cleanupExpiredStagedUploads() {
  purgeExpiredStagedAttachmentRegistry();
  if (store?.purgeExpiredStagedAttachments) {
    store.purgeExpiredStagedAttachments(new Date().toISOString());
  }
  const stagedRoot = path.join(UPLOADS_DIR, "staged");
  if (!fs.existsSync(stagedRoot)) {
    return;
  }
  for (const entry of fs.readdirSync(stagedRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const absolutePath = path.join(stagedRoot, entry.name);
    let stat;
    try {
      stat = fs.statSync(absolutePath);
    } catch (error) {
      continue;
    }
    if (Date.now() - stat.mtimeMs <= STAGED_UPLOAD_TTL_MS) {
      continue;
    }
    fs.rmSync(absolutePath, { recursive: true, force: true });
  }
}

function isPublicStaticPath(pathname) {
  const normalizedPath = pathname === "/" ? "/index.html" : pathname;
  if (STATIC_PUBLIC_FILES.has(normalizedPath)) {
    return true;
  }
  return STATIC_PUBLIC_PREFIXES.some((prefix) => normalizedPath.startsWith(prefix));
}

async function handleRequest(request, response) {
  const url = new URL(request.url || "/", `http://${request.headers.host || `${HOST}:${PORT}`}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname.startsWith("/api/")) {
    const corsAllowed = setCorsHeaders(request, response);
    if (request.method === "OPTIONS") {
      if (!corsAllowed) {
        response.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
        response.end(JSON.stringify({ error: "当前来源不被允许访问该接口" }));
        return;
      }
      response.writeHead(204);
      response.end();
      return;
    }
    if (!corsAllowed) {
      sendJson(response, 403, { error: "当前来源不被允许访问该接口" });
      return;
    }
    if (pathname === "/api/session") {
      return handleSessionRequest(request, response);
    }
    if (!ensureAuthenticatedApiRequest(request, response)) {
      return;
    }
    return handleApiRequest(request, response, pathname, url);
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Method Not Allowed");
    return;
  }

  return serveStaticAsset(request, response, pathname);
}

async function handleApiRequest(request, response, pathname, url) {
  const attachmentMatch = pathname.match(/^\/api\/attachments\/([^/]+)$/);
  if (attachmentMatch && (request.method === "GET" || request.method === "HEAD")) {
    return handleAttachmentDownload(request, response, decodeURIComponent(attachmentMatch[1]), url);
  }

  if (request.method === "GET" && pathname === "/api/models") {
    sendJson(response, 200, await aiService.getModels());
    return;
  }

  if (request.method === "POST" && pathname === "/api/uploads") {
    return handleUploads(request, response);
  }

  if (request.method === "GET" && pathname === "/api/organization") {
    sendJson(response, 200, store.getOrganizationSnapshot());
    return;
  }

  if (request.method === "POST" && pathname === "/api/folders") {
    const body = await readJsonBody(request);
    const organization = store.createFolder({ name: body.name });
    sendJson(response, 201, organization);
    return;
  }

  const folderMatch = pathname.match(/^\/api\/folders\/([^/]+)$/);
  if (folderMatch) {
    const folderId = folderMatch[1];

    if (request.method === "PATCH") {
      const body = await readJsonBody(request);
      const organization = store.updateFolder(folderId, { name: body.name });
      if (!organization) {
        sendJson(response, 404, { error: "文件夹不存在" });
        return;
      }
      sendJson(response, 200, organization);
      return;
    }

    if (request.method === "DELETE") {
      const deleted = store.deleteFolder(folderId);
      if (!deleted) {
        sendJson(response, 404, { error: "文件夹不存在" });
        return;
      }
      sendJson(response, 200, store.getOrganizationSnapshot());
      return;
    }
  }

  if (request.method === "POST" && pathname === "/api/tags") {
    const body = await readJsonBody(request);
    const organization = store.createTag({ name: body.name });
    sendJson(response, 201, organization);
    return;
  }

  const tagMatch = pathname.match(/^\/api\/tags\/([^/]+)$/);
  if (tagMatch) {
    const tagId = tagMatch[1];

    if (request.method === "PATCH") {
      const body = await readJsonBody(request);
      const organization = store.updateTag(tagId, { name: body.name });
      if (!organization) {
        sendJson(response, 404, { error: "标签不存在" });
        return;
      }
      sendJson(response, 200, organization);
      return;
    }

    if (request.method === "DELETE") {
      const deleted = store.deleteTag(tagId);
      if (!deleted) {
        sendJson(response, 404, { error: "标签不存在" });
        return;
      }
      sendJson(response, 200, store.getOrganizationSnapshot());
      return;
    }
  }

  if (request.method === "GET" && pathname === "/api/conversations") {
    sendJson(response, 200, store.listConversationSummaries());
    return;
  }

  if (request.method === "POST" && pathname === "/api/conversations") {
    const body = await readJsonBody(request);
    const conversation = store.createConversation({ modelId: body.modelId });
    sendJson(response, 201, sanitizeConversationForClient(conversation));
    return;
  }

  const conversationMatch = pathname.match(/^\/api\/conversations\/([^/]+)$/);
  if (conversationMatch) {
    const conversationId = conversationMatch[1];

    if (request.method === "GET") {
      const detail = store.getConversationDetail(conversationId);
      if (!detail) {
        sendJson(response, 404, { error: "会话不存在" });
        return;
      }
      sendJson(response, 200, sanitizeConversationForClient(detail));
      return;
    }

    if (request.method === "PATCH") {
      const body = await readJsonBody(request);
      const conversation = store.updateConversation(conversationId, body);
      if (!conversation) {
        sendJson(response, 404, { error: "会话不存在" });
        return;
      }
      sendJson(response, 200, sanitizeConversationForClient(conversation));
      return;
    }

    if (request.method === "DELETE") {
      const deleted = store.deleteConversation(conversationId);
      if (!deleted) {
        sendJson(response, 404, { error: "会话不存在" });
        return;
      }
      response.writeHead(204);
      response.end();
      return;
    }
  }

  const streamMatch = pathname.match(/^\/api\/conversations\/([^/]+)\/messages\/stream$/);
  if (streamMatch && request.method === "POST") {
    return handleMessageStream(request, response, streamMatch[1]);
  }

  const imageMatch = pathname.match(/^\/api\/conversations\/([^/]+)\/messages\/image$/);
  if (imageMatch && request.method === "POST") {
    return handleImageMessage(request, response, imageMatch[1]);
  }

  const artifactMatch = pathname.match(/^\/api\/conversations\/([^/]+)\/messages\/([^/]+)\/artifacts$/);
  if (artifactMatch && request.method === "POST") {
    return handleArtifactGeneration(request, response, artifactMatch[1], artifactMatch[2]);
  }

  sendJson(response, 404, { error: "接口不存在" });
}

function createHttpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.expose = true;
  return error;
}

function sanitizePathSegment(segment) {
  return (
    String(segment || "")
      .trim()
      .replace(/[^a-zA-Z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || "upload"
  );
}

function buildUploadUrl(attachmentId) {
  return buildAttachmentUrl(attachmentId);
}

function getStoredAttachmentById(attachmentId) {
  const normalizedAttachmentId = String(attachmentId || "").trim();
  if (!normalizedAttachmentId) {
    return null;
  }
  const stagedAttachment = getRegisteredStagedAttachment(normalizedAttachmentId);
  if (stagedAttachment) {
    return stagedAttachment;
  }
  const persistedAttachment = store.findAttachmentById
    ? store.findAttachmentById(normalizedAttachmentId)
    : null;
  return persistedAttachment ? { ...persistedAttachment } : null;
}

function getDownloadFileName(attachment, fallbackName = "attachment") {
  return sanitizeFileName(attachment?.name || fallbackName, fallbackName);
}

async function handleAttachmentDownload(request, response, attachmentId, url) {
  const attachment = getStoredAttachmentById(attachmentId);
  if (!attachment?.storagePath) {
    sendJson(response, 404, { error: "附件不存在" });
    return;
  }

  const absolutePath = resolveUploadAbsolutePath(attachment.storagePath);
  let stat;
  try {
    stat = await fsp.stat(absolutePath);
  } catch (error) {
    sendJson(response, 404, { error: "附件不存在" });
    return;
  }

  const downloadRequested =
    url?.searchParams?.get("download") === "1" ||
    attachment.kind === "document" ||
    /^text\//i.test(String(attachment.mimeType || ""));
  response.writeHead(200, {
    "Content-Type": normalizeMimeType(attachment.mimeType, attachment.name || attachment.storagePath),
    "Content-Length": stat.size,
    "Last-Modified": stat.mtime.toUTCString(),
    "Cache-Control": "private, no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    ...(downloadRequested
      ? {
          "Content-Disposition": `attachment; filename="${getDownloadFileName(
            attachment,
            attachment.kind === "document" ? "document" : "image"
          )}"`,
        }
      : {}),
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  fs.createReadStream(absolutePath).pipe(response);
}

function cleanupUploadedFiles(storagePaths) {
  const seen = new Set();

  for (const storagePath of storagePaths || []) {
    if (typeof storagePath !== "string" || !storagePath.trim()) {
      continue;
    }

    const normalizedRelative = storagePath.replace(/^[/\\]+/, "");
    if (!normalizedRelative || seen.has(normalizedRelative)) {
      continue;
    }

    seen.add(normalizedRelative);

    const absolutePath = path.resolve(UPLOADS_DIR, normalizedRelative);
    const relative = path.relative(UPLOADS_DIR, absolutePath);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
      continue;
    }

    fs.rmSync(absolutePath, { force: true });
  }

  if (seen.size) {
    stagedAttachmentRegistry.forEach((entry, attachmentId) => {
      const attachment = entry?.attachment;
      if (!attachment) {
        stagedAttachmentRegistry.delete(attachmentId);
        return;
      }
      const attachmentPaths = [attachment.storagePath, attachment.textStoragePath]
        .filter(Boolean)
        .map((value) => String(value).replace(/^[/\\]+/, ""));
      if (attachmentPaths.some((value) => seen.has(value))) {
        stagedAttachmentRegistry.delete(attachmentId);
      }
    });
  }
}

function getFileExtension(fileName) {
  return path.extname(String(fileName || "")).trim().toLowerCase();
}

function inferMimeTypeFromFileName(fileName) {
  const extension = getFileExtension(fileName);
  if (extension === ".png") return "image/png";
  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg";
  if (extension === ".webp") return "image/webp";
  if (extension === ".pdf") return "application/pdf";
  if (extension === ".docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (extension === ".md") return "text/markdown";
  if (extension === ".txt") return "text/plain";
  return "application/octet-stream";
}

function sanitizeFileName(fileName, fallbackBaseName = "upload") {
  const extension = getFileExtension(fileName);
  const baseName = path.basename(String(fileName || ""), extension);
  const safeBaseName = sanitizePathSegment(baseName || fallbackBaseName);
  return `${safeBaseName}${extension}`;
}

function normalizeMimeType(mimeType, fileName) {
  const normalized = String(mimeType || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  return normalized || inferMimeTypeFromFileName(fileName);
}

function resolveUploadAbsolutePath(storagePath) {
  const normalizedRelative = String(storagePath || "").replace(/^[/\\]+/, "");
  if (!normalizedRelative) {
    throw createHttpError("附件存储路径无效");
  }

  const absolutePath = path.resolve(UPLOADS_DIR, normalizedRelative);
  const relative = path.relative(UPLOADS_DIR, absolutePath);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw createHttpError("附件存储路径无效");
  }
  return absolutePath;
}

function ensureStoredUploadExists(storagePath) {
  const absolutePath = resolveUploadAbsolutePath(storagePath);
  if (!fs.existsSync(absolutePath)) {
    throw createHttpError("附件已失效，请重新上传", 400);
  }
  return absolutePath;
}

function normalizePersistedImageAttachmentReference(attachment) {
  if (!attachment || attachment.kind !== "image") {
    return null;
  }

  const id = typeof attachment.id === "string" ? attachment.id.trim() : "";
  const storagePath = typeof attachment.storagePath === "string" ? attachment.storagePath.trim() : "";
  if (!id || !storagePath) {
    return null;
  }

  ensureStoredUploadExists(storagePath);
  return {
    id,
    kind: "image",
    name:
      typeof attachment.name === "string" && attachment.name.trim()
        ? attachment.name.trim()
        : path.basename(storagePath),
    mimeType: normalizeMimeType(attachment.mimeType, attachment.name || storagePath),
    sizeBytes: Number.isFinite(Number(attachment.sizeBytes))
      ? Math.max(0, Number(attachment.sizeBytes))
      : 0,
    width: Number.isFinite(Number(attachment.width)) ? Math.max(0, Number(attachment.width)) : 0,
    height: Number.isFinite(Number(attachment.height)) ? Math.max(0, Number(attachment.height)) : 0,
    url: buildAttachmentUrl(id),
    storagePath,
    createdAt:
      typeof attachment.createdAt === "string" && attachment.createdAt.trim()
        ? attachment.createdAt.trim()
        : new Date().toISOString(),
  };
}

function normalizePersistedDocumentAttachmentReference(attachment) {
  if (!attachment || attachment.kind !== "document") {
    return null;
  }

  const id = typeof attachment.id === "string" ? attachment.id.trim() : "";
  const storagePath = typeof attachment.storagePath === "string" ? attachment.storagePath.trim() : "";
  const textStoragePath =
    typeof attachment.textStoragePath === "string" ? attachment.textStoragePath.trim() : "";
  if (!id || !storagePath || !textStoragePath) {
    return null;
  }

  ensureStoredUploadExists(storagePath);
  ensureStoredUploadExists(textStoragePath);
  return {
    id,
    kind: "document",
    name:
      typeof attachment.name === "string" && attachment.name.trim()
        ? attachment.name.trim()
        : path.basename(storagePath),
    mimeType: normalizeMimeType(attachment.mimeType, attachment.name || storagePath),
    sizeBytes: Number.isFinite(Number(attachment.sizeBytes))
      ? Math.max(0, Number(attachment.sizeBytes))
      : 0,
    url: buildAttachmentUrl(id),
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

function normalizePersistedAttachmentReference(attachment) {
  if (!attachment || typeof attachment !== "object") {
    return null;
  }

  return (
    normalizePersistedImageAttachmentReference(attachment) ||
    normalizePersistedDocumentAttachmentReference(attachment)
  );
}

async function moveStoredUpload(sourceStoragePath, destinationStoragePath) {
  if (sourceStoragePath === destinationStoragePath) {
    return destinationStoragePath;
  }
  const absoluteSourcePath = resolveUploadAbsolutePath(sourceStoragePath);
  const absoluteDestinationPath = resolveUploadAbsolutePath(destinationStoragePath);
  await fsp.mkdir(path.dirname(absoluteDestinationPath), { recursive: true });
  await fsp.rename(absoluteSourcePath, absoluteDestinationPath);
  return destinationStoragePath;
}

async function promoteStagedAttachmentForConversation(conversationId, attachment) {
  const normalizedAttachment = normalizePersistedAttachmentReference(attachment);
  if (!normalizedAttachment?.storagePath || !normalizedAttachment.storagePath.startsWith("staged/")) {
    return normalizedAttachment;
  }
  const conversationStorageDir = sanitizePathSegment(conversationId);
  const nextStoragePath = path.posix.join(
    conversationStorageDir,
    path.posix.basename(normalizedAttachment.storagePath)
  );
  const nextTextStoragePath =
    normalizedAttachment.kind === "document"
      ? path.posix.join(conversationStorageDir, path.posix.basename(normalizedAttachment.textStoragePath))
      : "";
  await moveStoredUpload(normalizedAttachment.storagePath, nextStoragePath);
  if (normalizedAttachment.kind === "document" && nextTextStoragePath) {
    await moveStoredUpload(normalizedAttachment.textStoragePath, nextTextStoragePath);
  }
  unregisterStagedAttachment(normalizedAttachment.id);
  return {
    ...normalizedAttachment,
    url: buildAttachmentUrl(normalizedAttachment.id),
    storagePath: nextStoragePath,
    ...(normalizedAttachment.kind === "document"
      ? {
          textStoragePath: nextTextStoragePath,
        }
      : {}),
  };
}

async function resolveRequestAttachmentReference({ conversation, attachment, targetUserMessage = null }) {
  const attachmentId = typeof attachment?.id === "string" ? attachment.id.trim() : "";
  if (attachmentId) {
    const conversationMessages = Array.isArray(conversation?.messages) ? conversation.messages : [];
    const existingAttachment =
      (targetUserMessage?.attachments || []).find((item) => item?.id === attachmentId) ||
      conversationMessages
        .flatMap((message) => (Array.isArray(message?.attachments) ? message.attachments : []))
        .find((item) => item?.id === attachmentId);
    const normalizedExistingAttachment = normalizePersistedAttachmentReference(existingAttachment);
    if (normalizedExistingAttachment) {
      return normalizedExistingAttachment;
    }
    const stagedAttachment = getRegisteredStagedAttachment(attachmentId);
    const normalizedStagedAttachment = normalizePersistedAttachmentReference(stagedAttachment);
    if (normalizedStagedAttachment) {
      return normalizedStagedAttachment;
    }
  }

  return normalizePersistedAttachmentReference(attachment);
}

function truncateDocumentContextText(text, maxLength) {
  const normalized = String(text || "").trim();
  if (!normalized) {
    return { text: "", truncated: false };
  }
  if (normalized.length <= maxLength) {
    return { text: normalized, truncated: false };
  }
  return {
    text: `${normalized.slice(0, Math.max(0, maxLength - 7)).trim()}\n[已截断]`,
    truncated: true,
  };
}

function readDocumentAttachmentContext(attachment) {
  const textStoragePath =
    typeof attachment?.textStoragePath === "string" ? attachment.textStoragePath.trim() : "";
  if (!textStoragePath) {
    return "";
  }

  const absolutePath = ensureStoredUploadExists(textStoragePath);
  return fs.readFileSync(absolutePath, "utf8");
}

function buildDocumentContextBlock(attachments) {
  const documentAttachments = (attachments || []).filter((attachment) => attachment?.kind === "document");
  if (!documentAttachments.length) {
    return "";
  }

  let remaining = MAX_TOTAL_DOCUMENT_TEXT_CHARS;
  const blocks = [];

  documentAttachments.forEach((attachment) => {
    if (remaining <= 0) {
      return;
    }

    const documentText = readDocumentAttachmentContext(attachment);
    if (!documentText) {
      return;
    }

    const cappedLength = Math.min(MAX_DOCUMENT_TEXT_CHARS, remaining);
    const { text } = truncateDocumentContextText(documentText, cappedLength);
    if (!text) {
      return;
    }

    blocks.push(
      [
        `<document_context name="${String(attachment.name || "document").replace(/"/g, "&quot;")}">`,
        attachment.textPreview ? `摘要：${attachment.textPreview}` : "",
        "正文：",
        text,
        "</document_context>",
      ]
        .filter(Boolean)
        .join("\n")
    );
    remaining -= text.length;
  });

  return blocks.join("\n\n");
}

function normalizeRequestAttachments(rawAttachments) {
  if (typeof rawAttachments === "undefined") {
    return [];
  }

  if (!Array.isArray(rawAttachments)) {
    throw createHttpError("attachments 必须是数组");
  }

  return rawAttachments
    .filter((attachment) => attachment && typeof attachment === "object")
    .map((attachment) => ({ ...attachment }));
}

function parseDataUrl(dataUrl) {
  const match = String(dataUrl || "").match(/^data:([^;,]+);base64,(.+)$/);
  if (!match) {
    throw createHttpError("图片数据格式无效，请重新选择图片");
  }

  const mimeType = match[1].trim().toLowerCase();
  if (!ACCEPTED_IMAGE_MIME_TYPES.has(mimeType)) {
    throw createHttpError("仅支持 PNG、JPEG、WebP 图片");
  }

  let buffer;
  try {
    buffer = Buffer.from(match[2], "base64");
  } catch (error) {
    throw createHttpError("图片数据损坏，请重新选择图片");
  }

  if (!buffer.length) {
    throw createHttpError("图片内容为空，请重新选择图片");
  }

  return { mimeType, buffer };
}

function getModelCapabilities(modelId) {
  const model = getModelById(modelId);
  return {
    imageInput: Boolean(model?.capabilities?.imageInput),
    videoInput: Boolean(model?.capabilities?.videoInput),
  };
}

function modelSupportsImageInput(modelId) {
  return getModelCapabilities(modelId).imageInput;
}

function findLatestUserMessage(conversation) {
  return [...(conversation?.messages || [])].reverse().find((message) => message.role === "user") || null;
}

function findUserMessageById(conversation, messageId) {
  if (!messageId) {
    return null;
  }

  return (
    (conversation?.messages || []).find(
      (message) => message.role === "user" && message.id === messageId
    ) || null
  );
}

function resolveEditableUserMessage(conversation, mode, targetMessageId) {
  if (mode === "edit-latest-user") {
    const latestUser = findLatestUserMessage(conversation);
    if (!latestUser) {
      throw createHttpError("没有可编辑的用户消息");
    }

    return latestUser;
  }

  if (mode === "edit-user-message") {
    const normalizedTargetMessageId =
      typeof targetMessageId === "string" ? targetMessageId.trim() : "";
    if (!normalizedTargetMessageId) {
      throw createHttpError("缺少要编辑的用户消息");
    }

    const targetUserMessage = findUserMessageById(conversation, normalizedTargetMessageId);
    if (!targetUserMessage) {
      throw createHttpError("要编辑的消息不存在", 404);
    }

    return targetUserMessage;
  }

  return null;
}

async function persistImageAttachment(conversationId, attachment) {
  const dataUrl =
    typeof attachment.dataUrl === "string" && attachment.dataUrl.trim() ? attachment.dataUrl.trim() : "";
  if (!dataUrl) {
    throw createHttpError("缺少图片数据，请重新选择图片");
  }

  const { mimeType, buffer } = parseDataUrl(dataUrl);
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw createHttpError("单张图片不能超过 8MB");
  }

  const extension = EXTENSION_BY_MIME_TYPE[mimeType];
  if (!extension) {
    throw createHttpError("暂不支持该图片格式");
  }

  const safeConversationId = sanitizePathSegment(conversationId);
  const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${extension}`;
  const storagePath = path.posix.join(safeConversationId, fileName);
  const absolutePath = path.join(UPLOADS_DIR, storagePath);
  await fsp.mkdir(path.dirname(absolutePath), { recursive: true });
  await fsp.writeFile(absolutePath, buffer);

  const attachmentId = `att-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  return {
    id: attachmentId,
    kind: "image",
    name:
      typeof attachment.name === "string" && attachment.name.trim() ? attachment.name.trim() : fileName,
    mimeType,
    sizeBytes: buffer.length,
    width: Number.isFinite(Number(attachment.width)) ? Math.max(0, Number(attachment.width)) : 0,
    height: Number.isFinite(Number(attachment.height)) ? Math.max(0, Number(attachment.height)) : 0,
    url: buildUploadUrl(attachmentId),
    storagePath,
    createdAt: new Date().toISOString(),
  };
}

async function prepareMessageAttachments({
  conversation,
  rawAttachments,
  mode,
  modelId,
  targetUserMessage = null,
  enforceModelImageSupport = true,
  allowDocuments = true,
}) {
  const attachments = normalizeRequestAttachments(rawAttachments);
  if (!attachments.length) {
    return {
      attachments: [],
      createdStoragePaths: [],
    };
  }

  if (mode === "regenerate-assistant") {
    throw createHttpError("重新生成时不能附带新的附件");
  }

  const prepared = [];
  const createdStoragePaths = [];

  try {
    for (const attachment of attachments) {
      const kind = typeof attachment.kind === "string" ? attachment.kind.trim().toLowerCase() : "";
      const mimeType = normalizeMimeType(attachment.mimeType, attachment.name || "");

      if (kind === "video" || ACCEPTED_VIDEO_MIME_TYPES.has(mimeType)) {
        throw createHttpError("当前版本暂不支持发送视频，请先移除视频后再发送");
      }

      const persistedReference = await resolveRequestAttachmentReference({
        conversation,
        attachment,
        targetUserMessage,
      });
      if (persistedReference) {
        if (persistedReference.kind === "document" && !allowDocuments) {
          throw createHttpError("生成图片模式仅支持参考图片，请切回普通聊天或题目搜索");
        }
        prepared.push(await promoteStagedAttachmentForConversation(conversation.id, persistedReference));
        continue;
      }

      if (kind === "document" || ACCEPTED_DOCUMENT_MIME_TYPES.has(mimeType)) {
        if (!allowDocuments) {
          throw createHttpError("生成图片模式仅支持参考图片，请切回普通聊天或题目搜索");
        }
        throw createHttpError("文档请先上传后再发送");
      }

      if (kind !== "image") {
        throw createHttpError("当前仅支持导入图片或文档");
      }

      const persisted = await persistImageAttachment(conversation.id, attachment);
      prepared.push(persisted);
      createdStoragePaths.push(persisted.storagePath);
    }

    const imageAttachments = prepared.filter((attachment) => attachment.kind === "image");

    if (imageAttachments.length > MAX_IMAGE_ATTACHMENTS) {
      throw createHttpError(`最多只能附带 ${MAX_IMAGE_ATTACHMENTS} 张图片`);
    }

    const totalImageBytes = imageAttachments.reduce(
      (sum, attachment) => sum + Math.max(0, Number(attachment.sizeBytes) || 0),
      0
    );
    if (totalImageBytes > MAX_TOTAL_IMAGE_BYTES) {
      throw createHttpError("图片总大小不能超过 25MB");
    }

    if (imageAttachments.length && enforceModelImageSupport && !modelSupportsImageInput(modelId)) {
      throw createHttpError("当前模型不支持图片输入，请切换到 GPT-5.4 或 Gemini 3.1 Pro");
    }

    return {
      attachments: prepared,
      createdStoragePaths,
    };
  } catch (error) {
    cleanupUploadedFiles(createdStoragePaths);
    throw error;
  }
}

async function persistGeneratedImageAttachments(conversationId, images) {
  const persisted = [];
  const createdStoragePaths = [];

  try {
    for (let index = 0; index < images.length; index += 1) {
      const image = images[index] || {};
      const mimeType =
        typeof image.mimeType === "string" && image.mimeType.trim()
          ? image.mimeType.trim().toLowerCase()
          : "image/png";
      const extension = EXTENSION_BY_MIME_TYPE[mimeType] || ".png";
      const data =
        typeof image.data === "string" && image.data.trim()
          ? image.data.trim()
          : typeof image.dataBase64 === "string" && image.dataBase64.trim()
            ? image.dataBase64.trim()
            : "";

      if (!data) {
        throw createHttpError("模型返回的图片数据为空");
      }

      const attachment = await persistImageAttachment(conversationId, {
        name:
          typeof image.name === "string" && image.name.trim()
            ? `${sanitizePathSegment(image.name)}${extension}`
            : `nano-banana-${index + 1}${extension}`,
        dataUrl: `data:${mimeType};base64,${data}`,
      });
      persisted.push(attachment);
      createdStoragePaths.push(attachment.storagePath);
    }
  } catch (error) {
    cleanupUploadedFiles(createdStoragePaths);
    throw error;
  }

  return persisted;
}

async function persistStagedUploadPart(filePart, uploadId) {
  const fileName = sanitizeFileName(filePart.fileName || "upload");
  const mimeType = normalizeMimeType(filePart.mimeType, fileName);
  const extension = EXTENSION_BY_MIME_TYPE[mimeType] || getFileExtension(fileName) || "";
  const safeBaseName = sanitizePathSegment(path.basename(fileName, path.extname(fileName)) || "upload");
  const stampedBaseName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeBaseName}`;
  const storageDirectory = path.posix.join("staged", sanitizePathSegment(uploadId));
  const storagePath = path.posix.join(storageDirectory, `${stampedBaseName}${extension}`);
  const absolutePath = resolveUploadAbsolutePath(storagePath);

  await fsp.mkdir(path.dirname(absolutePath), { recursive: true });

  if (ACCEPTED_IMAGE_MIME_TYPES.has(mimeType)) {
    if (filePart.buffer.length > MAX_IMAGE_BYTES) {
      throw createHttpError("单张图片不能超过 8MB", 413);
    }

    await fsp.writeFile(absolutePath, filePart.buffer);
    const attachmentId = `att-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    const attachment = {
      id: attachmentId,
      kind: "image",
      name: fileName,
      mimeType,
      sizeBytes: filePart.buffer.length,
      url: buildUploadUrl(attachmentId),
      storagePath,
      createdAt: new Date().toISOString(),
    };
    registerStagedAttachment(attachment);
    return {
      attachment,
      createdStoragePaths: [storagePath],
    };
  }

  if (!ACCEPTED_DOCUMENT_MIME_TYPES.has(mimeType) && ![".pdf", ".docx", ".txt", ".md"].includes(extension)) {
    throw createHttpError("当前仅支持 png/jpg/jpeg/webp/pdf/docx/txt/md 文件");
  }

  const parsed = extractDocumentText({
    buffer: filePart.buffer,
    mimeType,
    fileName,
  });
  const textStoragePath = path.posix.join(storageDirectory, `${stampedBaseName}.extracted.txt`);
  const textAbsolutePath = resolveUploadAbsolutePath(textStoragePath);

  await fsp.writeFile(absolutePath, filePart.buffer);
  await fsp.writeFile(textAbsolutePath, parsed.text, "utf8");
  const attachmentId = `att-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const attachment = {
    id: attachmentId,
    kind: "document",
    name: fileName,
    mimeType,
    sizeBytes: filePart.buffer.length,
    url: buildUploadUrl(attachmentId),
    storagePath,
    textStoragePath,
    textPreview: parsed.textPreview,
    createdAt: new Date().toISOString(),
  };
  registerStagedAttachment(attachment);

  return {
    attachment,
    createdStoragePaths: [storagePath, textStoragePath],
  };
}

async function handleUploads(request, response) {
  cleanupExpiredStagedUploads();
  const parts = await readMultipartFormData(request, { maxBytes: MAX_UPLOAD_BODY_BYTES });
  const fileParts = parts.filter(
    (part) =>
      part &&
      part.name === "files" &&
      typeof part.fileName === "string" &&
      part.fileName.trim() &&
      Buffer.isBuffer(part.buffer) &&
      part.buffer.length > 0
  );

  if (!fileParts.length) {
    throw createHttpError("请至少上传一个文件");
  }

  const createdStoragePaths = [];
  const attachments = [];
  const uploadId = `upload-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

  try {
    for (const part of fileParts) {
      const persisted = await persistStagedUploadPart(part, uploadId);
      attachments.push(persisted.attachment);
      createdStoragePaths.push(...persisted.createdStoragePaths);
    }
  } catch (error) {
    cleanupUploadedFiles(createdStoragePaths);
    throw error;
  }

  sendJson(response, 201, {
    attachments: attachments.map((attachment) => sanitizeAttachmentForClient(attachment)).filter(Boolean),
  });
}

function buildProblemPlanningPrompt(content, attachments = [], options = {}) {
  const documentContext = buildDocumentContextBlock(attachments);
  const normalizedContent = String(content || "").trim();
  const previousPlan = String(options.previousPlan || "").trim();
  const promptSections = [
    "你现在处于题目模式的规划阶段。",
    "你的职责只有一件事：先帮学生抓题眼，不要开始正式解题，不要写详细推导，也不要直接给出最终答案。",
    "请只输出中文 markdown bullet 列表，控制在 2 到 4 条；每条都必须是单行，并且前缀只能是：`本质：...`、`切口：...`、`关键：...`、`提醒：...`。",
    "本质要回答这题真正考什么；切口要回答第一眼先看哪里；关键要回答后面最容易卡住的判断点；提醒只保留一条学习或书写提醒。",
    "不要把内容写成步骤目录，不要写“问题 1”“图 1（graph）”“落点”这类下一阶段格式。",
    "不要输出 graph / geometry fenced block，也不要提前画图；这一阶段只保留文字策略。",
    "不要展开完整解法，不要提前罗列模块清单，也不要讨论系统能力、工具、模型或内部流程。",
    previousPlan
      ? `上一版题眼如下，请换一个明显不同的切入角度重新组织，不要只做同义改写：\n${previousPlan}`
      : "",
    normalizedContent ? `题目：\n${normalizedContent}` : "",
    documentContext ? `题目附件上下文：\n${documentContext}` : "",
  ];

  return promptSections.filter(Boolean).join("\n\n");
}

function inferProblemBlueprintVisualizationKind(content, confirmedPlan = "") {
  const combined = [String(content || "").trim(), String(confirmedPlan || "").trim()]
    .filter(Boolean)
    .join("\n");

  if (!combined) {
    return "none";
  }

  const explicitGeometryPattern = /(geometry|动态几何|几何图|几何辅助|几何作图|geogebra)/i;
  const explicitGraphPattern = /(graph|函数图|函数图像|函数草图|坐标系|plot)/i;
  const functionPattern =
    /(函数|f\s*\(\s*x\s*\)|g\s*\(\s*x\s*\)|h\s*\(\s*x\s*\)|导数|单调|增区间|减区间|极值|最值|零点|驻点|定义域|值域|对数|指数|ln|log|sin|cos|tan)/i;
  const geometryPattern =
    /(几何|解析几何|三角形|四边形|多边形|圆|椭圆|双曲线|抛物线|直线|线段|射线|平行|垂直|角平分线|切线|弦|圆心|半径|焦点|准线)/i;

  if (explicitGeometryPattern.test(combined) && !explicitGraphPattern.test(combined)) {
    return "geometry";
  }

  if (explicitGraphPattern.test(combined) && !explicitGeometryPattern.test(combined)) {
    return "graph";
  }

  if (functionPattern.test(combined)) {
    return "graph";
  }

  if (geometryPattern.test(combined)) {
    return "geometry";
  }

  return "none";
}

function buildProblemBlueprintVisualizationPromptSections(kind) {
  if (kind === "graph") {
    return [
      "这道题明显适合穿插函数图辅助理解。请在问题链里明确加入一条 `- 图 1（graph）：...`，说明这张图具体要观察什么，例如单调区间、极值位置、零点个数变化或参数影响。",
      "图位属于问题链的一部分，不代表现在就开始详细解题。",
      "如果写了 `图 1（graph）`，请在问题链后追加一个合法的 ```graph JSON 代码块，作为预览图。",
      "graph 代码块必须是完整合法 JSON，对象根字段优先使用：version、viewport、axes、sliders、definitions、drawables。",
      "如果题目含参数，优先补一个 slider；如果定义域有限制，请在 drawables 的 domain 字段里体现。",
      [
        "graph 最小示例：",
        "```graph",
        "{",
        '  "version": 1,',
        '  "viewport": { "xmin": 0.2, "xmax": 6, "ymin": -2, "ymax": 4 },',
        '  "axes": { "grid": true, "xLabel": "x", "yLabel": "y" },',
        '  "sliders": [{ "name": "a", "min": -2, "max": 4, "step": 0.5, "value": 1 }],',
        '  "definitions": [{ "name": "f", "expr": "f(x)=x-a*log(x)" }],',
        '  "drawables": [{ "kind": "function", "expr": "f", "label": "f(x)", "domain": [0.2, 6] }]',
        "}",
        "```",
      ].join("\n"),
    ];
  }

  if (kind === "geometry") {
    return [
      "这道题明显适合穿插几何图辅助理解。请在问题链里明确加入一条 `- 图 1（geometry）：...`，说明这张图具体要观察什么，例如位置关系、关键构型、数量关系或变化趋势。",
      "图位属于问题链的一部分，不代表现在就开始详细解题。",
      "如果写了 `图 1（geometry）`，请在问题链后追加一个合法的 ```geometry JSON 代码块，作为预览图。",
      "geometry 代码块必须是完整合法 JSON，对象根字段优先使用：version、viewport、objects。",
      [
        "geometry 最小示例：",
        "```geometry",
        "{",
        '  "version": 1,',
        '  "viewport": { "xmin": -5, "xmax": 5, "ymin": -5, "ymax": 5 },',
        '  "objects": [',
        '    { "type": "point", "id": "A", "coordinate": [-2, 1], "label": "A" },',
        '    { "type": "point", "id": "B", "coordinate": [2, 1], "label": "B" },',
        '    { "type": "line", "id": "AB", "through": ["A", "B"], "label": "AB" }',
        "  ]",
        "}",
        "```",
      ].join("\n"),
    ];
  }

  return [
    "只有在图形确实能帮助学生理解时，才加入 `图 n（graph）` 或 `图 n（geometry）` 条目；否则只保留文字问题项。",
  ];
}

function buildProblemBlueprintPrompt(content, attachments = [], options = {}) {
  const documentContext = buildDocumentContextBlock(attachments);
  const normalizedContent = String(content || "").trim();
  const confirmedPlan = normalizeProblemPlanMarkdown(options.confirmedPlan || "");
  const visualizationKind =
    options.visualizationKind || inferProblemBlueprintVisualizationKind(normalizedContent, confirmedPlan);
  const structureExampleLines = [
    "格式示例：",
    "- 问题 1：先判断哪一个条件最能决定函数或图形的整体形态。",
    "- 问题 2：再看需要证明或求解的结论，应该转化成什么更容易判断的问题。",
  ];
  if (visualizationKind === "graph") {
    structureExampleLines.push("- 图 1（graph）：先观察参数变化时，单调区间、极值位置或零点个数是怎么变的。");
  } else if (visualizationKind === "geometry") {
    structureExampleLines.push("- 图 1（geometry）：先观察关键构型、位置关系或量之间的联动变化。");
  }
  structureExampleLines.push("- 落点：最后明确这条问题链会把答案收束到什么结论。");
  const promptSections = [
    "你现在处于题目模式的问题链阶段。",
    "你的职责只有一件事：在正式解答前，先把这道题拆成几条学生必须依次想清楚的问题，而不是继续写模块说明或标准答案目录。",
    "请只输出中文 markdown bullet 列表；每条都必须是单行，并且前缀只能是：`问题 n：...`、`图 n（graph）：...`、`图 n（geometry）：...`、`落点：...`。",
    "问题链要反映学生理解这道题时应该依次解决的关键问题，控制在 3 到 6 条为主。",
    "不要输出联网搜索、内部工具、提示词、模型、agent、系统能力，也不要写“我将调用”“我会搜索”这类表述。",
    "不要直接开始详细解题，不要给出完整推导或最终答案。",
    "如果需要图位，默认最多只安排 1 个 graph 预览和 1 个 geometry 预览；更多图位只保留为文字条目，不要追加多个预览块。",
    structureExampleLines.join("\n"),
    ...buildProblemBlueprintVisualizationPromptSections(visualizationKind),
    confirmedPlan ? `已确认题眼如下，请据此整理问题链：\n${confirmedPlan}` : "",
    normalizedContent ? `题目：\n${normalizedContent}` : "",
    documentContext ? `题目附件上下文：\n${documentContext}` : "",
  ];

  return promptSections.filter(Boolean).join("\n\n");
}

function normalizeProblemPlanMarkdown(value) {
  const rawText = String(value || "")
    .replace(/\r/g, "")
    .trim();
  if (!rawText) {
    return [
      "- 本质：先判断题型与目标，确认这题真正考察的核心对象。",
      "- 切口：先从最能决定函数、图形或数量关系的条件入手。",
      "- 关键：提前锁定最容易卡住的分类点、极值点或转化关系。",
      "- 提醒：先看懂题意和条件关系，再开始计算。",
    ].join("\n");
  }

  const normalizedText = rawText
    .replace(/^我先这样规划[:：]?\s*/i, "")
    .replace(/^我会先这样定路线[:：]?\s*/i, "")
    .replace(/^我先帮你抓题眼[:：]?\s*/i, "")
    .replace(/^下面是(?:解题)?规划[:：]?\s*/i, "")
    .trim();
  const sourceLines = normalizedText
    .split(/\n+/)
    .map((line) =>
      line
        .trim()
        .replace(/^[*-]\s+/, "")
        .replace(/^(?:\d+|[一二三四五六七八九十]+)[.)、．]\s*/, "")
        .trim()
    )
    .filter(Boolean);
  const fallbackSegments = normalizedText
    .split(/[；;]+|\n+/)
    .map((line) =>
      line
        .trim()
        .replace(/^[*-]\s+/, "")
        .replace(/^(?:\d+|[一二三四五六七八九十]+)[.)、．]\s*/, "")
        .trim()
    )
    .filter(Boolean);
  const candidateLines = sourceLines.length ? sourceLines : fallbackSegments;
  const seen = new Set();
  const bullets = [];

  for (const line of candidateLines) {
    const key = line.toLowerCase();
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    bullets.push(`- ${line}`);
    if (bullets.length >= 6) {
      break;
    }
  }

  if (!bullets.length) {
    return [
      "- 本质：先判断题型与目标，确认这题真正考察的核心对象。",
      "- 切口：先从最能决定函数、图形或数量关系的条件入手。",
      "- 关键：提前锁定最容易卡住的分类点、极值点或转化关系。",
      "- 提醒：先看懂题意和条件关系，再开始计算。",
    ].join("\n");
  }

  return bullets.join("\n");
}

function parseProblemPlanInsightOutline(text) {
  const source = normalizeProblemPlanMarkdown(text);
  const entries = [];
  for (const rawLine of source.split(/\n+/)) {
    const line = rawLine.trim().replace(/^[*-]\s+/, "");
    if (!line) {
      continue;
    }

    const match = line.match(/^(本质|切口|关键|提醒)\s*[：:]\s*(.+)$/);
    if (!match) {
      continue;
    }

    entries.push({
      label: match[1],
      text: match[2].trim(),
    });
  }

  return entries;
}

function buildProblemModePrompt(content, attachments = [], options = {}) {
  return buildStrictProblemModePrompt(content, attachments, options);
}

function getProblemPlanBulletLines(value) {
  return normalizeProblemPlanMarkdown(value)
    .split(/\n+/)
    .map((line) => line.trim().replace(/^[*-]\s+/, "").trim())
    .filter(Boolean);
}

function buildProblemExecutionPrompt(content, attachments = [], options = {}) {
  return buildStrictProblemExecutionPrompt(content, attachments, options);
}

function buildProblemTeachingFormatGuide(questionChain) {
  const questionReferences = (questionChain?.entries || [])
    .filter((entry) => entry.type === "question")
    .map((entry) => `${entry.label}：${entry.text}`);
  const semanticExamples = [
    "### 先看定义域与两端趋势",
    "### 再看导数与单调性",
    "### 关键分界：比较最小值与 0",
    "### 按参数分类得到结论",
  ];

  return [
    "可见正文严格按这种层级组织：",
    "### 题眼",
    "### <语义标题 1>",
    "### <语义标题 2>",
    "### <语义标题 3（按需要保留）>",
    "### <语义标题 4（按需要保留）>",
    "### 最终结论",
    "### 方法总结（仅题目复杂时保留）",
    "### 易错点（仅确有高频误区时保留）",
    "",
    "中间 2 到 4 个 section 的标题必须直接说明这一步在做什么，不要写“### 问题 1 / 2 / 3 / 4”。",
    questionReferences.length
      ? `问题链只作为内容参考，不要原样照抄编号：\n${questionReferences.join("\n")}`
      : "",
    `可参考这类语义标题：\n${semanticExamples.join("\n")}`,
    "",
    "在所有可见正文之后，必须再追加一个隐藏用的 fenced block：",
    "```solution-sheet",
    "<这里单独写标准完整解法 markdown>",
    "```",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildStrictProblemModePrompt(content, attachments = [], options = {}) {
  const documentContext = buildDocumentContextBlock(attachments);
  const normalizedContent = String(content || "").trim();
  const confirmedPlan = normalizeProblemPlanMarkdown(options.confirmedPlan || "");
  const confirmedBlueprint = stripVisualizationBlocksForPrompt(options.confirmedBlueprint || "").trim();
  const questionChain = parseProblemBlueprintOutline(confirmedBlueprint);
  const formatGuide = buildProblemTeachingFormatGuide(questionChain);

  return [
    "你现在处于题目模式的正式解答阶段。",
    "请只用中文输出。",
    "可见正文要写成面向高中数学学生的指导讲解，重点是先帮助理解，再完成推导。",
    "可见正文必须保留 `### 题眼` 和 `### 最终结论`，中间使用 2 到 4 个语义标题 section。",
    "中间 section 的标题必须直接说明这一步在做什么，不要写 `### 问题 1 / 2 / 3 / 4`，也不要写“标准思路”“解题步骤”这类空泛标题。",
    "每个中间 section 开头都先用 1 到 2 句说明：本步要解决什么，以及为什么先看这里，再展开推导或判断。",
    "只有在题目确实复杂时才补 `### 方法总结`；只有确有高频误区时才补 `### 易错点`。不要为了凑模板硬写。",
    "如果题目信息不足或条件缺失，先明确指出缺失项，再给出可继续推进的分析。",
    "不要输出 graph / geometry fenced block；如果前面已有图位，只需在文字里引用图形观察结果。",
    "在所有可见正文之后，必须追加一个 ```solution-sheet fenced block，单独写标准完整解法。",
    "solution-sheet 里的内容要写成考试规范版完整作答：逻辑完整、语言克制、少讲方法论，不要写“为什么先看这一步”，不要输出 graph / geometry fenced block。",
    "不要在 solution-sheet 内再套 ```markdown```、```text``` 或任何额外的 fenced code block；solution-sheet 的内容本身就应该是纯 markdown 正文。",
    formatGuide,
    confirmedPlan ? `题眼卡参考：\n${confirmedPlan}` : "",
    confirmedBlueprint ? `问题链参考：\n${confirmedBlueprint}` : "",
    normalizedContent ? `题目：\n${normalizedContent}` : "",
    documentContext ? `题目附件上下文：\n${documentContext}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function buildStrictProblemExecutionPrompt(content, attachments = [], options = {}) {
  const confirmedPlan = normalizeProblemPlanMarkdown(options.confirmedPlan || "");
  const executionPlan = options.executionPlan || parseProblemPlanExecution(confirmedPlan);
  const documentContext = buildDocumentContextBlock(attachments);
  const confirmedBlueprint = stripVisualizationBlocksForPrompt(options.confirmedBlueprint || "").trim();
  const planInsights = parseProblemPlanInsightOutline(confirmedPlan);
  const questionChain = parseProblemBlueprintOutline(confirmedBlueprint);
  const numberedQuestions = questionChain.entries
    .filter((entry) => entry.type === "question")
    .map((entry) => `${entry.label}：${entry.text}`)
    .join("\n");
  const observationNotes = questionChain.entries
    .filter((entry) => entry.type === "diagram")
    .map((entry) => `${entry.label}（${entry.kind}）：${entry.text}`)
    .join("\n");
  const landingNotes = questionChain.entries
    .filter((entry) => entry.type === "landing")
    .map((entry) => entry.text)
    .join("\n");

  let searchRule = "这份规划没有明确要求当前阶段联网搜索。不要主动联网，也不要虚构来源或引用编号。";
  if (executionPlan.searchDirective === "required") {
    searchRule =
      "这份规划明确要求当前阶段先联网搜索或核对来源。只有在确有必要时才使用联网结果，并且只引用你实际用到的来源。";
  }

  const visualRule =
    "正式解答中不要重复输出 graph 或 geometry fenced block；如果前面已有图位，只需在文字中引用图形观察到的结论。";
  const formatGuide = buildProblemTeachingFormatGuide(questionChain);

  return [
    "请直接用中文完整解答下面这道题。",
    "把可见正文当成给高中数学学生的指导讲解；把 solution-sheet 当成单独的标准完整作答页。",
    "可见正文必须保留 `### 题眼` 和 `### 最终结论`，中间用 2 到 4 个语义标题 section 讲清楚题目。",
    "中间标题必须直接说明这一步在做什么，不要写 `### 问题 1 / 2 / 3 / 4`。",
    "每个中间 section 都必须先用 1 到 2 句说明：本步要解决什么，以及为什么先看这里，再展开推导或判断。",
    "只有在题目确实复杂时才补 `### 方法总结`；只有确有高频误区时才补 `### 易错点`。不要为了凑模板硬写。",
    "不要讨论提示词、阶段、对话结构、上一轮回答或你正在执行什么步骤。",
    searchRule,
    visualRule,
    "如果题目信息不足，先指出缺失条件，再给出可继续推进的分析。",
    "在所有可见正文之后，必须追加一个 ```solution-sheet fenced block，单独写标准完整解法。",
    "solution-sheet 里的内容要写成考试规范版完整作答：逻辑完整、语言规范、少讲方法论，不要写“为什么先看这一步”，不要输出 graph / geometry fenced block。",
    "不要在 solution-sheet 内再套 ```markdown```、```text``` 或任何额外的 fenced code block；solution-sheet 的内容本身就应该是纯 markdown 正文。",
    formatGuide,
    planInsights.length
      ? `题眼卡参考：\n${planInsights.map((entry) => `${entry.label}：${entry.text}`).join("\n")}`
      : "",
    numberedQuestions ? `问题链参考：\n${numberedQuestions}` : "",
    observationNotes ? `图形观察参考：\n${observationNotes}` : "",
    landingNotes ? `收束目标：\n${landingNotes}` : "",
    String(content || "").trim() ? `题目：\n${String(content || "").trim()}` : "",
    documentContext ? `题目附件上下文：\n${documentContext}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function parseProblemPlanExecution(planMarkdown) {
  const orderedSteps = getProblemPlanBulletLines(planMarkdown);
  let searchRequired = false;
  let searchForbidden = false;
  let graphRequired = false;
  let geometryRequired = false;
  let visualDeferred = false;
  let visualForbidden = false;

  const searchTokenPattern =
    /(联网|搜索|检索|查资料|查文档|查官网|查来源|核对来源|引用来源|官网|官方|文档|来源|引用|search|look up|verify|docs?|documentation|official|citation|source|sources)/i;
  const searchPositivePattern =
    /(需要|先|再|应当|建议|优先|必须|通过|结合|参考|查证|核对|引用)/i;
  const searchDecisionPattern =
    /(是否需要|是否要|判断是否|确认是否|评估是否|考虑是否)/i;
  const negativeTokenPattern =
    /(不需要|无需|不用|不必|暂不|先不|当前阶段不|本阶段不|这一步不|不做|不进行|不实际)/i;
  const graphTokenPattern = /(graph|函数图|函数图像|图像|坐标系|画图|作图|plot)/i;
  const geometryTokenPattern = /(geometry|动态几何|几何图|几何辅助|几何作图|geogebra)/i;
  const visualTokenPattern =
    /(graph|geometry|函数图|图像|坐标系|画图|作图|动态几何|几何图|几何辅助)/i;
  const visualPositivePattern =
    /(画|作|给出|附上|补充|输出|生成|构造|展示|绘制|借助)/i;
  const visualDecisionPattern =
    /(是否需要|是否要|判断是否|确认是否|评估是否|考虑是否)/i;
  const deferTokenPattern =
    /(后续|之后|必要时|如有需要|辅助|再考虑|暂不|先不|当前阶段不|本阶段不|不实际|无需|不用|不必)/i;

  orderedSteps.forEach((step) => {
    if (searchTokenPattern.test(step)) {
      if (negativeTokenPattern.test(step)) {
        searchForbidden = true;
      } else if (!searchDecisionPattern.test(step) || searchPositivePattern.test(step)) {
        searchRequired = true;
      }
    }

    if (!visualTokenPattern.test(step)) {
      return;
    }

    if (negativeTokenPattern.test(step)) {
      visualForbidden = true;
      return;
    }

    if (deferTokenPattern.test(step)) {
      visualDeferred = true;
      return;
    }

    if (visualDecisionPattern.test(step) && !visualPositivePattern.test(step)) {
      return;
    }

    if (graphTokenPattern.test(step) && !geometryTokenPattern.test(step)) {
      graphRequired = true;
      return;
    }

    if (geometryTokenPattern.test(step) && !graphTokenPattern.test(step)) {
      geometryRequired = true;
    }
  });

  let searchDirective = "unspecified";
  if (searchForbidden) {
    searchDirective = "forbidden";
  } else if (searchRequired) {
    searchDirective = "required";
  }

  let visualDirective = "none";
  if (visualForbidden) {
    visualDirective = "forbidden";
  } else if (visualDeferred) {
    visualDirective = "deferred";
  } else if (graphRequired && !geometryRequired) {
    visualDirective = "graph";
  } else if (geometryRequired && !graphRequired) {
    visualDirective = "geometry";
  }

  return {
    orderedSteps,
    searchDirective,
    visualDirective,
  };
}

function enhanceUpstreamMessages(messages, options = {}) {
  const cloned = (Array.isArray(messages) ? messages : []).map((message) => ({
    ...message,
    attachments: Array.isArray(message.attachments) ? [...message.attachments] : [],
  }));

  cloned.forEach((message, index) => {
    if (message.role !== "user") {
      return;
    }

    const documentContext = buildDocumentContextBlock(message.attachments);
    cloned[index] = {
      ...message,
      content: documentContext
        ? [String(message.content || "").trim(), documentContext].filter(Boolean).join("\n\n")
        : String(message.content || "").trim(),
      attachments: message.attachments.filter((attachment) => attachment.kind === "image"),
    };
  });

  const latestUserIndex = [...cloned]
    .map((message, index) => ({ message, index }))
    .reverse()
    .find((entry) => entry.message.role === "user")?.index;
  if (typeof latestUserIndex !== "number") {
    return cloned;
  }

  const targetMessage = cloned[latestUserIndex];
  const composerMode = String(targetMessage.composerMode || "").trim().toLowerCase() || "chat";

  if (composerMode === "problem") {
    const stage =
      options.problemStage === "plan" || options.problemStage === "blueprint"
        ? options.problemStage
        : "solve";
    const originalContent = String(messages?.[latestUserIndex]?.content || "");
    const originalAttachments = (messages?.[latestUserIndex]?.attachments || []).filter(Boolean);

    if (stage === "plan") {
      cloned[latestUserIndex] = {
        ...targetMessage,
        content: buildProblemPlanningPrompt(originalContent, originalAttachments, {
          previousPlan: options.previousPlan || "",
        }),
      };
      return cloned;
    }

    if (stage === "blueprint") {
      cloned[latestUserIndex] = {
        ...targetMessage,
        content: buildProblemBlueprintPrompt(originalContent, originalAttachments, {
          confirmedPlan: options.confirmedPlan || "",
        }),
      };
      return cloned;
    }

    if (options.confirmedPlan) {
      const executionPlan = options.executionPlan || parseProblemPlanExecution(options.confirmedPlan);
      const visualDirective =
        executionPlan.visualDirective === "graph" || executionPlan.visualDirective === "geometry"
          ? executionPlan.visualDirective
          : "none";

      cloned[latestUserIndex] = {
        ...targetMessage,
        content: buildStrictProblemExecutionPrompt(originalContent, originalAttachments, {
          confirmedPlan: options.confirmedPlan || "",
          confirmedBlueprint: options.confirmedBlueprint || "",
          executionPlan,
        }),
        attachments: originalAttachments.filter((attachment) => attachment?.kind === "image"),
        visualDirective,
      };
      return cloned;
    }

    cloned[latestUserIndex] = {
      ...targetMessage,
      content: buildStrictProblemModePrompt(originalContent, originalAttachments, {
        confirmedPlan: options.confirmedPlan || "",
        confirmedBlueprint: options.confirmedBlueprint || "",
      }),
    };
  }

  return cloned;
}

function getConversationPreviousUserMessage(messages, startIndex) {
  for (let index = startIndex - 1; index >= 0; index -= 1) {
    const candidate = messages[index];
    if (candidate?.role === "user") {
      return candidate;
    }
  }

  return null;
}

function getConversationNextMessage(messages, startIndex) {
  if (!Array.isArray(messages) || startIndex < 0 || startIndex >= messages.length - 1) {
    return null;
  }

  return messages[startIndex + 1] || null;
}

function isRetryableAssistantMessage(message) {
  return Boolean(
    message?.role === "assistant" && (message.status === "error" || Boolean(message.stopped))
  );
}

function resolveProblemPlanConversationContext(conversation, targetMessageId) {
  if (!conversation?.messages?.length || !targetMessageId) {
    return null;
  }

  const planIndex = conversation.messages.findIndex((message) => message.id === targetMessageId);
  if (planIndex === -1) {
    return null;
  }

  const planMessage = conversation.messages[planIndex];
  if (planMessage?.role !== "assistant" || planMessage?.messageKind !== "problem_plan") {
    return null;
  }

  const userMessage = getConversationPreviousUserMessage(conversation.messages, planIndex);
  const nextMessage = getConversationNextMessage(conversation.messages, planIndex);
  const blueprintMessage =
    nextMessage?.role === "assistant" && nextMessage?.messageKind === "problem_blueprint"
      ? nextMessage
      : null;
  const blueprintRetryable = isRetryableAssistantMessage(blueprintMessage);
  const answerCandidate = blueprintMessage
    ? getConversationNextMessage(conversation.messages, planIndex + 1)
    : nextMessage;
  const answerMessage =
    answerCandidate?.role === "assistant" && answerCandidate?.messageKind === "standard"
      ? answerCandidate
      : null;
  const answerRetryable = isRetryableAssistantMessage(answerMessage);
  const hasAnswer = Boolean(answerMessage);
  const retryable = Boolean(blueprintRetryable && !hasAnswer);

  return {
    planMessage,
    userMessage,
    nextMessage,
    planIndex,
    blueprintMessage,
    blueprintRetryable,
    answerMessage,
    answerRetryable,
    hasAnswer,
    retryable,
    isPending: Boolean(userMessage) && !blueprintMessage && !answerMessage,
  };
}

function resolveProblemBlueprintConversationContext(conversation, targetMessageId) {
  if (!conversation?.messages?.length || !targetMessageId) {
    return null;
  }

  const blueprintIndex = conversation.messages.findIndex((message) => message.id === targetMessageId);
  if (blueprintIndex === -1) {
    return null;
  }

  const blueprintMessage = conversation.messages[blueprintIndex];
  if (blueprintMessage?.role !== "assistant" || blueprintMessage?.messageKind !== "problem_blueprint") {
    return null;
  }

  const planMessage = conversation.messages[blueprintIndex - 1] || null;
  if (planMessage?.role !== "assistant" || planMessage?.messageKind !== "problem_plan") {
    return null;
  }

  const userMessage = getConversationPreviousUserMessage(conversation.messages, blueprintIndex - 1);
  const nextMessage = getConversationNextMessage(conversation.messages, blueprintIndex);
  const continuationMessage =
    nextMessage?.role === "assistant" && nextMessage?.messageKind === "standard"
      ? nextMessage
      : null;
  const retryable = isRetryableAssistantMessage(continuationMessage);

  return {
    planMessage,
    blueprintMessage,
    userMessage,
    nextMessage,
    blueprintIndex,
    continuationMessage,
    retryable,
    isPending: Boolean(userMessage) && !continuationMessage,
  };
}

function buildUpstreamMessages(conversation, assistantMessageId, options = {}) {
  const excludedMessageIds = new Set(
    (Array.isArray(options.excludedMessageIds) ? options.excludedMessageIds : []).filter(Boolean)
  );
  return (conversation?.messages || [])
    .filter((message) => message.id !== assistantMessageId && !excludedMessageIds.has(message.id))
    .map((message) => ({
      role: message.role,
      content: message.content,
      composerMode: message.composerMode || "chat",
      attachments: Array.isArray(message.attachments) ? message.attachments : [],
    }));
}

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function deriveDomainFromUrl(url) {
  try {
    return new URL(String(url || "")).hostname.replace(/^www\./i, "");
  } catch (error) {
    return "";
  }
}

function normalizeWebSearchCandidate(value) {
  return String(value || "")
    .trim()
    .replace(/[)\],.;!?，。！？；：]+$/g, "");
}

function extractSearchDomains(input) {
  const text = String(input || "");
  const domains = new Set();
  const urlMatches = text.match(/https?:\/\/[^\s<>"')]+/gi) || [];
  const hostMatches =
    text.match(/\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}(?:\/[^\s<>"')]+)?/gi) || [];

  [...urlMatches, ...hostMatches].forEach((candidate) => {
    const normalized = normalizeWebSearchCandidate(candidate);
    if (!normalized) {
      return;
    }

    try {
      const parsed = new URL(/^https?:\/\//i.test(normalized) ? normalized : `https://${normalized}`);
      const hostname = parsed.hostname.replace(/^www\./i, "").toLowerCase();
      if (hostname) {
        domains.add(hostname);
      }
    } catch (error) {
      // Ignore malformed domains.
    }
  });

  return Array.from(domains);
}

function mergeSearchDomains(...lists) {
  return Array.from(
    new Set(
      lists
        .flat()
        .map((domain) => String(domain || "").trim().toLowerCase().replace(/^www\./i, ""))
        .filter(Boolean)
    )
  );
}

function collectSearchDomainsFromSources(sources) {
  if (!Array.isArray(sources)) {
    return [];
  }

  return mergeSearchDomains(
    ...sources.map((source) => [
      ...extractSearchDomains(typeof source?.domain === "string" ? source.domain : ""),
      ...extractSearchDomains(typeof source?.url === "string" ? source.url : ""),
    ])
  );
}

function normalizeSearchQuery(input) {
  const raw = String(input || "");
  const domains = extractSearchDomains(raw);
  const withoutBlocks = raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/`[^`\n]+`/g, " ")
    .replace(/^[\s,，。！？!?.]*(?:请问|请帮我|帮我|麻烦你|麻烦|可以帮我|帮忙|请你)\s*/i, "")
    .replace(/^(?:please|could you|can you|would you|help me|tell me)\b[:\s-]*/i, "")
    .replace(/\s+/g, " ")
    .trim();

  let normalized = withoutBlocks || raw.replace(/\s+/g, " ").trim();
  if (!normalized && domains.length) {
    normalized = domains.join(" ");
  }

  if (normalized.length > WEB_SEARCH_QUERY_LIMIT) {
    normalized = normalized.slice(0, WEB_SEARCH_QUERY_LIMIT).trim();
  }

  return normalized;
}

function getWebSearchTopic(input) {
  const normalized = String(input || "");
  if (/(股价|汇率|市值|市盈率|财报|基金|期货|黄金|油价|btc|eth|finance|stock|stocks|market|price|pricing)/i.test(normalized)) {
    return "finance";
  }

  if (/(最新|今天|最近|当前|截至|news|latest|today|recent|current|breaking|发布|公告|新闻)/i.test(normalized)) {
    return "news";
  }

  return "general";
}

function isWebSearchFollowupInput(input) {
  const normalized = String(input || "").trim();
  if (!normalized) {
    return false;
  }

  if (
    /^(?:多来几个|多来一些|再来几个|再来一些|来几个|再找几个|再补几个|补几个|换几个|多给几个|再给几个|继续|继续查|继续搜|接着搜|还有吗|还有没有|更多|展开|详细点|详细一些|细说|补充一下|补充一些)$/i.test(
      normalized
    )
  ) {
    return true;
  }

  return normalized.length <= 12 && /(更多|继续|补充|展开|详细|细说|来几个|几个|还有)/i.test(normalized);
}

function normalizeWebSearchFollowupPhrase(input) {
  const normalized = String(input || "").trim();
  if (!normalized) {
    return "";
  }

  if (/(多来|再来|更多|继续|接着|补充|展开|详细|细说|还有)/i.test(normalized)) {
    return "更多";
  }

  return normalized;
}

function getLatestAssistantWithSources(conversation) {
  return [...(conversation?.messages || [])]
    .reverse()
    .find(
      (message) =>
        message?.role === "assistant" &&
        Array.isArray(message.sources) &&
        message.sources.length > 0
    );
}

function getLatestUserBeforeSearchFollowup(conversation) {
  return [...(conversation?.messages || [])]
    .reverse()
    .find((message) => message?.role === "user" && typeof message.content === "string" && message.content.trim());
}

function getCurrentSearchDateLabel() {
  return new Date().toISOString().slice(0, 10);
}

function buildWebSearchCacheKey(query, topic, includeDomains = []) {
  return JSON.stringify({
    query: String(query || "").trim().toLowerCase(),
    topic: String(topic || "general").trim().toLowerCase(),
    includeDomains: [...new Set(includeDomains.map((domain) => String(domain || "").trim().toLowerCase()).filter(Boolean))].sort(),
  });
}

function getCachedWebSearchResult(cacheKey) {
  const cached = webSearchCache.get(cacheKey);
  if (!cached) {
    return null;
  }

  if (cached.expiresAt <= Date.now()) {
    webSearchCache.delete(cacheKey);
    return null;
  }

  return Array.isArray(cached.sources) ? cached.sources.map((source) => ({ ...source })) : null;
}

function setCachedWebSearchResult(cacheKey, sources) {
  webSearchCache.set(cacheKey, {
    expiresAt: Date.now() + WEB_SEARCH_CACHE_TTL_MS,
    sources: Array.isArray(sources) ? sources.map((source) => ({ ...source })) : [],
  });

  if (webSearchCache.size <= 80) {
    return;
  }

  for (const [key, value] of webSearchCache) {
    if (!value || value.expiresAt <= Date.now()) {
      webSearchCache.delete(key);
    }
  }
}

function buildSearchResultsXml(sources) {
  return [
    "<search_results>",
    ...(Array.isArray(sources) ? sources : []).map((source) => {
      return `  <result id="${Number(source.id) || 0}" url="${escapeXml(source.url)}" title="${escapeXml(
        source.title
      )}" domain="${escapeXml(source.domain || deriveDomainFromUrl(source.url))}">${escapeXml(
        source.snippet || ""
      )}</result>`;
    }),
    "</search_results>",
  ].join("\n");
}

function buildSearchAugmentedMessages(messages, searchContext) {
  const cloned = (Array.isArray(messages) ? messages : []).map((message) => ({
    ...message,
    attachments: Array.isArray(message.attachments) ? [...message.attachments] : [],
  }));

  const latestUserIndex = [...cloned]
    .map((message, index) => ({ message, index }))
    .reverse()
    .find((entry) => entry.message.role === "user")?.index;

  if (typeof latestUserIndex !== "number") {
    return cloned;
  }

  const target = cloned[latestUserIndex];
  cloned[latestUserIndex] = {
    ...target,
    content: [String(target.content || "").trim(), String(searchContext || "").trim()].filter(Boolean).join("\n\n"),
  };
  return cloned;
}

function buildProblemSearchSeed(input, attachments = []) {
  const normalizedInput = normalizeSearchQuery(input);
  if (normalizedInput) {
    return normalizedInput;
  }

  const documentPreview = (attachments || [])
    .filter((attachment) => attachment?.kind === "document")
    .map((attachment) => attachment.textPreview || "")
    .find((value) => String(value || "").trim());

  return normalizeSearchQuery(documentPreview || "");
}

function getForceWebSearchRefusalReason({ composerMode = "chat", input }) {
  const normalizedComposerMode = String(composerMode || "").trim().toLowerCase();
  const normalizedInput = normalizeSearchQuery(input);
  if (normalizedComposerMode !== "chat") {
    return "联网研究和联网核对只能在普通对话里使用，请先退出当前模式后再试。";
  }

  if (!normalizedInput) {
    return "请先输入要联网研究或核对的内容，再发起联网请求。";
  }

  return "";
}

function canHonorForceWebSearch(args) {
  return !getForceWebSearchRefusalReason(args);
}

function shouldTriggerWebSearch({ composerMode = "chat", input, attachments = [], forceWebSearch = false }) {
  const normalized = String(input || "").trim();
  if (!normalized && !(attachments || []).length) {
    return false;
  }

  if (forceWebSearch) {
    return Boolean(normalized);
  }

  const explicitPattern =
    /(联网|搜索|查一下|查一查|查找|查官网|官网|官方|文档|来源|引用|citation|source|sources|search the web|search|look it up|verify|official site|official docs?|documentation|docs?)/i;
  const temporalPattern =
    /(最新|今天|最近|截至|现任|as of|latest|today|recent|breaking|news|release notes?|changelog|公告|发布|版本更新)/i;
  const currentFactPattern =
    /((当前|现在|current|now)[^。！？\n]{0,12}(价格|股价|汇率|政策|规定|版本|参数|规格|手册|文档|api|sdk|pricing|price|spec|ceo|president|总统|天气|日期|时间|schedule|law|regulation))|((价格|股价|汇率|政策|规定|版本|参数|规格|手册|文档|api|sdk|pricing|price|spec|ceo|president|总统|天气|日期|时间|schedule|law|regulation)[^。！？\n]{0,12}(当前|现在|current|now))/i;
  const liveFactPattern =
    /(股价|汇率|天气|财报|市值|总统|ceo|breaking|news|公告|发布)/i;
  const examPattern =
    /(题目|解题|求解|证明|已知|设|若|则|问|选择题|填空题|简答题|函数|几何|坐标|导数|极值|抛物线|圆|三角形|方程|物理|化学|数学)/i;
  const shortProblemPattern =
    normalized.length > 0 &&
    normalized.length <= 48 &&
    /[?？]$/.test(normalized);
  const greetingPattern = /^(?:你好|您好|hello|hi|hey|早上好|晚上好|谢谢|thanks|thank you)[!！?.。，、 ]*$/i;
  const creativePattern =
    /(写一首|写个|写封|写篇|诗|故事|小说|剧本|脑暴|brainstorm|creative|poem|story|novel|fiction)/i;
  const transformPattern =
    /(翻译|translate|润色|改写|总结|摘要|概括|提炼|重写|rewrite|summari[sz]e|polish)/i;
  const localTaskPattern =
    /(报错|错误日志|堆栈|stack trace|debug|调试|bug|修复|代码|上传图片|参考图|截图|screenshot)/i;
  const technicalEntityPattern =
    /(openai|claude|gemini|gpt(?:-?\d+(?:\.\d+)*)?|react|next(?:\.?js)?|vue|angular|vite|webpack|node(?:\.?js)?|typescript|javascript|python|java|docker|kubernetes|tailwind|vercel|npm|pnpm|yarn|library|package|framework|model|llm|模型|框架|依赖|接口|库)/i;
  const docsLifecyclePattern =
    /(release notes?|changelog|migration guide|migrat(?:e|ion)|breaking changes?|deprecated|deprecation|eol|roadmap|rate limits?|quota|pricing|price|model card|版本说明|更新日志|发布说明|迁移指南|升级指南|兼容性|破坏性变更|弃用|废弃|路线图|配额|限额|定价)/i;

  if (extractSearchDomains(normalized).length) {
    return true;
  }

  if (explicitPattern.test(normalized)) {
    return true;
  }

  if (composerMode === "problem") {
    if (
      temporalPattern.test(normalized) ||
      currentFactPattern.test(normalized) ||
      liveFactPattern.test(normalized) ||
      examPattern.test(normalized) ||
      shortProblemPattern
    ) {
      return true;
    }
  }

  if ((attachments || []).length > 0) {
    return false;
  }

  if (greetingPattern.test(normalized)) {
    return false;
  }

  if (creativePattern.test(normalized) || transformPattern.test(normalized) || localTaskPattern.test(normalized)) {
    return false;
  }

  if (technicalEntityPattern.test(normalized) && docsLifecyclePattern.test(normalized)) {
    return true;
  }

  return (
    temporalPattern.test(normalized) ||
    currentFactPattern.test(normalized) ||
    liveFactPattern.test(normalized)
  );
}

function resolveWebSearchPlan({
  composerMode = "chat",
  input,
  attachments = [],
  conversation,
  forceWebSearch = false,
}) {
  const latestInput = String(input || "").trim();
  const latestAttachments = Array.isArray(attachments) ? attachments : [];
  const normalizedComposerMode = String(composerMode || "").trim().toLowerCase() === "problem" ? "problem" : "chat";

  if (!latestInput && !latestAttachments.length) {
    return { shouldSearch: false, query: "", topic: "general", includeDomains: [] };
  }

  if (
    shouldTriggerWebSearch({
      composerMode: normalizedComposerMode,
      input: latestInput,
      attachments: latestAttachments,
      forceWebSearch,
    })
  ) {
    const query =
      normalizedComposerMode === "problem"
        ? buildProblemSearchSeed(latestInput, latestAttachments)
        : normalizeSearchQuery(latestInput);
    return {
      shouldSearch: Boolean(query),
      query,
      topic: getWebSearchTopic(latestInput || query),
      includeDomains: mergeSearchDomains(extractSearchDomains(latestInput || query)),
    };
  }

  if (latestAttachments.length > 0 || !isWebSearchFollowupInput(latestInput)) {
    return { shouldSearch: false, query: "", topic: "general", includeDomains: [] };
  }

  const priorAssistant = getLatestAssistantWithSources(conversation);
  const priorUser = getLatestUserBeforeSearchFollowup(conversation);
  if (!priorAssistant || !priorUser) {
    return { shouldSearch: false, query: "", topic: "general", includeDomains: [] };
  }

  const priorQuery = normalizeSearchQuery(priorUser.content);
  if (!priorQuery) {
    return { shouldSearch: false, query: "", topic: "general", includeDomains: [] };
  }

  const followupHint = normalizeWebSearchFollowupPhrase(latestInput);
  const combinedQuery = normalizeSearchQuery([priorQuery, followupHint].filter(Boolean).join(" "));
  const includeDomains = mergeSearchDomains(
    extractSearchDomains(priorUser.content),
    extractSearchDomains(latestInput),
    collectSearchDomainsFromSources(priorAssistant.sources)
  );

  return {
    shouldSearch: true,
    query: combinedQuery || priorQuery,
    topic: getWebSearchTopic(priorUser.content),
    includeDomains,
  };
}

function resolveProblemPlanContinuationSearchPlan({
  input,
  attachments = [],
  executionPlan,
}) {
  const normalizedExecutionPlan = executionPlan || parseProblemPlanExecution("");
  if (normalizedExecutionPlan.searchDirective !== "required") {
    return { shouldSearch: false, query: "", topic: "general", includeDomains: [] };
  }

  const query = buildProblemSearchSeed(input, attachments);
  const planText = Array.isArray(normalizedExecutionPlan.orderedSteps)
    ? normalizedExecutionPlan.orderedSteps.join("\n")
    : "";
  const includeDomains = extractSearchDomains(
    [String(input || ""), planText].filter(Boolean).join("\n")
  );

  return {
    shouldSearch: Boolean(query),
    query,
    topic: getWebSearchTopic(input || query),
    includeDomains,
  };
}

function buildSearchContextWithSources(sources) {
  return [
    `Current local date: ${getCurrentSearchDateLabel()}.`,
    "Web search results are available for this turn.",
    "Use them only if they help answer the user's latest request.",
    "If the user asks for today, latest, or current information, interpret it relative to the current local date above.",
    "If you rely on a source, add [id] at the end of the sentence, such as [1].",
    "Never invent citation ids and never cite a source you did not use.",
    "If the results are not useful, answer normally without citations.",
    buildSearchResultsXml(sources),
  ].join("\n");
}

function buildSearchFallbackContext() {
  return [
    `Current local date: ${getCurrentSearchDateLabel()}.`,
    "Web search was enabled for this turn, but no usable live search result is available.",
    "If the user asks for today, latest, or current information, interpret it relative to the current local date above.",
    "If the answer depends on current information, briefly mention that live verification was unavailable.",
    "Otherwise answer based on your existing knowledge and do not pretend you verified it online.",
  ].join("\n");
}

function buildImageUpstreamMessages(conversation, assistantMessageId) {
  const upstreamMessages = (conversation?.messages || [])
    .filter((message) => message.id !== assistantMessageId)
    .map((message) => ({
      role: message.role,
      content: typeof message.content === "string" ? message.content : "",
      attachments:
        message.role === "assistant"
          ? []
          : Array.isArray(message.attachments)
            ? message.attachments.filter((attachment) => attachment?.kind === "image")
            : [],
    }));

  const lastUserIndex = [...upstreamMessages]
    .map((message, index) => ({ message, index }))
    .reverse()
    .find((entry) => entry.message.role === "user")?.index;

  if (typeof lastUserIndex === "number" && lastUserIndex >= 0) {
    const targetMessage = upstreamMessages[lastUserIndex];
    const hasReferenceImages = Array.isArray(targetMessage.attachments) && targetMessage.attachments.length > 0;
    targetMessage.content = buildImageGenerationPrompt(targetMessage.content, {
      hasReferenceImages,
    });
  }

  return upstreamMessages;
}

function buildImageGenerationPrompt(content, { hasReferenceImages = false } = {}) {
  const normalized = typeof content === "string" ? content.trim() : "";
  const promptBody = buildImagePromptBody(normalized, { hasReferenceImages });
  const directive = hasReferenceImages
    ? [
        "Generate or edit an image based on the request and the provided reference images.",
        "Return at least one image, not a text-only answer.",
        "Keep any text response brief.",
      ].join(" ")
    : [
        "Generate an image that matches the request.",
        "Return at least one image, not a text-only answer.",
        "Keep any text response brief.",
      ].join(" ");

  if (!promptBody) {
    return directive;
  }

  return `${promptBody}\n\n${directive}`;
}

function buildImagePromptBody(content, { hasReferenceImages = false } = {}) {
  const normalized = typeof content === "string" ? content.trim() : "";
  if (!normalized) {
    return hasReferenceImages
      ? "Edit the provided reference images into one coherent final image."
      : "Create one coherent image with a clean, polished composition.";
  }

  if (!isLikelyTopicOnlyImagePrompt(normalized)) {
    return normalized;
  }

  if (hasReferenceImages) {
    return [
      "Edit the provided reference images so they clearly express this concept:",
      normalized,
      "Use a clean composition, preserve coherence, and avoid excessive text.",
    ].join(" ");
  }

  return [
    "Generate a simple infographic about",
    normalized,
    "on a clean light background with minimal text.",
  ].join(" ");
}

function isLikelyTopicOnlyImagePrompt(content) {
  const normalized = String(content || "").trim();
  if (!normalized) {
    return false;
  }

  const tokenCount = normalized.split(/\s+/).filter(Boolean).length;
  const hasSentencePunctuation = /[,.!?;:，。！？；：、]/.test(normalized);
  const hasVisualKeyword =
    /(image|picture|photo|illustration|poster|logo|icon|banner|background|style|scene|render|design|product|portrait|generate|draw|create|edit|artwork|infographic|插画|海报|图像|图片|照片|背景|风格|场景|渲染|设计|生成|绘制|画|编辑|摄影|产品图|肖像|概念图|信息图|图标)/i.test(
      normalized
    );
  const hasDescriptiveKeyword =
    /(light|dark|minimal|clean|simple|modern|realistic|cinematic|white|black|blue|red|green|flat|3d|soft|dramatic|close-up|studio|浅色|深色|简洁|极简|现代|写实|电影感|白色|黑色|蓝色|红色|绿色|扁平|立体|柔和|特写|棚拍)/i.test(
      normalized
    );

  return !hasSentencePunctuation && !hasVisualKeyword && !hasDescriptiveKeyword && (
    normalized.length <= 24 || tokenCount <= 4
  );
}

function conversationWillContainImages(
  conversation,
  mode,
  nextUserAttachments = [],
  targetUserMessage = null
) {
  const currentMessages = Array.isArray(conversation?.messages) ? conversation.messages : [];
  const nextUserImageAttachments = (nextUserAttachments || []).filter(
    (attachment) => attachment?.kind === "image"
  );

  if (mode === "append") {
    return (
      currentMessages.some(
        (message) =>
          Array.isArray(message.attachments) &&
          message.attachments.some((attachment) => attachment?.kind === "image")
      ) ||
      nextUserImageAttachments.length > 0
    );
  }

  if (mode === "edit-latest-user" || mode === "edit-user-message") {
    if (!targetUserMessage) {
      return nextUserAttachments.length > 0;
    }

    const targetSequence = Number(targetUserMessage.sequence) || 0;
    return currentMessages.some((message) => {
      if ((Number(message.sequence) || 0) > targetSequence) {
        return false;
      }
      if (message.id === targetUserMessage.id) {
        return nextUserImageAttachments.length > 0;
      }
      return (
        Array.isArray(message.attachments) &&
        message.attachments.some((attachment) => attachment?.kind === "image")
      );
    });
  }

  return currentMessages.some(
    (message) =>
      Array.isArray(message.attachments) &&
      message.attachments.some((attachment) => attachment?.kind === "image")
  );
}

function extractVisualizationKindFromFence(rawLanguage) {
  const language = String(rawLanguage || "").trim().toLowerCase();
  if (!language) {
    return null;
  }

  if (language === "graph" || language === "geometry") {
    return language;
  }

  const firstToken = language.split(/[\s,_-]+/).find(Boolean) || "";
  if (firstToken === "graph" || firstToken === "geometry") {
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

function splitVisualizationBlocks(text) {
  const source = String(text || "");
  const pattern = /```([^\n`]*)\n([\s\S]*?)```/g;
  const cleanParts = [];
  const artifacts = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(source))) {
    const [rawBlock, rawLanguage, rawCode] = match;
    const kind = extractVisualizationKindFromFence(rawLanguage);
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

function stripVisualizationBlocksForPrompt(text) {
  return splitVisualizationBlocks(text).cleanContent;
}

function parseProblemBlueprintOutline(text) {
  const source = stripVisualizationBlocksForPrompt(text)
    .replace(/\r/g, "")
    .trim();
  if (!source) {
    return {
      entries: [],
      previewKinds: [],
    };
  }

  const headingPattern =
    /^(?:#{1,6}\s*)?(?:我会先把题目拆成这几个问题|我会这样展开|问题链|解题问题链|下面按这几个问题来推进)[:：]?\s*$/i;
  const diagramKinds = [];
  const diagramKindSet = new Set();
  const entries = [];

  for (const rawLine of source.split(/\n+/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || headingPattern.test(trimmed)) {
      continue;
    }

    const candidate = trimmed.replace(/^(?:[-*•])\s+/, "");
    let match = candidate.match(/^问题\s*(\d+)\s*[：:]\s*(.+)$/);
    if (match) {
      entries.push({
        type: "question",
        index: Number(match[1]),
        label: `问题 ${match[1]}`,
        text: match[2].trim(),
      });
      continue;
    }

    match = candidate.match(/^图\s*(\d+)\s*[（(]\s*(graph|geometry)\s*[）)]\s*[：:]\s*(.+)$/i);
    if (match) {
      const kind = match[2].toLowerCase();
      entries.push({
        type: "diagram",
        index: Number(match[1]),
        label: `图 ${match[1]}`,
        kind,
        text: match[3].trim(),
      });
      if (!diagramKindSet.has(kind)) {
        diagramKindSet.add(kind);
        diagramKinds.push(kind);
      }
      continue;
    }

    match = candidate.match(/^落点\s*[：:]\s*(.+)$/);
    if (match) {
      entries.push({ type: "landing", label: "落点", text: match[1].trim() });
    }
  }

  return {
    entries,
    previewKinds: diagramKinds,
  };
}

function isValidVisualizationJson(rawCode) {
  const source = String(rawCode || "").trim();
  if (!source) {
    return false;
  }

  try {
    const parsed = JSON.parse(source);
    return Boolean(parsed && typeof parsed === "object" && !Array.isArray(parsed));
  } catch (error) {
    return false;
  }
}

function buildArtifactPromptFromAssistantMessage(message, kind) {
  const cleaned = stripVisualizationBlocksForPrompt(message.content).trim();
  const bounded = cleaned.length > 9000 ? `${cleaned.slice(0, 9000)}\n\n[内容已截断]` : cleaned;
  const fence = kind === "graph" ? "```graph" : "```geometry";
  const rules =
    kind === "graph"
      ? [
          "只输出一个 graph fenced JSON 代码块，不要输出任何解释、标题或前后缀文本。",
          "优先用 canonical schema：version、viewport、axes、sliders、definitions、drawables。",
          "适合函数图、坐标系、抛物线、导数图像、参数滑块。",
          "不要把 graph 写成普通标题、普通段落或空代码块；必须返回完整合法 JSON。",
        ]
      : [
          "只输出一个 geometry fenced JSON 代码块，不要输出任何解释、标题或前后缀文本。",
          "优先用 canonical schema：version、viewport、objects。",
          "适合点、线、圆、多边形、圆锥曲线和可拖拽几何关系。",
          "不要把 geometry 写成普通标题、普通段落或空代码块；必须返回完整合法 JSON。",
        ];

  return [
    `请基于下面这条 assistant 回答，补充一个用于工作台的${kind === "graph" ? "函数图" : "动态几何"}配置。`,
    ...rules,
    `输出必须以 ${fence} 开始，并以 \`\`\` 结束。`,
    "不要返回 ASCII 字符画，不要返回普通 Markdown 表格，不要返回自然语言说明。",
    "",
    "参考回答：",
    bounded || "（原回答为空，请根据上下文生成一个最简配置）",
  ].join("\n");
}

function extractArtifactBlockFromResponse(text, kind, options = {}) {
  const requireValidJson = Boolean(options.requireValidJson);
  const { artifacts } = splitVisualizationBlocks(text);

  for (const artifact of artifacts) {
    if (artifact.kind !== kind) {
      continue;
    }

    const rawCode = String(artifact.rawCode || "").trim();
    if (requireValidJson && !isValidVisualizationJson(rawCode)) {
      continue;
    }

    return {
      kind: artifact.kind,
      rawCode,
      rawBlock: `\`\`\`${artifact.kind}\n${rawCode}\n\`\`\``,
    };
  }

  return null;
}

function replaceArtifactBlockInContent(existingContent, kind, fencedBlock) {
  const { cleanContent, artifacts } = splitVisualizationBlocks(existingContent);
  const preserved = artifacts
    .filter((artifact) => artifact.kind !== kind)
    .map((artifact) => artifact.rawBlock)
    .filter(Boolean);

  const parts = [];
  if (cleanContent) {
    parts.push(cleanContent);
  }
  preserved.forEach((block) => parts.push(block));
  if (fencedBlock) {
    parts.push(fencedBlock.trim());
  }

  return parts.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

async function generateArtifactBlockFromAssistantContent(content, kind, modelId, options = {}) {
  if (kind !== "graph" && kind !== "geometry") {
    throw new Error("artifact kind 必须是 graph 或 geometry");
  }

  const prompt = buildArtifactPromptFromAssistantMessage({ content }, kind);
  let completionText = "";
  let resolvedModelId = modelId || aiService.getDefaultModelId();

  const completion = await aiService.streamChatCompletion({
    modelId: resolvedModelId,
    messages: [{ role: "user", content: prompt }],
    signal: options.signal,
    onEvent: async (event) => {
      if (typeof event?.modelId === "string" && event.modelId.trim()) {
        resolvedModelId = event.modelId.trim();
      }

      if (event?.type === "delta") {
        completionText += event.chunk || "";
      }
    },
  });

  const finalText = completion?.content || completionText;
  const artifactBlock = extractArtifactBlockFromResponse(finalText, kind, {
    requireValidJson: true,
  });

  if (!artifactBlock) {
    throw new Error("模型未返回可识别的交互图配置，请重试");
  }

  return {
    artifactBlock,
    modelId: completion?.modelId || resolvedModelId,
  };
}

async function handleArtifactGeneration(request, response, conversationId, messageId) {
  const body = await readJsonBody(request);
  const kind = body?.kind;

  if (kind !== "graph" && kind !== "geometry") {
    sendJson(response, 400, { error: "artifact kind 必须是 graph 或 geometry" });
    return;
  }

  const conversation = store.getConversationDetail(conversationId);
  if (!conversation) {
    sendJson(response, 404, { error: "会话不存在" });
    return;
  }

  const targetMessage = conversation.messages.find((message) => message.id === messageId);
  if (!targetMessage) {
    sendJson(response, 404, { error: "目标消息不存在" });
    return;
  }

  if (targetMessage.role !== "assistant") {
    sendJson(response, 400, { error: "只能为 assistant 消息生成交互图" });
    return;
  }

  let resolvedModelId =
    targetMessage.modelId || conversation.modelId || aiService.getDefaultModelId();

  let generatedArtifact;
  try {
    generatedArtifact = await generateArtifactBlockFromAssistantContent(
      targetMessage.content,
      kind,
      resolvedModelId
    );
    resolvedModelId = generatedArtifact.modelId || resolvedModelId;
  } catch (error) {
    sendJson(response, 502, { error: error?.message || "模型未返回可识别的交互图配置，请重试" });
    return;
  }

  const nextContent = replaceArtifactBlockInContent(
    targetMessage.content,
    kind,
    generatedArtifact.artifactBlock.rawBlock
  );
  const updated = store.replaceAssistantMessageContent(conversationId, messageId, {
    content: nextContent,
    modelId: resolvedModelId,
  });

  if (!updated?.message) {
    sendJson(response, 500, { error: "交互图配置写回失败，请重试" });
    return;
  }

  sendJson(response, 200, {
    message: sanitizeMessageForClient(updated.message),
    conversationSummary: updated.conversationSummary,
  });
}

async function handleImageMessage(request, response, conversationId) {
  const body = await readJsonBody(request, { maxBytes: MAX_JSON_BODY_BYTES });
  const mode = body?.mode || "append";
  const targetMessageId =
    typeof body?.targetMessageId === "string" ? body.targetMessageId.trim() : "";
  const conversationBeforeMutation = store.getConversationDetail(conversationId);
  if (!conversationBeforeMutation) {
    throw createHttpError("会话不存在", 404);
  }

  const targetUserMessage = resolveEditableUserMessage(
    conversationBeforeMutation,
    mode,
    targetMessageId
  );
  const preparedAttachments = await prepareMessageAttachments({
    conversation: conversationBeforeMutation,
    rawAttachments: body?.attachments,
    mode,
    modelId: IMAGE_GENERATION_MODEL_ID,
    targetUserMessage,
    enforceModelImageSupport: false,
    allowDocuments: false,
  });

  let mutation;
  try {
    mutation = store.prepareStreamMutation(conversationId, {
      ...body,
      mode,
      composerMode: "image",
      targetMessageId,
      attachments: preparedAttachments.attachments,
    });
  } catch (error) {
    cleanupUploadedFiles(preparedAttachments.createdStoragePaths);
    throw error;
  }

  const upstreamMessages = buildImageUpstreamMessages(
    mutation.conversation,
    mutation.assistantMessageId
  );
  const userMessage =
    mutation.conversation.messages.find((message) => message.id === mutation.userMessageId) || null;
  const upstreamController = new AbortController();
  let closed = false;
  let finished = false;
  let outputStoragePaths = [];

  const handleClientDisconnect = () => {
    if (closed) {
      return;
    }

    closed = true;
    upstreamController.abort();
    if (!finished) {
      store.markAssistantStopped(conversationId, mutation.assistantMessageId, {
        content: "",
        modelId: IMAGE_GENERATION_MODEL_ID,
        attachments: [],
      });
    }
  };

  request.on("aborted", handleClientDisconnect);
  response.on("close", () => {
    if (!finished && !response.writableEnded) {
      handleClientDisconnect();
    }
  });

  try {
    const completion = await aiService.generateImage({
      messages: upstreamMessages,
      signal: upstreamController.signal,
    });

    if (closed) {
      cleanupUploadedFiles(outputStoragePaths);
      return;
    }

    const generatedAttachments = await persistGeneratedImageAttachments(
      conversationId,
      completion.images || []
    );
    outputStoragePaths = generatedAttachments
      .map((attachment) => attachment.storagePath)
      .filter(Boolean);
    const completionContent =
      typeof completion.content === "string" && completion.content.trim()
        ? completion.content.trim()
        : "";

    const completed = store.completeAssistantMessage(conversationId, mutation.assistantMessageId, {
      content: completionContent || "已生成图片，可继续描述你想调整的细节。",
      modelId:
        typeof completion.modelId === "string" && completion.modelId.trim()
          ? completion.modelId.trim()
          : IMAGE_GENERATION_MODEL_ID,
      attachments: generatedAttachments,
    });

    finished = true;
    sendJson(response, 200, {
      userMessage: sanitizeMessageForClient(userMessage),
      assistantMessage: sanitizeMessageForClient(completed.assistantMessage),
      conversationSummary: completed.conversationSummary,
    });
  } catch (error) {
    cleanupUploadedFiles(outputStoragePaths);

    if (upstreamController.signal.aborted || closed) {
      return;
    }

    store.markAssistantErrored(conversationId, mutation.assistantMessageId, {
      content: "",
      modelId: IMAGE_GENERATION_MODEL_ID,
      attachments: [],
      error: error?.message || `${IMAGE_GENERATION_MODEL_LABEL} 生成失败，请重试`,
    });

    throw error;
  }
}

async function handleMessageStream(request, response, conversationId) {
  const body = await readJsonBody(request, { maxBytes: MAX_JSON_BODY_BYTES });
  const mode = body?.mode || "append";
  const isProblemPlanControlMode =
    mode === "continue-problem-plan" ||
    mode === "continue-problem-blueprint" ||
    mode === "replan-problem";
  const composerMode =
    isProblemPlanControlMode || String(body?.composerMode || "").trim().toLowerCase() === "problem"
      ? "problem"
      : "chat";
  const requestedUseWebSearch = body?.useWebSearch !== false;
  const requestedForceWebSearch = body?.forceWebSearch === true;
  const targetMessageId =
    typeof body?.targetMessageId === "string" ? body.targetMessageId.trim() : "";
  const conversationBeforeMutation = store.getConversationDetail(conversationId);
  if (!conversationBeforeMutation) {
    const error = createHttpError("会话不存在", 404);
    throw error;
  }

  const problemPlanContext =
    mode === "continue-problem-plan" || mode === "replan-problem"
      ? resolveProblemPlanConversationContext(conversationBeforeMutation, targetMessageId)
      : null;
  const problemBlueprintContext =
    mode === "continue-problem-blueprint"
      ? resolveProblemBlueprintConversationContext(conversationBeforeMutation, targetMessageId)
      : null;
  if (
    (mode === "continue-problem-plan" || mode === "replan-problem") &&
    (!problemPlanContext || !problemPlanContext.userMessage)
  ) {
    throw createHttpError("题眼卡片不存在或已失效", 400);
  }
  if (mode === "continue-problem-blueprint" && (!problemBlueprintContext || !problemBlueprintContext.userMessage)) {
    throw createHttpError("问题链卡片不存在或已失效", 400);
  }

  const modelId = conversationBeforeMutation.modelId;
  const targetUserMessage = resolveEditableUserMessage(
    conversationBeforeMutation,
    mode,
    targetMessageId
  );
  const preparedAttachments = await prepareMessageAttachments({
    conversation: conversationBeforeMutation,
    rawAttachments: body?.attachments,
    mode,
    modelId,
    targetUserMessage,
  });

  if (
    !modelSupportsImageInput(modelId) &&
    conversationWillContainImages(
      conversationBeforeMutation,
      mode,
      preparedAttachments.attachments,
      targetUserMessage
    )
  ) {
    cleanupUploadedFiles(preparedAttachments.createdStoragePaths);
    throw createHttpError("当前模型不支持图片输入，请切换到 GPT-5.4 或 Gemini 3.1 Pro");
  }

  const forceWebSearch =
    requestedForceWebSearch &&
    canHonorForceWebSearch({
      composerMode,
      input: body?.input,
    });
  const forceWebSearchRefusalReason = requestedForceWebSearch
    ? getForceWebSearchRefusalReason({
        composerMode,
        input: body?.input,
      })
    : "";
  if (requestedForceWebSearch && forceWebSearchRefusalReason) {
    cleanupUploadedFiles(preparedAttachments.createdStoragePaths);
    throw createHttpError(forceWebSearchRefusalReason, 400);
  }
  const useWebSearch = requestedUseWebSearch || forceWebSearch;

  let mutation;
  try {
    mutation = store.prepareStreamMutation(conversationId, {
      ...body,
      mode,
      composerMode,
      targetMessageId,
      attachments: preparedAttachments.attachments,
    });
  } catch (error) {
    cleanupUploadedFiles(preparedAttachments.createdStoragePaths);
    throw error;
  }

  const assistantMessageAfterMutation =
    mutation.conversation.messages.find((message) => message.id === mutation.assistantMessageId) || null;
  const problemStage =
    assistantMessageAfterMutation?.messageKind === "problem_plan"
      ? "plan"
      : assistantMessageAfterMutation?.messageKind === "problem_blueprint"
        ? "blueprint"
        : "solve";
  const isProblemPlanStage = problemStage === "plan";
  const isProblemBlueprintStage = problemStage === "blueprint";
  const isProblemSolveStage = problemStage === "solve";
  const isProblemNonAnswerStage = isProblemPlanStage || isProblemBlueprintStage;
  const confirmedProblemPlan =
    mode === "continue-problem-plan"
      ? problemPlanContext?.planMessage?.content || ""
      : mode === "continue-problem-blueprint"
        ? problemBlueprintContext?.planMessage?.content || ""
        : "";
  const confirmedProblemBlueprint =
    mode === "continue-problem-blueprint"
      ? problemBlueprintContext?.blueprintMessage?.content || ""
      : "";
  const problemExecutionPlan = confirmedProblemPlan
    ? parseProblemPlanExecution(confirmedProblemPlan)
    : null;
  const blueprintVisualizationKind = isProblemBlueprintStage
    ? inferProblemBlueprintVisualizationKind(mutation.promptText || "", confirmedProblemPlan)
    : "none";
  const excludedMessageIds =
    mode === "continue-problem-blueprint"
      ? [
          problemBlueprintContext?.planMessage?.id,
          problemBlueprintContext?.blueprintMessage?.id,
        ].filter(Boolean)
      : mode === "continue-problem-plan" && problemPlanContext?.planMessage?.id
        ? [problemPlanContext.planMessage.id]
        : [];
  let upstreamMessages = enhanceUpstreamMessages(
    buildUpstreamMessages(mutation.conversation, mutation.assistantMessageId, {
      excludedMessageIds,
    }),
    isProblemPlanStage
      ? {
          problemStage: "plan",
          previousPlan: mode === "replan-problem" ? problemPlanContext?.planMessage?.content || "" : "",
        }
      : isProblemBlueprintStage
        ? {
            problemStage: "blueprint",
            confirmedPlan: confirmedProblemPlan,
            visualizationKind: blueprintVisualizationKind,
          }
      : {
          problemStage: "solve",
          confirmedPlan: confirmedProblemPlan,
          confirmedBlueprint: confirmedProblemBlueprint,
          executionPlan: problemExecutionPlan,
        }
  );
  const userMessage =
    mutation.conversation.messages.find((message) => message.id === mutation.userMessageId) || null;

  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  let closed = false;
  let finished = false;
  let assistantContent = "";
  let thinkingSummary = "";
  let thinkingRawSummary = "";
  let rawThinking = "";
  let resolvedModelId = mutation.modelId;
  let thinkingDone = false;
  let searchSources = [];
  let searchTriggered = false;
  let searchStatus = null;
  const thinkingMode = isProblemNonAnswerStage ? "none" : aiService.getThinkingMode(mutation.modelId);
  const upstreamController = new AbortController();
  const emitSearchStatus = (phase, query = "", message = "") => {
    const nextStatus = {
      phase: String(phase || "").trim(),
      query: String(query || "").trim(),
      message: String(message || "").trim(),
    };
    searchStatus = nextStatus;
    writeSse(response, "search_status", {
      assistantMessageId: mutation.assistantMessageId,
      ...nextStatus,
    });
    return nextStatus;
  };
  const finalizeAssistantContent = (value) => {
    if (isProblemPlanStage) {
      return normalizeProblemPlanMarkdown(value);
    }
    if (isProblemBlueprintStage) {
      return String(value || "").trim();
    }
    return String(value || "");
  };
  const finalizeThinkingSummary = (value) =>
    isProblemNonAnswerStage ? "" : distillReasoningText(value);

  const handleClientDisconnect = () => {
    if (closed) {
      return;
    }

    closed = true;
    upstreamController.abort();
    if (!finished) {
      store.markAssistantStopped(conversationId, mutation.assistantMessageId, {
        content: finalizeAssistantContent(assistantContent),
        modelId: resolvedModelId,
        thinkingSummary: finalizeThinkingSummary(thinkingSummary || rawThinking),
        sources: searchSources,
        searchStatus,
      });
    }
  };

  request.on("aborted", handleClientDisconnect);
  request.on("close", handleClientDisconnect);
  response.on("close", handleClientDisconnect);

  writeSse(response, "meta", {
    conversationId,
    userMessageId: mutation.userMessageId,
    userMessage: sanitizeMessageForClient(userMessage),
    assistantMessageId: mutation.assistantMessageId,
    modelId: mutation.modelId,
    thinkingMode,
  });

  if (useWebSearch && !isProblemNonAnswerStage) {
    const latestInput = userMessage?.content || mutation.promptText || "";
    const latestAttachments = Array.isArray(userMessage?.attachments) ? userMessage.attachments : [];
    const searchPlan =
      mode === "continue-problem-blueprint"
        ? resolveProblemPlanContinuationSearchPlan({
            input: latestInput,
            attachments: latestAttachments,
            executionPlan: problemExecutionPlan,
          })
        : resolveWebSearchPlan({
            composerMode: userMessage?.composerMode || composerMode,
            input: latestInput,
            attachments: latestAttachments,
            conversation: conversationBeforeMutation,
            forceWebSearch,
          });
    if (searchPlan.shouldSearch) {
      const query = searchPlan.query;
      if (query) {
        searchTriggered = true;
        const includeDomains = searchPlan.includeDomains;
        const topic = searchPlan.topic;
        const cacheKey = buildWebSearchCacheKey(query, topic, includeDomains);

        emitSearchStatus("searching", query, `正在联网核对来源：${query}`);

        try {
          const cachedSources = getCachedWebSearchResult(cacheKey);
          searchSources =
            cachedSources ||
            (await aiService.searchWeb({
              query,
              topic,
              includeDomains,
              signal: upstreamController.signal,
            }));

          if (closed) {
            return;
          }

          if (!cachedSources) {
            setCachedWebSearchResult(cacheKey, searchSources);
          }

          if (searchSources.length) {
            writeSse(response, "search_sources", {
              assistantMessageId: mutation.assistantMessageId,
              sources: searchSources,
            });
            emitSearchStatus("reading", query, "已读取网页来源，正在筛选并整理答案");
            upstreamMessages = buildSearchAugmentedMessages(
              upstreamMessages,
              buildSearchContextWithSources(searchSources)
            );
          } else {
            emitSearchStatus("fallback", query, "没有拿到足够相关的网页来源，已切回模型知识回答");
            upstreamMessages = buildSearchAugmentedMessages(
              upstreamMessages,
              buildSearchFallbackContext()
            );
          }
        } catch (error) {
          if (closed || error?.name === "AbortError") {
            return;
          }
          emitSearchStatus("fallback", query, "联网搜索暂时不可用，已切回模型知识回答");
          upstreamMessages = buildSearchAugmentedMessages(
            upstreamMessages,
            buildSearchFallbackContext()
          );
        }
      }
    }
  }

  if (closed) {
    return;
  }

  if (thinkingMode !== "none") {
    writeSse(response, "thinking_start", {
      assistantMessageId: mutation.assistantMessageId,
      thinkingMode,
    });
  }

  try {
    const completion = await aiService.streamChatCompletion({
      modelId: mutation.modelId,
      messages: upstreamMessages,
      signal: upstreamController.signal,
      onEvent: async (event) => {
        if (closed) {
          return;
        }

        if (typeof event?.modelId === "string" && event.modelId.trim()) {
          resolvedModelId = event.modelId.trim();
        }

        if (
          isProblemNonAnswerStage &&
          (event?.type === "thinking_delta" ||
            event?.type === "thinking_raw_delta" ||
            event?.type === "thinking_done")
        ) {
          return;
        }

        if (event?.type === "thinking_delta") {
          thinkingRawSummary += event.chunk || "";
          const nextSummary = distillReasoningText(thinkingRawSummary);
          const nextChunk =
            nextSummary && nextSummary.startsWith(thinkingSummary)
              ? nextSummary.slice(thinkingSummary.length)
              : nextSummary;

          if (nextChunk) {
            thinkingSummary = nextSummary;
            writeSse(response, "thinking_delta", {
              assistantMessageId: mutation.assistantMessageId,
              chunk: nextChunk,
            });
          }
          return;
        }

        if (event?.type === "thinking_raw_delta") {
          rawThinking += event.chunk || "";
          const nextSummary = distillReasoningText(rawThinking);
          const nextChunk =
            nextSummary && nextSummary.startsWith(thinkingSummary)
              ? nextSummary.slice(thinkingSummary.length)
              : nextSummary;
          const shouldEmitThinkingChunk =
            Boolean(nextChunk) &&
            (!thinkingSummary
              ? nextSummary.length >= 40 || /[\n。！？.!?：:]$/.test(nextSummary)
              : nextChunk.length >= 64 || /[\n。！？.!?：:]$/.test(nextChunk));
          if (shouldEmitThinkingChunk) {
            thinkingSummary = nextSummary;
            writeSse(response, "thinking_delta", {
              assistantMessageId: mutation.assistantMessageId,
              chunk: nextChunk,
            });
          }
          return;
        }

        if (event?.type === "thinking_done") {
          const finalSummary = distillReasoningText(
            typeof event.summary === "string" && event.summary.trim()
              ? event.summary
              : thinkingRawSummary || rawThinking || thinkingSummary
          );
          if (finalSummary) {
            thinkingSummary = finalSummary;
          }
          if (!thinkingDone) {
            thinkingDone = true;
            writeSse(response, "thinking_done", {
              assistantMessageId: mutation.assistantMessageId,
              summary: thinkingSummary,
            });
          }
          return;
        }

        if (event?.type === "delta") {
          assistantContent += event.chunk || "";
          writeSse(response, "delta", {
            assistantMessageId: mutation.assistantMessageId,
            chunk: event.chunk || "",
          });
        }
      },
    });

    if (thinkingMode !== "none" && !thinkingDone) {
      const finalThinkingSummary = distillReasoningText(
        completion.thinkingSummary || thinkingRawSummary || thinkingSummary || rawThinking
      );
      thinkingSummary = finalThinkingSummary;
      thinkingDone = true;
      writeSse(response, "thinking_done", {
        assistantMessageId: mutation.assistantMessageId,
        summary: finalThinkingSummary,
      });
    }

    let finalizedAssistantContent = finalizeAssistantContent(completion.content || assistantContent);
    let finalizedModelId = completion.modelId || resolvedModelId;
    if (isProblemPlanStage) {
      finalizedAssistantContent = stripVisualizationBlocksForPrompt(finalizedAssistantContent).trim();
    }
    if (isProblemSolveStage) {
      finalizedAssistantContent = stripVisualizationBlocksForPrompt(finalizedAssistantContent).trim();
    }
    if (isProblemBlueprintStage) {
      const blueprintOutline = parseProblemBlueprintOutline(finalizedAssistantContent);
      for (const kind of blueprintOutline.previewKinds) {
        const existingArtifact = extractArtifactBlockFromResponse(finalizedAssistantContent, kind, {
          requireValidJson: true,
        });
        if (existingArtifact) {
          continue;
        }

        try {
          const generatedArtifact = await generateArtifactBlockFromAssistantContent(
            finalizedAssistantContent ||
              confirmedProblemPlan ||
              userMessage?.content ||
              mutation.promptText ||
              "",
            kind,
            finalizedModelId,
            { signal: upstreamController.signal }
          );
          finalizedAssistantContent = replaceArtifactBlockInContent(
            finalizedAssistantContent,
            kind,
            generatedArtifact.artifactBlock.rawBlock
          );
          finalizedModelId = generatedArtifact.modelId || finalizedModelId;
        } catch (error) {
          console.error("Blueprint visualization generation failed", error);
        }
      }
    }

    const completed = store.completeAssistantMessage(conversationId, mutation.assistantMessageId, {
      content: finalizedAssistantContent,
      modelId: finalizedModelId,
      thinkingSummary: finalizeThinkingSummary(
        completion.thinkingSummary || thinkingRawSummary || thinkingSummary || rawThinking
      ),
      sources: searchSources,
      searchStatus:
        searchTriggered && searchSources.length
          ? {
              phase: "complete",
              query: searchStatus?.query || "",
              message: `已联网核对并整理 ${searchSources.length} 个网页来源`,
            }
          : searchStatus,
    });

    finished = true;
    if (searchTriggered && searchSources.length) {
      emitSearchStatus(
        "complete",
        searchStatus?.query || "",
        `已联网核对并整理 ${searchSources.length} 个网页来源`
      );
    }
    writeSse(response, "done", {
      assistantMessage: sanitizeMessageForClient(completed.assistantMessage),
      conversationSummary: completed.conversationSummary,
    });
    response.end();
  } catch (error) {
    if (closed || error?.name === "AbortError") {
      return;
    }

    if (!closed) {
      const failed = store.markAssistantErrored(conversationId, mutation.assistantMessageId, {
        content: finalizeAssistantContent(assistantContent),
        modelId: resolvedModelId,
        thinkingSummary: finalizeThinkingSummary(thinkingSummary || rawThinking),
        sources: searchSources,
        searchStatus,
        error: error?.message || "当前回复未能完成生成，请重试。",
      });
      finished = true;
      if (thinkingMode !== "none" && !thinkingDone) {
        thinkingDone = true;
        writeSse(response, "thinking_done", {
          assistantMessageId: mutation.assistantMessageId,
          summary: thinkingSummary || distillReasoningText(rawThinking),
        });
      }
      writeSse(response, "error", {
        assistantMessageId: mutation.assistantMessageId,
        error: failed.assistantMessage?.error || error?.message || "当前回复未能完成生成，请重试。",
      });
      response.end();
    }
  }
}

async function serveStaticAsset(request, response, pathname) {
  const relativePath = pathname === "/" ? "/index.html" : pathname;
  if (!isPublicStaticPath(relativePath)) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not Found");
    return;
  }
  const safePath = path
    .normalize(relativePath)
    .replace(/^(\.\.[/\\])+/, "")
    .replace(/^[/\\]+/, "");
  const filePath = path.join(ROOT_DIR, safePath);

  if (!filePath.startsWith(ROOT_DIR)) {
    response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Forbidden");
    return;
  }

  let stat;
  try {
    stat = await fsp.stat(filePath);
  } catch (error) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not Found");
    return;
  }

  if (stat.isDirectory()) {
    return serveStaticAsset(request, response, path.posix.join(relativePath, "index.html"));
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeType = MIME_TYPES[ext] || "application/octet-stream";
  const headers = {
    "Content-Type": mimeType,
    "Content-Length": stat.size,
    "Last-Modified": stat.mtime.toUTCString(),
  };

  if (STATIC_PUBLIC_FILES.has(relativePath)) {
    headers["Cache-Control"] = "no-store, no-cache, must-revalidate";
    headers.Pragma = "no-cache";
    headers.Expires = "0";
  } else {
    headers["Cache-Control"] = "public, max-age=31536000, immutable";
  }

  response.writeHead(200, headers);

  if (request.method === "HEAD") {
    response.end();
    return;
  }
  fs.createReadStream(filePath).pipe(response);
}

async function readRawBody(request, options = {}) {
  const maxBytes = Number.isFinite(Number(options.maxBytes))
    ? Math.max(1, Number(options.maxBytes))
    : MAX_JSON_BODY_BYTES;
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > maxBytes) {
      const tooLargeError = new Error("请求体过大");
      tooLargeError.statusCode = 413;
      tooLargeError.expose = true;
      throw tooLargeError;
    }
    chunks.push(chunk);
  }

  return chunks.length ? Buffer.concat(chunks) : Buffer.alloc(0);
}

function parseContentDisposition(headerValue) {
  const source = String(headerValue || "");
  return {
    name: source.match(/name="([^"]*)"/i)?.[1] || "",
    fileName: source.match(/filename="([^"]*)"/i)?.[1] || "",
  };
}

async function readMultipartFormData(request, options = {}) {
  const contentType = String(request.headers["content-type"] || "");
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  const boundary = boundaryMatch?.[1] || boundaryMatch?.[2] || "";
  if (!boundary) {
    throw createHttpError("缺少 multipart boundary");
  }

  const bodyBuffer = await readRawBody(request, options);
  if (!bodyBuffer.length) {
    return [];
  }

  const raw = bodyBuffer.toString("latin1");
  const marker = `--${boundary}`;
  const segments = raw.split(marker);
  const parts = [];

  segments.forEach((segment) => {
    const normalizedSegment = segment.replace(/^\r\n/, "");
    if (!normalizedSegment || normalizedSegment === "--" || normalizedSegment === "--\r\n") {
      return;
    }

    const trimmedSegment = normalizedSegment.replace(/\r\n$/, "").replace(/--$/, "");
    const headerEndIndex = trimmedSegment.indexOf("\r\n\r\n");
    if (headerEndIndex === -1) {
      return;
    }

    const rawHeaders = trimmedSegment.slice(0, headerEndIndex);
    const rawContent = trimmedSegment.slice(headerEndIndex + 4);
    const headers = {};

    rawHeaders.split("\r\n").forEach((line) => {
      const separatorIndex = line.indexOf(":");
      if (separatorIndex <= 0) {
        return;
      }
      const key = line.slice(0, separatorIndex).trim().toLowerCase();
      const value = line.slice(separatorIndex + 1).trim();
      headers[key] = value;
    });

    const disposition = parseContentDisposition(headers["content-disposition"] || "");
    parts.push({
      name: disposition.name,
      fileName: disposition.fileName,
      mimeType: normalizeMimeType(headers["content-type"] || "", disposition.fileName || ""),
      buffer: Buffer.from(rawContent, "latin1"),
    });
  });

  return parts;
}

async function readJsonBody(request, options = {}) {
  const bodyBuffer = await readRawBody(request, options);
  if (!bodyBuffer.length) {
    return {};
  }

  try {
    return JSON.parse(bodyBuffer.toString("utf8"));
  } catch (error) {
    const parseError = new Error("请求体不是有效的 JSON");
    parseError.statusCode = 400;
    parseError.expose = true;
    throw parseError;
  }
}

function sendJson(response, statusCode, payload) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.end(JSON.stringify(payload));
}

function writeSse(response, event, payload) {
  response.write(`event: ${event}\n`);
  response.write(`data: ${JSON.stringify(payload)}\n\n`);
}



