const fs = require("fs");
const path = require("path");

const chromeHost = process.env.WORKBENCH_CHROME_HOST || "http://127.0.0.1:9223";
const baseUrl = process.env.WORKBENCH_BASE_URL || "http://127.0.0.1:3000";
const accessPassword = process.env.WORKBENCH_ACCESS_PASSWORD || "";
const screenshotDir = path.join(process.cwd(), "tmp-browser-check");
const summaryPath = path.join(screenshotDir, "auto-task-router-summary.json");

fs.mkdirSync(screenshotDir, { recursive: true });

class BrowserCDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.sessionEvents = new Map();
    this.rootEvents = new Map();
    this.consoleEntries = [];
    this.pageErrors = [];
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("connect timeout")), 10000);
      this.ws.addEventListener("open", () => {
        clearTimeout(timer);
        resolve();
      });
      this.ws.addEventListener("error", (event) => {
        clearTimeout(timer);
        reject(event.error || new Error("ws error"));
      });
    });

    this.ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) {
          return;
        }
        this.pending.delete(message.id);
        if (message.error) {
          pending.reject(new Error(message.error.message || "CDP error"));
        } else {
          pending.resolve(message.result || {});
        }
        return;
      }

      if (message.method === "Runtime.consoleAPICalled") {
        this.consoleEntries.push({
          sessionId: message.sessionId || null,
          type: message.params?.type || "",
          text: (message.params?.args || [])
            .map((arg) => arg.value ?? arg.description ?? "")
            .join(" "),
        });
      }

      if (message.method === "Log.entryAdded") {
        const entry = message.params?.entry || {};
        this.pageErrors.push({
          sessionId: message.sessionId || null,
          level: entry.level || "",
          text: entry.text || "",
          source: entry.source || "",
        });
      }

      const key = message.sessionId ? `${message.sessionId}:${message.method}` : message.method;
      const handlers = (message.sessionId ? this.sessionEvents : this.rootEvents).get(key);
      if (handlers) {
        for (const handler of handlers) {
          handler(message.params || {}, message);
        }
      }
    });
  }

  async close() {
    if (!this.ws) {
      return;
    }

    const ws = this.ws;
    this.ws = null;
    await new Promise((resolve) => {
      const finalize = () => resolve();
      ws.addEventListener("close", finalize, { once: true });
      try {
        ws.close();
      } catch (error) {
        resolve();
      }
      setTimeout(resolve, 1000);
    });
  }

  on(method, handler, sessionId = null) {
    const key = sessionId ? `${sessionId}:${method}` : method;
    const map = sessionId ? this.sessionEvents : this.rootEvents;
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key).push(handler);
  }

  async send(method, params = {}, sessionId = null) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) {
      payload.sessionId = sessionId;
    }

    const promise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout for ${method}`));
        }
      }, 20000);

      this.pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
    });

    this.ws.send(JSON.stringify(payload));
    return promise;
  }

  async evaluate(sessionId, expression, options = {}) {
    const result = await this.send(
      "Runtime.evaluate",
      {
        expression,
        awaitPromise: options.awaitPromise !== false,
        returnByValue: options.returnByValue !== false,
      },
      sessionId
    );

    if (result.exceptionDetails) {
      const exception = result.exceptionDetails.exception;
      const description =
        exception?.description ||
        exception?.value ||
        result.exceptionDetails.text ||
        JSON.stringify(result.exceptionDetails);
      throw new Error(description);
    }

    return result.result ? result.result.value : undefined;
  }

  async waitForSelector(sessionId, selector, timeout = 30000) {
    const startedAt = Date.now();
    while (Date.now() - startedAt <= timeout) {
      try {
        const found = await this.evaluate(
          sessionId,
          `(() => Boolean(document.querySelector(${JSON.stringify(selector)})))()`
        );
        if (found) {
          return true;
        }
      } catch (error) {
        // Ignore transient execution-context failures.
      }
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    throw new Error(`timeout waiting selector: ${selector}`);
  }

  async waitForFunction(sessionId, expression, timeout = 30000) {
    const startedAt = Date.now();
    while (Date.now() - startedAt <= timeout) {
      try {
        const matched = await this.evaluate(sessionId, `(() => Boolean(${expression}))()`);
        if (matched) {
          return true;
        }
      } catch (error) {
        // Ignore transient execution-context failures.
      }
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
    throw new Error(`timeout waiting expression: ${expression}`);
  }

  async click(sessionId, selector) {
    return this.evaluate(
      sessionId,
      `(() => {
        const element = document.querySelector(${JSON.stringify(selector)});
        if (!element) {
          throw new Error('missing selector: ' + ${JSON.stringify(selector)});
        }
        element.click();
        return true;
      })()`
    );
  }

  async setValue(sessionId, selector, value) {
    return this.evaluate(
      sessionId,
      `(() => {
        const element = document.querySelector(${JSON.stringify(selector)});
        if (!element) {
          throw new Error('missing selector: ' + ${JSON.stringify(selector)});
        }
        const prototype = Object.getPrototypeOf(element);
        const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
        if (descriptor && descriptor.set) {
          descriptor.set.call(element, ${JSON.stringify(value)});
        } else {
          element.value = ${JSON.stringify(value)};
        }
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        return element.value;
      })()`
    );
  }

  async screenshot(sessionId, fileName) {
    const metrics = await this.send("Page.getLayoutMetrics", {}, sessionId);
    const width = Math.max(1440, Math.ceil(metrics.contentSize.width));
    const height = Math.max(960, Math.ceil(metrics.contentSize.height));
    const data = await this.send(
      "Page.captureScreenshot",
      {
        format: "png",
        captureBeyondViewport: true,
        clip: {
          x: 0,
          y: 0,
          width,
          height,
          scale: 1,
        },
      },
      sessionId
    );

    const filePath = path.join(screenshotDir, fileName);
    fs.writeFileSync(filePath, Buffer.from(data.data, "base64"));
    return filePath;
  }
}

function createLoadWaiter(browser, sessionId) {
  return new Promise((resolve) => browser.on("Page.loadEventFired", resolve, sessionId));
}

function sanitizeErrors(entries) {
  return (entries || []).filter((entry) => {
    const text = String(entry?.text || "");
    return !/favicon/i.test(text);
  });
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function unlockWorkbenchIfNeeded(browser, sessionId) {
  const gateVisible = await browser.evaluate(
    sessionId,
    `(() => Boolean(document.querySelector('#authGate') && !document.querySelector('#authGate').hidden))()`
  );

  if (!gateVisible) {
    return false;
  }

  if (!accessPassword) {
    throw new Error("auth gate is visible but WORKBENCH_ACCESS_PASSWORD is not set");
  }

  await browser.waitForSelector(sessionId, "#authPasswordInput", 10000);
  await browser.setValue(sessionId, "#authPasswordInput", accessPassword);
  await browser.click(sessionId, "#authSubmitButton");
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const gate = document.querySelector('#authGate');
      const input = document.querySelector('#composerInput');
      return Boolean((!gate || gate.hidden) && input && !input.disabled);
    })()`,
    20000
  );

  return true;
}

