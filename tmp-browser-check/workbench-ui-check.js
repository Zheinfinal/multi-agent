const fs = require("fs");
const path = require("path");

const chromeHost = process.env.WORKBENCH_CHROME_HOST || "http://127.0.0.1:9223";
const baseUrl = process.env.WORKBENCH_BASE_URL || "http://127.0.0.1:3000";
const accessPassword = process.env.WORKBENCH_ACCESS_PASSWORD || "";
const screenshotDir = path.join(process.cwd(), "tmp-browser-check");
const summaryPath = path.join(screenshotDir, "workbench-ui-summary.json");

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
        if (!pending) return;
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
      }, 180000);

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

  async pressEscape(sessionId) {
    await this.send(
      "Input.dispatchKeyEvent",
      { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 },
      sessionId
    );
    await this.send(
      "Input.dispatchKeyEvent",
      { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 },
      sessionId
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

async function run() {
  const summary = {
    checkedAt: new Date().toISOString(),
    baseUrl,
    screenshots: {},
    home: null,
    userMenu: null,
    sidebarMore: null,
    workbenchPanel: null,
    conversation: null,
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
  const targetId = created.targetId;
  const attached = await browser.send("Target.attachToTarget", {
    targetId,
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
    await browser.waitForSelector(sessionId, "#settingsButton", 20000);
    await browser.click(sessionId, "#newConversationButton");
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const appShell = document.querySelector('#appShell');
        const hero = document.querySelector('#heroSection');
        const composerShell = document.querySelector('#composerShell');
        if (!appShell || !hero || !composerShell) {
          return false;
        }
        const composerStyle = window.getComputedStyle(composerShell);
        return (
          appShell.classList.contains('is-mounted') &&
          composerShell.getBoundingClientRect().height > 80 &&
          composerStyle.opacity !== '0' &&
          window.getComputedStyle(hero).display !== 'none'
        );
      })()`,
      20000
    );
    await new Promise((resolve) => setTimeout(resolve, 700));
    await browser.click(sessionId, "#newConversationButton");
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const body = document.body;
        const composerShell = document.querySelector('#composerShell');
        return (
          body.classList.contains('body--workspace-empty') &&
          composerShell &&
          composerShell.getBoundingClientRect().height > 80
        );
      })()`,
      15000
    );
    await new Promise((resolve) => setTimeout(resolve, 350));

    summary.home = await browser.evaluate(
      sessionId,
      `(() => ({
        title: document.title,
        appShellClassName: document.querySelector('#appShell')?.className || '',
        bodyClassName: document.body.className,
        heroVisible: Boolean(document.querySelector('#heroSection') && !document.querySelector('#heroSection').hidden),
        heroBrand: document.querySelector('.hero__brand-mark')?.textContent?.trim() || '',
        heroSubtitle: document.querySelector('.hero__subtitle')?.textContent?.trim() || '',
        heroToolLabels: Array.from(document.querySelectorAll('.hero__tool-label')).map((node) => node.textContent.trim()),
        heroStarterLabels: Array.from(document.querySelectorAll('#heroQuestionList .suggestion-card strong')).map((node) => node.textContent.trim()),
        quietTitleVisible: !document.querySelector('#conversationTitle')?.closest('.topbar__title-group')?.hidden,
        composerStatus: document.querySelector('#composerStatus')?.textContent?.trim() || '',
        composerPlaceholder: document.querySelector('#composerInput')?.getAttribute('placeholder') || '',
        composerShellHeight: Math.round(document.querySelector('#composerShell')?.getBoundingClientRect()?.height || 0),
        sidebarAccountTitle: document.querySelector('.sidebar-account__copy strong')?.textContent?.trim() || '',
        sidebarAccountDescription: document.querySelector('.sidebar-account__copy span')?.textContent?.trim() || ''
      }))()`
    );
    summary.screenshots.home = await browser.screenshot(sessionId, "workbench-home.png");

    await browser.click(sessionId, "#userMenuButton");
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const menu = document.querySelector('#userMenu');
        return Boolean(menu && !menu.hidden && menu.querySelectorAll('[data-user-action]').length);
      })()`,
      10000
    );
    summary.userMenu = await browser.evaluate(
      sessionId,
      `(() => ({
        items: Array.from(document.querySelectorAll('#userMenu [data-user-action]')).map((node) => ({
          action: node.getAttribute('data-user-action'),
          text: (node.textContent || '').replace(/\\s+/g, ' ').trim()
        }))
      }))()`
    );
    summary.screenshots.userMenu = await browser.screenshot(sessionId, "workbench-user-menu.png");
    await browser.pressEscape(sessionId);

    await browser.click(sessionId, "#sidebarMoreButton");
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const menu = document.querySelector('#sidebarMoreMenu');
        return Boolean(menu && !menu.hidden && menu.querySelectorAll('[data-sidebar-more-action]').length);
      })()`,
      10000
    );
    summary.sidebarMore = await browser.evaluate(
      sessionId,
      `(() => ({
        items: Array.from(document.querySelectorAll('#sidebarMoreMenu [data-sidebar-more-action]')).map((node) => ({
          action: node.getAttribute('data-sidebar-more-action'),
          text: (node.textContent || '').replace(/\\s+/g, ' ').trim()
        }))
      }))()`
    );
    summary.screenshots.sidebarMore = await browser.screenshot(sessionId, "workbench-sidebar-more.png");
    await browser.pressEscape(sessionId);

    await browser.click(sessionId, "#settingsButton");
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const panel = document.querySelector('#workbenchPanel');
        return Boolean(panel && !panel.hidden && panel.querySelectorAll('.workbench-panel__section').length);
      })()`,
      10000
    );
    summary.workbenchPanel = await browser.evaluate(
      sessionId,
      `(() => ({
        title: document.querySelector('#workbenchPanelTitle')?.textContent?.trim() || '',
        sectionTitles: Array.from(document.querySelectorAll('#workbenchPanel .organization-panel__section-heading strong')).map((node) => node.textContent.trim()),
        chipLabels: Array.from(document.querySelectorAll('#workbenchPanel .workbench-panel__chip')).map((node) => node.textContent.trim())
      }))()`
    );
    summary.screenshots.workbenchPanel = await browser.screenshot(sessionId, "workbench-overview.png");
    await browser.pressEscape(sessionId);

    await browser.click(sessionId, "#newConversationButton");
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const input = document.querySelector('#composerInput');
        return Boolean(input && input.value === '');
      })()`,
      10000
    );

    const prompt = "请用三点说明这个学习工作台当前最适合处理的任务，并保持每点一句话。";
    await browser.setValue(sessionId, "#composerInput", prompt);
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const button = document.querySelector('#composerSubmit');
        return Boolean(button && !button.disabled && button.textContent.trim());
      })()`,
      10000
    );
    await browser.click(sessionId, "#composerSubmit");

    await browser.waitForFunction(
      sessionId,
      `(() => {
        const conversation = typeof getActiveConversation === 'function' ? getActiveConversation() : null;
        if (!conversation || !Array.isArray(conversation.messages)) {
          return false;
        }
        const assistants = conversation.messages.filter((message) => message.role === 'assistant');
        if (!assistants.length) {
          return false;
        }
        const lastAssistant = assistants[assistants.length - 1];
        const renderedAssistantNodes = document.querySelectorAll('.message--assistant');
        const lastRenderedNode = renderedAssistantNodes[renderedAssistantNodes.length - 1];
        const hasVisibleAnswer = Boolean((lastRenderedNode?.innerText || '').trim().length > 40);
        return (
          (lastAssistant.status === 'done' || lastAssistant.status === 'error') &&
          hasVisibleAnswer
        );
      })()`,
      180000
    );

    summary.conversation = await browser.evaluate(
      sessionId,
      `(() => {
        const conversation = typeof getActiveConversation === 'function' ? getActiveConversation() : null;
        const assistantMessages = Array.isArray(conversation?.messages)
          ? conversation.messages.filter((message) => message.role === 'assistant')
          : [];
        const lastAssistant = assistantMessages[assistantMessages.length - 1] || null;
        const renderedAssistantNodes = document.querySelectorAll('.message--assistant');
        const lastRenderedNode = renderedAssistantNodes[renderedAssistantNodes.length - 1];
        return {
          title: conversation?.title || '',
          messageCount: Array.isArray(conversation?.messages) ? conversation.messages.length : 0,
          lastAssistantStatus: lastAssistant?.status || '',
          lastAssistantError: lastAssistant?.error || '',
          lastAssistantPreview: String(lastAssistant?.content || '').slice(0, 600),
          lastAssistantThinkingSummary: String(lastAssistant?.thinkingSummary || '').slice(0, 300),
          visibleAssistantText: (lastRenderedNode?.innerText || '').slice(0, 1000),
          hasRenderedMarkdown: Boolean(lastRenderedNode?.querySelector('.message__markdown')),
          hasSearchPanel: Boolean(lastRenderedNode?.querySelector('.message__search-panel')),
          artifactWorkspaceOpen: Boolean(
            document.querySelector('#artifactWorkspace')?.classList.contains('artifact-workspace--docked-open') ||
            document.querySelector('#artifactWorkspace')?.classList.contains('is-open')
          )
        };
      })()`
    );
    summary.screenshots.conversation = await browser.screenshot(sessionId, "workbench-conversation.png");

    summary.consoleEntries = sanitizeErrors(browser.consoleEntries);
    summary.pageErrors = sanitizeErrors(browser.pageErrors);
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    try {
      await browser.send("Target.closeTarget", { targetId });
    } catch (error) {
      // Ignore target-close failures.
    }
    try {
      browser.ws?.close();
    } catch (error) {
      // Ignore websocket-close failures.
    }
  }
}

run().catch((error) => {
  const payload = {
    ok: false,
    error: String(error?.stack || error?.message || error),
    checkedAt: new Date().toISOString(),
  };
  fs.writeFileSync(summaryPath, JSON.stringify(payload, null, 2));
  console.error(payload.error);
  process.exitCode = 1;
});