function assertCondition(condition, message, details = {}) {
  if (!condition) {
    const error = new Error(message);
    error.details = details;
    throw error;
  }
}

async function installRouteTestHooks(browser, sessionId) {
  return browser.evaluate(
    sessionId,
    `(() => {
      const now = () => new Date().toISOString();

      const buildConversation = (modelId) => ({
        id: 'mock-conversation-' + Math.random().toString(36).slice(2, 10),
        title: 'New chat',
        updatedAt: now(),
        createdAt: now(),
        modelId: modelId || 'gpt-5.4-2026-03-05',
        folderId: null,
        folderName: '',
        isFavorited: false,
        tags: [],
        lastMessagePreview: '',
        messages: [],
      });

      const simplifyPayload = (payload) => ({
        mode: payload?.mode || '',
        input: payload?.input || '',
        composerMode: payload?.composerMode || '',
        forceWebSearch: Boolean(payload?.forceWebSearch),
        targetMessageId: payload?.targetMessageId || '',
        attachments: Array.isArray(payload?.attachments)
          ? payload.attachments.map((attachment) => ({
              kind: attachment?.kind || '',
              name: attachment?.name || '',
              mimeType: attachment?.mimeType || '',
            }))
          : [],
        assistantMessageKind: payload?.assistantMessage?.messageKind || '',
        assistantModelId: payload?.assistantMessage?.modelId || '',
      });

      runtime.prefersReducedMotion = true;

      globalThis.__autoRouteTest = {
        calls: [],
        resetWorkspace() {
          state.conversations = [];
          state.organization = { folders: [], tags: [] };
          state.activeConversationId = null;
          state.workspaceView = 'chat';
          state.sidebarFilter = 'all';
          state.sidebarFolderId = 'all';
          state.sidebarTagId = null;
          state.historyQuery = '';
          state.historySort = 'updated-desc';
          state.historyFolderId = 'all';
          state.historyTagId = null;
          state.historyScope = 'all';
          state.historyFolderMenuOpen = false;
          state.sidebarMoreMenuOpen = false;
          state.promptPanelOpen = false;
          state.workbenchPanelOpen = false;
          state.mobileSidebarOpen = false;
          state.editingMessageId = null;
          state.insightPanels = {};
          state.thinkingPanels = {};
          state.composerText = '';
          state.composerMode = 'chat';
          state.composerAutoRouteDismissedSignature = '';
          state.selectedComposerTemplate = null;
          state.composerToolMenuOpen = false;
          state.composerAttachments = [];
          state.composerFocused = false;
          state.threadLoadingConversationId = null;
          state.streamingTask = null;
          state.bootstrapPending = false;
          runtime.composerSending = false;
          runtime.composerSendingText = '';
          runtime.homeConversationTransition = {
            phase: 'idle',
            text: '',
            hideRealUserBubble: false,
          };
          runtime.transitionOverlay = { visible: false };
          runtime.firstMessageTransitionIds = {
            userMessageId: null,
            assistantMessageId: null,
          };
          globalThis.__autoRouteTest.calls = [];
          saveAndRender();
          return true;
        },
      };

      createConversationRemote = async function createMockConversationRemote(modelId) {
        return replaceConversation(buildConversation(modelId || state.activeModelId));
      };

      streamConversationReply = async function streamConversationReplyMock(conversation, payload) {
        globalThis.__autoRouteTest.calls.push({
          kind: 'stream',
          conversationId: conversation?.id || '',
          payload: simplifyPayload(payload),
        });
        if (payload?.assistantMessage) {
          payload.assistantMessage.status = 'done';
          payload.assistantMessage.content = 'mock stream response';
        }
        saveAndRender();
      };

      completeStructuredProblemStage = async function completeStructuredProblemStageMock(
        conversation,
        payload
      ) {
        globalThis.__autoRouteTest.calls.push({
          kind: 'problem',
          conversationId: conversation?.id || '',
          payload: simplifyPayload(payload),
        });
        if (payload?.assistantMessage) {
          payload.assistantMessage.status = 'done';
          payload.assistantMessage.content = 'mock problem response';
        }
        saveAndRender();
      };

      generateImageConversationReply = async function generateImageConversationReplyMock(
        conversation,
        payload
      ) {
        globalThis.__autoRouteTest.calls.push({
          kind: 'image',
          conversationId: conversation?.id || '',
          payload: simplifyPayload(payload),
        });
        if (payload?.assistantMessage) {
          payload.assistantMessage.status = 'done';
          payload.assistantMessage.attachments = [
            {
              kind: 'image',
              name: 'mock-image.png',
              mimeType: 'image/png',
              url: 'https://example.com/mock-image.png',
            },
          ];
        }
        saveAndRender();
      };

      return {
        ready: true,
        sendPromptType: typeof sendPrompt,
        createConversationRemoteType: typeof createConversationRemote,
        streamConversationReplyType: typeof streamConversationReply,
      };
    })()`
  );
}

async function resetWorkspace(browser, sessionId) {
  await browser.evaluate(
    sessionId,
    `(() => {
      if (!globalThis.__autoRouteTest?.resetWorkspace) {
        throw new Error('auto route test hooks missing');
      }
      return globalThis.__autoRouteTest.resetWorkspace();
    })()`
  );

  await browser.waitForFunction(
    sessionId,
    `(() => {
      const input = document.querySelector('#composerInput');
      const pill = document.querySelector('#composerModePill');
      return (
        Boolean(input) &&
        input.value === '' &&
        document.body.classList.contains('body--workspace-empty') &&
        (!pill || pill.hidden)
      );
    })()`,
    15000
  );
}

async function readComposerState(browser, sessionId) {
  return browser.evaluate(
    sessionId,
    `(() => ({
      input: document.querySelector('#composerInput')?.value || '',
      pillVisible: Boolean(document.querySelector('#composerModePill') && !document.querySelector('#composerModePill').hidden),
      pillText: document.querySelector('#composerModePill')?.textContent?.replace(/\\s+/g, ' ').trim() || '',
      pillClassName: document.querySelector('#composerModePill')?.className || '',
      status: document.querySelector('#composerStatus')?.textContent?.trim() || '',
      hint: document.querySelector('#composerHint')?.textContent?.trim() || '',
      submitLabel: document.querySelector('#composerSubmitLabel')?.textContent?.trim() || '',
      submitTitle: document.querySelector('#composerSubmit')?.getAttribute('title') || '',
      templatePillVisible: Boolean(document.querySelector('#composerTemplatePill') && !document.querySelector('#composerTemplatePill').hidden),
      selectedTemplateId: typeof state !== 'undefined' && state.selectedComposerTemplate ? state.selectedComposerTemplate.id || '' : '',
      stateComposerMode: typeof state !== 'undefined' ? state.composerMode : '',
    }))()`
  );
}

async function waitForCapturedCall(browser, sessionId, timeout = 10000) {
  await browser.waitForFunction(
    sessionId,
    `(() => Array.isArray(globalThis.__autoRouteTest?.calls) && globalThis.__autoRouteTest.calls.length > 0)()`,
    timeout
  );

  return browser.evaluate(
    sessionId,
    `(() => globalThis.__autoRouteTest.calls[globalThis.__autoRouteTest.calls.length - 1])()`
  );
}

async function runAutoRouteCase(browser, sessionId, summary, testCase) {
  await resetWorkspace(browser, sessionId);
  await browser.setValue(sessionId, "#composerInput", testCase.prompt);
  await browser.waitForFunction(
    sessionId,
    testCase.waitExpression,
    10000
  );

  const beforeSubmit = await readComposerState(browser, sessionId);
  await delay(220);
  summary.screenshots[testCase.name] = await browser.screenshot(
    sessionId,
    `${testCase.name}.png`
  );

  assertCondition(beforeSubmit.pillVisible, `${testCase.name}: auto-route pill should be visible`, {
    beforeSubmit,
  });
  assertCondition(beforeSubmit.pillText.includes(testCase.expected.pillText), `${testCase.name}: unexpected pill text`, {
    beforeSubmit,
    expected: testCase.expected,
  });
  assertCondition(beforeSubmit.status.includes(testCase.expected.statusText), `${testCase.name}: unexpected status text`, {
    beforeSubmit,
    expected: testCase.expected,
  });
  assertCondition(beforeSubmit.submitLabel === testCase.expected.submitLabel, `${testCase.name}: unexpected submit label`, {
    beforeSubmit,
    expected: testCase.expected,
  });
  assertCondition(beforeSubmit.stateComposerMode === "chat", `${testCase.name}: explicit composer mode should stay chat`, {
    beforeSubmit,
  });
  assertCondition(/is-auto/.test(beforeSubmit.pillClassName), `${testCase.name}: auto-route pill missing is-auto class`, {
    beforeSubmit,
  });

  await browser.click(sessionId, "#composerSubmit");
  const capturedCall = await waitForCapturedCall(browser, sessionId);

  assertCondition(capturedCall?.kind === testCase.expected.callKind, `${testCase.name}: unexpected route target`, {
    capturedCall,
    expected: testCase.expected,
  });
  assertCondition(
    capturedCall?.payload?.composerMode === testCase.expected.composerMode,
    `${testCase.name}: unexpected composerMode in payload`,
    {
      capturedCall,
      expected: testCase.expected,
    }
  );
  assertCondition(
    Boolean(capturedCall?.payload?.forceWebSearch) === Boolean(testCase.expected.forceWebSearch),
    `${testCase.name}: unexpected forceWebSearch in payload`,
    {
      capturedCall,
      expected: testCase.expected,
    }
  );

  if (testCase.expected.assistantMessageKind) {
    assertCondition(
      capturedCall?.payload?.assistantMessageKind === testCase.expected.assistantMessageKind,
      `${testCase.name}: unexpected assistant message kind`,
      {
        capturedCall,
        expected: testCase.expected,
      }
    );
  }

  summary.cases.push({
    name: testCase.name,
    prompt: testCase.prompt,
    beforeSubmit,
    capturedCall,
  });
}

async function runHeroTemplateRouteCase(browser, sessionId, summary) {
  await resetWorkspace(browser, sessionId);
  await browser.click(sessionId, '[data-template-tool="fact-check"]');
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const pill = document.querySelector('#composerModePill');
      const input = document.querySelector('#composerInput')?.value || '';
      return Boolean(
        pill &&
        !pill.hidden &&
        input.length > 0 &&
        typeof state !== 'undefined' &&
        state.selectedComposerTemplate &&
        state.selectedComposerTemplate.id === 'fact-check'
      );
    })()`,
    10000
  );

  const beforeSubmit = await readComposerState(browser, sessionId);
  await delay(220);
  summary.screenshots.heroTemplate = await browser.screenshot(sessionId, "auto-route-hero-template.png");

  assertCondition(beforeSubmit.selectedTemplateId === "fact-check", "hero-template-route: template selection missing", {
    beforeSubmit,
  });
  assertCondition(beforeSubmit.pillVisible, "hero-template-route: route pill should stay visible", {
    beforeSubmit,
  });
  assertCondition(beforeSubmit.stateComposerMode === "chat", "hero-template-route: composer mode should remain chat", {
    beforeSubmit,
  });

  await browser.click(sessionId, "#composerSubmit");
  const capturedCall = await waitForCapturedCall(browser, sessionId);
  assertCondition(capturedCall?.kind === "stream", "hero-template-route: unexpected route target", {
    capturedCall,
  });
  assertCondition(capturedCall?.payload?.composerMode === "chat", "hero-template-route: unexpected composerMode", {
    capturedCall,
  });
  assertCondition(Boolean(capturedCall?.payload?.forceWebSearch), "hero-template-route: forceWebSearch should be true", {
    capturedCall,
  });

  summary.cases.push({
    name: "hero-template-route",
    beforeSubmit,
    capturedCall,
  });
}

async function runToolMenuIntentCase(browser, sessionId, summary) {
  await resetWorkspace(browser, sessionId);
  await browser.setValue(sessionId, "#composerInput", "帮我比较 Claude Code 和 ChatGPT 桌面工作台的定位差异");
  await browser.click(sessionId, "#composerAttachmentButton");
  await browser.waitForSelector(sessionId, '[data-composer-tool-action="research"]', 10000);
  await browser.click(sessionId, '[data-composer-tool-action="research"]');
  await browser.waitForFunction(
    sessionId,
    `(() => Boolean(
      typeof state !== 'undefined' &&
      state.selectedComposerTemplate &&
      state.selectedComposerTemplate.id === 'deep-research' &&
      document.querySelector('#composerModePill') &&
      !document.querySelector('#composerModePill').hidden
    ))()`,
    10000
  );

  const beforeSubmit = await readComposerState(browser, sessionId);
  await delay(220);
  summary.screenshots.toolMenuResearch = await browser.screenshot(sessionId, "auto-route-tool-menu-research.png");

  assertCondition(beforeSubmit.selectedTemplateId === "deep-research", "tool-menu-research: template selection missing", {
    beforeSubmit,
  });
  assertCondition(beforeSubmit.pillVisible, "tool-menu-research: route pill should be visible", {
    beforeSubmit,
  });
  assertCondition(beforeSubmit.stateComposerMode === "chat", "tool-menu-research: composer mode should remain chat", {
    beforeSubmit,
  });

  await browser.click(sessionId, "#composerSubmit");
  const capturedCall = await waitForCapturedCall(browser, sessionId);
  assertCondition(capturedCall?.kind === "stream", "tool-menu-research: unexpected route target", {
    capturedCall,
  });
  assertCondition(capturedCall?.payload?.composerMode === "chat", "tool-menu-research: unexpected composerMode", {
    capturedCall,
  });
  assertCondition(Boolean(capturedCall?.payload?.forceWebSearch), "tool-menu-research: forceWebSearch should be true", {
    capturedCall,
  });

  summary.cases.push({
    name: "tool-menu-research",
    beforeSubmit,
    capturedCall,
  });
}

async function runDismissCase(browser, sessionId, summary) {
  const prompt = "请核查一下 OpenAI 最新 GPT-5.4 定价，并给我来源";
  await resetWorkspace(browser, sessionId);
  await browser.setValue(sessionId, "#composerInput", prompt);
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const pill = document.querySelector('#composerModePill');
      const submitLabel = document.querySelector('#composerSubmitLabel')?.textContent?.trim() || '';
      return Boolean(pill && !pill.hidden && pill.textContent.includes('自动联网核对') && submitLabel === '核对');
    })()`,
    10000
  );

  const beforeDismiss = await readComposerState(browser, sessionId);
  await browser.click(sessionId, "#composerModePill");
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const pill = document.querySelector('#composerModePill');
      const status = document.querySelector('#composerStatus')?.textContent?.trim() || '';
      const submitLabel = document.querySelector('#composerSubmitLabel')?.textContent?.trim() || '';
      return Boolean(
        pill &&
        pill.hidden &&
        !status.includes('自动路由：联网核对') &&
        submitLabel === '发送'
      );
    })()`,
    10000
  );

  const afterDismiss = await readComposerState(browser, sessionId);
  summary.screenshots.dismissed = await browser.screenshot(sessionId, "auto-route-dismissed.png");

  assertCondition(!afterDismiss.pillVisible, "dismiss-search: pill should be hidden after dismissal", {
    beforeDismiss,
    afterDismiss,
  });
  assertCondition(afterDismiss.stateComposerMode === "chat", "dismiss-search: explicit mode should remain chat", {
    beforeDismiss,
    afterDismiss,
  });
  assertCondition(afterDismiss.submitLabel === "发送", "dismiss-search: submit label should fall back to send", {
    beforeDismiss,
    afterDismiss,
  });

  await browser.click(sessionId, "#composerSubmit");
  const capturedCall = await waitForCapturedCall(browser, sessionId);
  assertCondition(capturedCall?.kind === "stream", "dismiss-search: unexpected route target", {
    capturedCall,
  });
  assertCondition(capturedCall?.payload?.composerMode === "chat", "dismiss-search: unexpected composerMode", {
    capturedCall,
  });
  assertCondition(!capturedCall?.payload?.forceWebSearch, "dismiss-search: forceWebSearch should be false after dismissal", {
    capturedCall,
  });

  summary.cases.push({
    name: "dismiss-search",
    prompt,
    beforeDismiss,
    afterDismiss,
    capturedCall,
  });
}

async function run() {
  const summary = {
    checkedAt: new Date().toISOString(),
    baseUrl,
    chromeHost,
    screenshots: {},
    cases: [],
    consoleEntries: [],
    pageErrors: [],
  };

  const versionResponse = await fetch(`${chromeHost}/json/version`);
  if (!versionResponse.ok) {
    throw new Error(`debug endpoint unavailable: ${versionResponse.status}`);
  }

  const version = await versionResponse.json();
  const browser = new BrowserCDP(version.webSocketDebuggerUrl);
  await browser.connect();

  const created = await browser.send("Target.createTarget", { url: "about:blank" });
  const attached = await browser.send("Target.attachToTarget", {
    targetId: created.targetId,
    flatten: true,
  });
  const sessionId = attached.sessionId;

  try {
    await browser.send("Page.enable", {}, sessionId);
    await browser.send("Runtime.enable", {}, sessionId);
    await browser.send("Log.enable", {}, sessionId);
    await browser.send("Network.enable", {}, sessionId);
    await browser.send("Network.setCacheDisabled", { cacheDisabled: true }, sessionId);
    await browser.send(
      "Emulation.setDeviceMetricsOverride",
      {
        width: 1512,
        height: 980,
        deviceScaleFactor: 1,
        mobile: false,
      },
      sessionId
    );

    const load = createLoadWaiter(browser, sessionId);
    await browser.send("Page.navigate", { url: `${baseUrl}/?ts=${Date.now()}` }, sessionId);
    await load;
    await unlockWorkbenchIfNeeded(browser, sessionId);
    await browser.waitForSelector(sessionId, "#composerInput", 20000);
    await browser.waitForSelector(sessionId, "#composerSubmit", 20000);
    await browser.waitForSelector(sessionId, "#composerModePill", 20000);

    const hookState = await installRouteTestHooks(browser, sessionId);
    assertCondition(hookState?.ready, "failed to install auto-route browser test hooks", { hookState });

    const testCases = [
      {
        name: "auto-route-search",
        prompt: "请核查一下 OpenAI 最新 GPT-5.4 定价，并给我来源",
        waitExpression: `(() => {
          const pill = document.querySelector('#composerModePill');
          const status = document.querySelector('#composerStatus')?.textContent?.trim() || '';
          const submitLabel = document.querySelector('#composerSubmitLabel')?.textContent?.trim() || '';
          return Boolean(
            pill &&
            !pill.hidden &&
            pill.textContent.includes('自动联网核对') &&
            status.includes('自动路由：联网核对') &&
            submitLabel === '核对'
          );
        })()`,
        expected: {
          pillText: "自动联网核对",
          statusText: "自动路由：联网核对",
          submitLabel: "核对",
          callKind: "stream",
          composerMode: "chat",
          forceWebSearch: true,
          assistantMessageKind: "standard",
        },
      },
      {
        name: "auto-route-problem",
        prompt: "已知二次函数 y = x^2 - 4x + 3，求顶点坐标并说明过程",
        waitExpression: `(() => {
          const pill = document.querySelector('#composerModePill');
          const status = document.querySelector('#composerStatus')?.textContent?.trim() || '';
          const submitLabel = document.querySelector('#composerSubmitLabel')?.textContent?.trim() || '';
          return Boolean(
            pill &&
            !pill.hidden &&
            pill.textContent.includes('自动题目求解') &&
            status.includes('自动路由：题目求解') &&
            submitLabel === '求解'
          );
        })()`,
        expected: {
          pillText: "自动题目求解",
          statusText: "自动路由：题目求解",
          submitLabel: "求解",
          callKind: "problem",
          composerMode: "problem",
          forceWebSearch: false,
          assistantMessageKind: "problem_plan",
        },
      },
      {
        name: "auto-route-image",
        prompt: "帮我生成一张极简黑白海报，主题是深海学习工作台",
        waitExpression: `(() => {
          const pill = document.querySelector('#composerModePill');
          const status = document.querySelector('#composerStatus')?.textContent?.trim() || '';
          const submitLabel = document.querySelector('#composerSubmitLabel')?.textContent?.trim() || '';
          return Boolean(
            pill &&
            !pill.hidden &&
            pill.textContent.includes('自动图片生成') &&
            status.includes('自动路由：图片生成') &&
            submitLabel === '生成'
          );
        })()`,
        expected: {
          pillText: "自动图片生成",
          statusText: "自动路由：图片生成",
          submitLabel: "生成",
          callKind: "image",
          composerMode: "image",
          forceWebSearch: false,
          assistantMessageKind: "standard",
        },
      },
    ];

    for (const testCase of testCases) {
      await runAutoRouteCase(browser, sessionId, summary, testCase);
    }

    await runHeroTemplateRouteCase(browser, sessionId, summary);
    await runToolMenuIntentCase(browser, sessionId, summary);
    await runDismissCase(browser, sessionId, summary);

    summary.consoleEntries = sanitizeErrors(browser.consoleEntries);
    summary.pageErrors = sanitizeErrors(browser.pageErrors);
    summary.success = true;
  } catch (error) {
    summary.consoleEntries = sanitizeErrors(browser.consoleEntries);
    summary.pageErrors = sanitizeErrors(browser.pageErrors);
    summary.success = false;
    summary.error = error.message || String(error);
    if (error.details) {
      summary.errorDetails = error.details;
    }
    throw error;
  } finally {
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    try {
      await browser.send("Target.closeTarget", { targetId: created.targetId });
    } catch (closeError) {
      // Ignore cleanup failures.
    }
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
