const fs = require("fs");
const path = require("path");

const chromeHost = process.env.WORKBENCH_CHROME_HOST || "http://127.0.0.1:9223";
const baseUrl = process.env.WORKBENCH_BASE_URL || "http://127.0.0.1:3000";
const accessPassword = process.env.WORKBENCH_ACCESS_PASSWORD || "";
const viewportWidth = Number(process.env.WORKBENCH_VIEWPORT_WIDTH || 1512);
const viewportHeight = Number(process.env.WORKBENCH_VIEWPORT_HEIGHT || 980);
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
    return this.pressKey(sessionId, "Escape", "Escape", 27);
  }

  async pressKey(sessionId, key, code, windowsVirtualKeyCode) {
    await this.send(
      "Input.dispatchKeyEvent",
      {
        type: "keyDown",
        key,
        code,
        windowsVirtualKeyCode,
        nativeVirtualKeyCode: windowsVirtualKeyCode,
      },
      sessionId
    );
    await this.send(
      "Input.dispatchKeyEvent",
      {
        type: "keyUp",
        key,
        code,
        windowsVirtualKeyCode,
        nativeVirtualKeyCode: windowsVirtualKeyCode,
      },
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

async function readOverlayContract(browser, sessionId, overlaySelector) {
  return browser.evaluate(
    sessionId,
    `(() => {
      const overlay = document.querySelector(${JSON.stringify(overlaySelector)});
      const activeElement = document.activeElement;
      return {
        hidden: Boolean(!overlay || overlay.hidden),
        role: overlay?.getAttribute('role') || '',
        ariaModal: overlay?.getAttribute('aria-modal') || '',
        focusInsidePanel: Boolean(activeElement?.closest(${JSON.stringify(overlaySelector)})),
        backgroundLocked: Boolean(
          document.querySelector('#workspaceShell')?.hasAttribute('inert') &&
          document.querySelector('#sidebar')?.hasAttribute('inert')
        ),
        activeElementId: activeElement?.id || '',
        activeElementText: (activeElement?.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 120)
      };
    })()`
  );
}

async function assertOverlayContract(browser, sessionId, options) {
  const {
    summary,
    key,
    triggerSelector,
    overlaySelector,
    openWaitExpression,
    returnFocusSelector,
    screenshotName,
  } = options;

  await browser.click(sessionId, triggerSelector);
  await browser.waitForFunction(sessionId, openWaitExpression, 10000);
  summary[key] = await readOverlayContract(browser, sessionId, overlaySelector);
  if (
    summary[key].role !== "dialog" ||
    summary[key].ariaModal !== "true" ||
    !summary[key].focusInsidePanel ||
    !summary[key].backgroundLocked
  ) {
    throw new Error(`${key} modal contract failed: ${JSON.stringify(summary[key])}`);
  }

  if (screenshotName) {
    summary.screenshots[key] = await browser.screenshot(sessionId, screenshotName);
  }

  await browser.pressEscape(sessionId);
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const overlay = document.querySelector(${JSON.stringify(overlaySelector)});
      const returnTarget = document.querySelector(${JSON.stringify(returnFocusSelector)});
      return Boolean(overlay && overlay.hidden && returnTarget && document.activeElement === returnTarget);
    })()`,
    10000
  );
  summary[`${key}ReturnFocus`] = await browser.evaluate(
    sessionId,
    `(() => {
      const returnTarget = document.querySelector(${JSON.stringify(returnFocusSelector)});
      const activeElement = document.activeElement;
      return {
        activeElementId: activeElement?.id || '',
        expectedReturnId: returnTarget?.id || '',
        matched: Boolean(returnTarget && activeElement === returnTarget)
      };
    })()`
  );
  if (!summary[`${key}ReturnFocus`].matched) {
    throw new Error(`${key} return focus contract failed: ${JSON.stringify(summary[`${key}ReturnFocus`])}`);
  }
}

async function readMenuContract(browser, sessionId, menuSelector, itemSelector) {
  return browser.evaluate(
    sessionId,
    `(() => {
      const menu = document.querySelector(${JSON.stringify(menuSelector)});
      const items = Array.from(menu?.querySelectorAll(${JSON.stringify(itemSelector)}) || []);
      const activeElement = document.activeElement;
      return {
        hidden: Boolean(!menu || menu.hidden),
        role: menu?.getAttribute('role') || '',
        focusInsideMenu: Boolean(activeElement?.closest(${JSON.stringify(menuSelector)})),
        focusedIndex: items.indexOf(activeElement),
        activeElementId: activeElement?.id || '',
        activeElementText: (activeElement?.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 160),
        items: items.map((node) => ({
          text: (node.textContent || '').replace(/\\s+/g, ' ').trim(),
          selected: node.getAttribute('aria-selected') || '',
          checked: node.getAttribute('aria-checked') || '',
          expanded: node.getAttribute('aria-expanded') || '',
          tabIndex: node.getAttribute('tabindex') || ''
        }))
      };
    })()`
  );
}

async function assertMenuContract(browser, sessionId, options) {
  const {
    summary,
    key,
    triggerSelector,
    menuSelector,
    itemSelector,
    openWaitExpression,
    returnFocusSelector,
    screenshotName,
    verifyTabExit = true,
    verifyWithinViewport = false,
  } = options;

  await browser.click(sessionId, triggerSelector);
  await browser.waitForFunction(sessionId, openWaitExpression, 10000);
  summary[key] = await readMenuContract(browser, sessionId, menuSelector, itemSelector);
  if (
    summary[key].role !== "menu" ||
    !summary[key].focusInsideMenu ||
    summary[key].focusedIndex < 0 ||
    !summary[key].items.length
  ) {
    throw new Error(`${key} open contract failed: ${JSON.stringify(summary[key])}`);
  }

  if (verifyWithinViewport) {
    summary[`${key}Viewport`] = await browser.evaluate(
      sessionId,
      `(() => {
        const menu = document.querySelector(${JSON.stringify(menuSelector)});
        if (!menu) {
          return { ok: false, reason: 'missing-menu' };
        }
        const rect = menu.getBoundingClientRect();
        const viewportHeight = Math.min(window.innerHeight, window.visualViewport?.height || window.innerHeight);
        const viewportWidth = Math.min(window.innerWidth, window.visualViewport?.width || window.innerWidth);
        const inset = 8;
        return {
          ok:
            rect.top >= inset &&
            rect.left >= inset &&
            rect.right <= viewportWidth - inset &&
            rect.bottom <= viewportHeight - inset,
          rect: {
            top: Math.round(rect.top),
            right: Math.round(rect.right),
            bottom: Math.round(rect.bottom),
            left: Math.round(rect.left),
            width: Math.round(rect.width),
            height: Math.round(rect.height)
          },
          viewport: {
            width: Math.round(viewportWidth),
            height: Math.round(viewportHeight)
          }
        };
      })()`
    );
    if (!summary[`${key}Viewport`].ok) {
      throw new Error(
        `${key} viewport contract failed: ${JSON.stringify(summary[`${key}Viewport`])}`
      );
    }
  }

  if (screenshotName) {
    summary.screenshots[key] = await browser.screenshot(sessionId, screenshotName);
  }

  await browser.evaluate(
    sessionId,
    `(() => {
      const menu = document.querySelector(${JSON.stringify(menuSelector)});
      const items = Array.from(menu?.querySelectorAll(${JSON.stringify(itemSelector)}) || []);
      if (!menu || menu.hidden || !items.length) {
        return false;
      }
      const activeElement = document.activeElement;
      if (activeElement && activeElement.closest(${JSON.stringify(menuSelector)})) {
        return true;
      }
      items[0].focus();
      return document.activeElement === items[0];
    })()`
  );
  const keyboardStart = await readMenuContract(browser, sessionId, menuSelector, itemSelector);
  const expectedArrowIndex = (keyboardStart.focusedIndex + 1) % keyboardStart.items.length;
  await browser.pressKey(sessionId, "ArrowDown", "ArrowDown", 40);
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const items = Array.from(document.querySelectorAll(${JSON.stringify(itemSelector)}));
      return Boolean(items.length && document.activeElement === items[${expectedArrowIndex}]);
    })()`,
    10000
  );
  await browser.pressKey(sessionId, "End", "End", 35);
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const items = Array.from(document.querySelectorAll(${JSON.stringify(itemSelector)}));
      const lastItem = items[items.length - 1];
      return Boolean(lastItem && document.activeElement === lastItem);
    })()`,
    10000
  );
  summary[`${key}Keyboard`] = await readMenuContract(browser, sessionId, menuSelector, itemSelector);
  if (summary[`${key}Keyboard`].focusedIndex !== summary[`${key}Keyboard`].items.length - 1) {
    throw new Error(
      `${key} keyboard contract failed: ${JSON.stringify(summary[`${key}Keyboard`])}`
    );
  }

  await browser.pressEscape(sessionId);
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const menu = document.querySelector(${JSON.stringify(menuSelector)});
      const returnTarget = document.querySelector(${JSON.stringify(returnFocusSelector)});
      return Boolean(menu && menu.hidden && returnTarget && document.activeElement === returnTarget);
    })()`,
    10000
  );
  summary[`${key}ReturnFocus`] = await browser.evaluate(
    sessionId,
    `(() => {
      const returnTarget = document.querySelector(${JSON.stringify(returnFocusSelector)});
      const activeElement = document.activeElement;
      return {
        activeElementId: activeElement?.id || '',
        expectedReturnId: returnTarget?.id || '',
        matched: Boolean(returnTarget && activeElement === returnTarget)
      };
    })()`
  );
  if (!summary[`${key}ReturnFocus`].matched) {
    throw new Error(
      `${key} return focus contract failed: ${JSON.stringify(summary[`${key}ReturnFocus`])}`
    );
  }

  if (!verifyTabExit) {
    return;
  }

  await browser.click(sessionId, triggerSelector);
  await browser.waitForFunction(sessionId, openWaitExpression, 10000);
  await browser.pressKey(sessionId, "Tab", "Tab", 9);
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const menu = document.querySelector(${JSON.stringify(menuSelector)});
      const returnTarget = document.querySelector(${JSON.stringify(returnFocusSelector)});
      return Boolean(
        menu &&
        menu.hidden &&
        returnTarget &&
        document.activeElement === returnTarget &&
        !document.activeElement?.closest(${JSON.stringify(menuSelector)})
      );
    })()`,
    10000
  );
  summary[`${key}TabExit`] = await browser.evaluate(
    sessionId,
    `(() => {
      const returnTarget = document.querySelector(${JSON.stringify(returnFocusSelector)});
      const activeElement = document.activeElement;
      return {
        activeElementId: activeElement?.id || '',
        activeElementText: (activeElement?.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 120),
        expectedId: returnTarget?.id || '',
        matched: Boolean(returnTarget && activeElement === returnTarget),
        insideMenu: Boolean(activeElement?.closest(${JSON.stringify(menuSelector)}))
      };
    })()`
  );
  if (!summary[`${key}TabExit`].matched || summary[`${key}TabExit`].insideMenu) {
    throw new Error(
      `${key} tab-exit contract failed: ${JSON.stringify(summary[`${key}TabExit`])}`
    );
  }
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
    userMenuKeyboard: null,
    userMenuReturnFocus: null,
    sidebarMore: null,
    sidebarMoreKeyboard: null,
    sidebarMoreReturnFocus: null,
    historyFolderMenu: null,
    historyFolderMenuKeyboard: null,
    historyFolderMenuReturnFocus: null,
    composerToolMenu: null,
    composerToolMenuKeyboard: null,
    composerToolMenuReturnFocus: null,
    conversationMenu: null,
    conversationMenuKeyboard: null,
    conversationMenuReturnFocus: null,
    promptPanel: null,
    promptPanelReturnFocus: null,
    workbenchPanel: null,
    workbenchPanelReturnFocus: null,
    organizationPanel: null,
    organizationPanelReturnFocus: null,
    artifactWorkspace: null,
    artifactWorkspaceKeyboard: null,
    problemVisualizationWorkspace: null,
    homeActivation: null,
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
        width: viewportWidth,
        height: viewportHeight,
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
    await browser.evaluate(
      sessionId,
      `(() => {
        if (typeof resetToEmptyState !== 'function') {
          return Promise.resolve(false);
        }
        return Promise.resolve(resetToEmptyState()).then(() => true);
      })()`
    );
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const body = document.body;
        const composerShell = document.querySelector('#composerShell');
        const appShell = document.querySelector('#appShell');
        return (
          appShell &&
          appShell.classList.contains('is-mounted') &&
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
        heroStarterPanelBottom: Math.round(document.querySelector('#heroQuestionList')?.getBoundingClientRect()?.bottom || 0),
        heroBrandOpacity: (() => {
          const node = document.querySelector('.hero__brand');
          return node ? Number.parseFloat(getComputedStyle(node).opacity || '0') : 0;
        })(),
        heroComposerOpacity: (() => {
          const node = document.querySelector('#composerShell');
          return node ? Number.parseFloat(getComputedStyle(node).opacity || '0') : 0;
        })(),
        heroSuggestionsOpacity: (() => {
          const node = document.querySelector('#suggestionGrid');
          return node ? Number.parseFloat(getComputedStyle(node).opacity || '0') : 0;
        })(),
        heroToolMinimumOpacity: Math.min(
          ...Array.from(document.querySelectorAll('.hero__tool')).map((node) =>
            Number.parseFloat(getComputedStyle(node).opacity || '0')
          )
        ),
        heroStarterMinimumOpacity: Math.min(
          ...Array.from(document.querySelectorAll('#heroQuestionList .suggestion-card')).map((node) =>
            Number.parseFloat(getComputedStyle(node).opacity || '0')
          )
        ),
        viewportHeight: window.innerHeight || 0,
        quietTitleVisible: !document.querySelector('#conversationTitle')?.closest('.topbar__title-group')?.hidden,
        composerStatus: document.querySelector('#composerStatus')?.textContent?.trim() || '',
        composerPlaceholder: document.querySelector('#composerInput')?.getAttribute('placeholder') || '',
        composerShellHeight: Math.round(document.querySelector('#composerShell')?.getBoundingClientRect()?.height || 0),
        sidebarConversationTitles: Array.from(document.querySelectorAll('.conversation-item__title')).map((node) => node.textContent.trim()),
        sidebarConversationPreviews: Array.from(document.querySelectorAll('.conversation-item__preview')).map((node) => node.textContent.trim()),
        sidebarAccountTitle: document.querySelector('.sidebar-account__copy strong')?.textContent?.trim() || '',
        sidebarAccountDescription: document.querySelector('.sidebar-account__copy span')?.textContent?.trim() || ''
      }))()`
    );
    if (
      summary.home.sidebarConversationTitles.length &&
      !summary.home.sidebarConversationPreviews.some((text) => Boolean(text && text.length))
    ) {
      throw new Error(`sidebar dense navigation contract failed: ${JSON.stringify(summary.home)}`);
    }
    if (
      summary.home.viewportHeight >= 900 &&
      summary.home.heroStarterPanelBottom > summary.home.viewportHeight - 8
    ) {
      throw new Error(`home starter panel viewport contract failed: ${JSON.stringify(summary.home)}`);
    }
    if (
      summary.home.heroBrandOpacity < 0.98 ||
      summary.home.heroComposerOpacity < 0.98 ||
      summary.home.heroSuggestionsOpacity < 0.98 ||
      summary.home.heroToolMinimumOpacity < 0.98 ||
      summary.home.heroStarterMinimumOpacity < 0.98
    ) {
      throw new Error(`home above-the-fold visibility contract failed: ${JSON.stringify(summary.home)}`);
    }
    summary.screenshots.home = await browser.screenshot(sessionId, "workbench-home.png");

    await browser.click(sessionId, '[data-template-tool="deep-research"]');
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const input = document.querySelector('#composerInput');
        const activeTool = document.querySelector('[data-template-tool="deep-research"]');
        const flowMode = document.querySelector('#heroFlowMode');
        return Boolean(
          input &&
          input.value.includes('请围绕这个主题做一份简洁研究') &&
          activeTool &&
          activeTool.getAttribute('aria-pressed') === 'true' &&
          flowMode &&
          flowMode.textContent.includes('深度研究')
        );
      })()`,
      10000
    );
    summary.homeActivation = await browser.evaluate(
      sessionId,
      `(() => ({
        activeToolLabel: document.querySelector('[data-template-tool][aria-pressed="true"] .hero__tool-label')?.textContent?.trim() || '',
        flowMode: document.querySelector('#heroFlowMode')?.textContent?.trim() || '',
        flowDetail: document.querySelector('#heroFlowDetail')?.textContent?.trim() || '',
        flowCopy: document.querySelector('#heroFlowCopy')?.textContent?.trim() || '',
        flowSignals: Array.from(document.querySelectorAll('#heroFlowSignals .hero__flow-signal')).map((node) => node.textContent.trim()),
        starterTemplateSet: document.querySelector('#heroQuestionList')?.dataset.templateSet || '',
        starterSetLabel: document.querySelector('#heroQuestionList')?.dataset.label || '',
        starterLabels: Array.from(document.querySelectorAll('#heroQuestionList .suggestion-card strong')).map((node) => node.textContent.trim()),
        starterToolIds: Array.from(document.querySelectorAll('#heroQuestionList [data-template-prompt]')).map((node) => node.getAttribute('data-template-tool') || ''),
        composerValueLength: (document.querySelector('#composerInput')?.value || '').trim().length,
        hasPrefilledPrompt: (document.querySelector('#composerInput')?.value || '').includes('请围绕这个主题做一份简洁研究')
      }))()`
    );
    summary.screenshots.homeActivation = await browser.screenshot(
      sessionId,
      "workbench-home-activation.png"
    );
    if (
      summary.homeActivation.activeToolLabel !== "研究" ||
      summary.homeActivation.flowMode !== "深度研究" ||
      !summary.homeActivation.hasPrefilledPrompt ||
      summary.homeActivation.flowSignals.length < 3 ||
      summary.homeActivation.starterTemplateSet !== "deep-research" ||
      summary.homeActivation.starterSetLabel !== "Research Starters" ||
      !summary.homeActivation.starterLabels.includes("做一份主题简报") ||
      !summary.homeActivation.starterLabels.includes("比较两个方案或产品") ||
      summary.homeActivation.starterToolIds.length < 3 ||
      summary.homeActivation.starterToolIds.some((toolId) => toolId !== "deep-research")
    ) {
      throw new Error(`home activation contract failed: ${JSON.stringify(summary.homeActivation)}`);
    }

    await browser.click(sessionId, '[data-starter-id="starter-research-compare"]');
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const input = document.querySelector('#composerInput');
        const activeTool = document.querySelector('[data-template-tool="deep-research"][aria-pressed="true"]');
        const questionList = document.querySelector('#heroQuestionList');
        return Boolean(
          input &&
          input.value.includes('请比较下面两个对象') &&
          activeTool &&
          questionList &&
          questionList.dataset.templateSet === 'deep-research'
        );
      })()`,
      10000
    );
    summary.homeActivation.starterClick = await browser.evaluate(
      sessionId,
      `(() => ({
        composerPrompt: document.querySelector('#composerInput')?.value || '',
        activeToolLabel: document.querySelector('[data-template-tool][aria-pressed="true"] .hero__tool-label')?.textContent?.trim() || '',
        starterTemplateSet: document.querySelector('#heroQuestionList')?.dataset.templateSet || ''
      }))()`
    );
    if (
      !summary.homeActivation.starterClick.composerPrompt.includes("请比较下面两个对象") ||
      summary.homeActivation.starterClick.activeToolLabel !== "研究" ||
      summary.homeActivation.starterClick.starterTemplateSet !== "deep-research"
    ) {
      throw new Error(`home starter click contract failed: ${JSON.stringify(summary.homeActivation.starterClick)}`);
    }

    await assertOverlayContract(browser, sessionId, {
      summary,
      key: "promptPanel",
      triggerSelector: "#promptLibraryButton",
      overlaySelector: "#promptPanel",
      openWaitExpression: `(() => {
        const panel = document.querySelector('#promptPanel');
        return Boolean(panel && !panel.hidden && document.querySelector('#promptLibraryList'));
      })()`,
      returnFocusSelector: "#promptLibraryButton",
      screenshotName: "workbench-prompt-library.png",
    });

    await assertMenuContract(browser, sessionId, {
      summary,
      key: "userMenu",
      triggerSelector: "#userMenuButton",
      menuSelector: "#userMenu",
      itemSelector: "#userMenu [data-user-action]",
      openWaitExpression: `(() => {
        const menu = document.querySelector('#userMenu');
        return Boolean(menu && !menu.hidden && menu.querySelectorAll('[data-user-action]').length);
      })()`,
      returnFocusSelector: "#userMenuButton",
      screenshotName: "workbench-user-menu.png",
    });

    await assertMenuContract(browser, sessionId, {
      summary,
      key: "sidebarMore",
      triggerSelector: "#sidebarMoreButton",
      menuSelector: "#sidebarMoreMenu",
      itemSelector: "#sidebarMoreMenu [data-sidebar-more-action]",
      openWaitExpression: `(() => {
        const menu = document.querySelector('#sidebarMoreMenu');
        return Boolean(menu && !menu.hidden && menu.querySelectorAll('[data-sidebar-more-action]').length);
      })()`,
      returnFocusSelector: "#sidebarMoreButton",
      screenshotName: "workbench-sidebar-more.png",
    });

    await browser.click(sessionId, "#sidebarMoreButton");
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const menu = document.querySelector('#sidebarMoreMenu');
        return Boolean(menu && !menu.hidden && menu.querySelector('[data-sidebar-more-action="organization"]'));
      })()`,
      10000
    );
    await browser.click(sessionId, '#sidebarMoreMenu [data-sidebar-more-action="organization"]');
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const panel = document.querySelector('#organizationPanel');
        return Boolean(panel && !panel.hidden);
      })()`
    );
    summary.organizationPanel = await readOverlayContract(browser, sessionId, "#organizationPanel");
    if (
      summary.organizationPanel.role !== "dialog" ||
      summary.organizationPanel.ariaModal !== "true" ||
      !summary.organizationPanel.focusInsidePanel ||
      !summary.organizationPanel.backgroundLocked
    ) {
      throw new Error(
        `organization panel modal contract failed: ${JSON.stringify(summary.organizationPanel)}`
      );
    }
    summary.screenshots.organizationPanel = await browser.screenshot(
      sessionId,
      "workbench-organization.png"
    );
    await browser.pressEscape(sessionId);
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const panel = document.querySelector('#organizationPanel');
        const returnTarget = document.querySelector('#sidebarMoreButton');
        return Boolean(panel && panel.hidden && returnTarget && document.activeElement === returnTarget);
      })()`,
      10000
    );
    summary.organizationPanelReturnFocus = await browser.evaluate(
      sessionId,
      `(() => {
        const returnTarget = document.querySelector('#sidebarMoreButton');
        const activeElement = document.activeElement;
        return {
          activeElementId: activeElement?.id || '',
          expectedReturnId: returnTarget?.id || '',
          matched: Boolean(returnTarget && activeElement === returnTarget)
        };
      })()`
    );
    if (!summary.organizationPanelReturnFocus.matched) {
      throw new Error(
        `organization panel return focus contract failed: ${JSON.stringify(summary.organizationPanelReturnFocus)}`
      );
    }

    await assertOverlayContract(browser, sessionId, {
      summary,
      key: "workbenchPanel",
      triggerSelector: "#settingsButton",
      overlaySelector: "#workbenchPanel",
      openWaitExpression: `(() => {
        const panel = document.querySelector('#workbenchPanel');
        return Boolean(panel && !panel.hidden && panel.querySelectorAll('.workbench-panel__section').length);
      })()`,
      returnFocusSelector: "#settingsButton",
      screenshotName: "workbench-overview.png",
    });

    await assertMenuContract(browser, sessionId, {
      summary,
      key: "composerToolMenu",
      triggerSelector: "#composerAttachmentButton",
      menuSelector: "#composerToolMenu",
      itemSelector: "#composerToolMenu [data-composer-tool-action]",
      openWaitExpression: `(() => {
        const menu = document.querySelector('#composerToolMenu');
        return Boolean(menu && !menu.hidden && menu.querySelectorAll('[data-composer-tool-action]').length);
      })()`,
      returnFocusSelector: "#composerAttachmentButton",
      screenshotName: "workbench-composer-tool-menu.png",
      verifyWithinViewport: true,
    });

    await browser.click(sessionId, "#historyButton");
    await browser.waitForFunction(
      sessionId,
      `(() => Boolean(document.querySelector('#historyPage') && !document.querySelector('#historyPage').hidden))()`,
      10000
    );
    await assertMenuContract(browser, sessionId, {
      summary,
      key: "historyFolderMenu",
      triggerSelector: "#historyFolderMenuButton",
      menuSelector: "#historyFolderMenu",
      itemSelector: "#historyFolderMenu [data-history-folder-option], #historyFolderMenu [data-history-folder-create]",
      openWaitExpression: `(() => {
        const menu = document.querySelector('#historyFolderMenu');
        return Boolean(
          menu &&
          !menu.hidden &&
          menu.querySelectorAll('[data-history-folder-option], [data-history-folder-create]').length
        );
      })()`,
      returnFocusSelector: "#historyFolderMenuButton",
      screenshotName: "workbench-history-folder-menu.png",
    });

    await browser.click(sessionId, "#newConversationButton");
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const input = document.querySelector('#composerInput');
        return Boolean(input && input.value === '');
      })()`,
      10000
    );

    const prompt = "Explain the best-fit tasks for this workspace in three short bullet points.";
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

    await browser.waitForFunction(
      sessionId,
      `(() => Boolean(document.querySelector('[data-conversation-menu]')))()`,
      10000
    );
    await assertMenuContract(browser, sessionId, {
      summary,
      key: "conversationMenu",
      triggerSelector: "[data-conversation-menu]",
      menuSelector: "#conversationMenu",
      itemSelector: "#conversationMenu [data-context-action]",
      openWaitExpression: `(() => {
        const menu = document.querySelector('#conversationMenu');
        return Boolean(menu && !menu.hidden && menu.querySelectorAll('[data-context-action]').length);
      })()`,
      returnFocusSelector: "[data-conversation-menu]",
      screenshotName: "workbench-conversation-menu.png",
    });

    summary.artifactWorkspace = await browser.evaluate(
      sessionId,
      `(() => {
        if (
          typeof getActiveConversation !== 'function' ||
          typeof getMessageArtifactDescriptors !== 'function' ||
          typeof openArtifactWorkspace !== 'function'
        ) {
          return { ok: false, reason: 'artifact hooks unavailable' };
        }

        const conversation = getActiveConversation();
        if (!conversation || !Array.isArray(conversation.messages)) {
          return { ok: false, reason: 'missing active conversation' };
        }

        const messageId = 'ui-check-artifact-tabs';
        let message = conversation.messages.find((item) => item.id === messageId);
        if (!message) {
          message = {
            id: messageId,
            role: 'assistant',
            status: 'done',
            content: [
              'UI contract verification artifact message.',
              '',
              '\`\`\`json',
              '{',
              '  "panel": "promptPanel",',
              '  "focusReturn": true',
              '}',
              '\`\`\`',
              '',
              '\`\`\`csv',
              'surface,result',
              'workbenchPanel,passed',
              'organizationPanel,passed',
              '\`\`\`'
            ].join('\\n')
          };
          conversation.messages.push(message);
        }

        const descriptors = getMessageArtifactDescriptors(message);
        if (!Array.isArray(descriptors) || descriptors.length < 2) {
          return {
            ok: false,
            reason: 'artifact descriptor count too small',
            descriptorCount: Array.isArray(descriptors) ? descriptors.length : 0
          };
        }

        openArtifactWorkspace(descriptors[0]);
        return {
          ok: true,
          descriptorCount: descriptors.length,
          firstArtifactId: descriptors[0].id,
          secondArtifactId: descriptors[1].id
        };
      })()`
    );
    if (!summary.artifactWorkspace.ok) {
      throw new Error(`artifact workspace setup failed: ${JSON.stringify(summary.artifactWorkspace)}`);
    }
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const workspace = document.querySelector('#artifactWorkspace');
        const tabs = document.querySelectorAll('#artifactWorkspaceTabs [data-action="switch-artifact"]');
        return Boolean(
          workspace &&
          (workspace.classList.contains('artifact-workspace--docked-open') || workspace.classList.contains('is-open')) &&
          tabs.length >= 2
        );
      })()`,
      10000
    );
    summary.artifactWorkspace.initial = await browser.evaluate(
      sessionId,
      `(() => ({
        panelRole: document.querySelector('#artifactWorkspaceBody')?.getAttribute('role') || '',
        panelLabelledBy: document.querySelector('#artifactWorkspaceBody')?.getAttribute('aria-labelledby') || '',
        tabs: Array.from(document.querySelectorAll('#artifactWorkspaceTabs [data-action="switch-artifact"]')).map((node) => ({
          id: node.id || '',
          artifactId: node.getAttribute('data-artifact-id') || '',
          selected: node.getAttribute('aria-selected') || '',
          tabIndex: node.getAttribute('tabindex') || '',
          controls: node.getAttribute('aria-controls') || ''
        }))
      }))()`
    );
    summary.screenshots.artifactWorkspace = await browser.screenshot(
      sessionId,
      "workbench-artifact-workspace.png"
    );
    if (
      summary.artifactWorkspace.initial.panelRole !== "tabpanel" ||
      summary.artifactWorkspace.initial.tabs.length < 2 ||
      !summary.artifactWorkspace.initial.tabs.every((tab) => tab.controls === "artifactWorkspaceBody")
    ) {
      throw new Error(
        `artifact workspace initial contract failed: ${JSON.stringify(summary.artifactWorkspace.initial)}`
      );
    }
    await browser.click(sessionId, '#artifactWorkspaceTabs [data-action="switch-artifact"][aria-selected="true"]');
    await browser.evaluate(
      sessionId,
      `(() => {
        const activeTab = document.querySelector('#artifactWorkspaceTabs [data-action="switch-artifact"][aria-selected="true"]');
        if (!activeTab) {
          return false;
        }
        activeTab.focus();
        return document.activeElement === activeTab;
      })()`
    );
    await browser.pressKey(sessionId, "ArrowRight", "ArrowRight", 39);
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const tabs = Array.from(document.querySelectorAll('#artifactWorkspaceTabs [data-action="switch-artifact"]'));
        return Boolean(
          tabs.length >= 2 &&
          tabs[1].getAttribute('aria-selected') === 'true' &&
          document.activeElement === tabs[1]
        );
      })()`,
      10000
    );
    await browser.pressKey(sessionId, "Home", "Home", 36);
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const tabs = Array.from(document.querySelectorAll('#artifactWorkspaceTabs [data-action="switch-artifact"]'));
        return Boolean(
          tabs.length >= 2 &&
          tabs[0].getAttribute('aria-selected') === 'true' &&
          document.activeElement === tabs[0]
        );
      })()`,
      10000
    );
    await browser.pressKey(sessionId, "End", "End", 35);
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const tabs = Array.from(document.querySelectorAll('#artifactWorkspaceTabs [data-action="switch-artifact"]'));
        const lastTab = tabs[tabs.length - 1];
        return Boolean(
          tabs.length >= 2 &&
          lastTab &&
          lastTab.getAttribute('aria-selected') === 'true' &&
          document.activeElement === lastTab
        );
      })()`,
      10000
    );
    summary.artifactWorkspaceKeyboard = await browser.evaluate(
      sessionId,
      `(() => ({
        tabs: Array.from(document.querySelectorAll('#artifactWorkspaceTabs [data-action="switch-artifact"]')).map((node) => ({
          id: node.id || '',
          selected: node.getAttribute('aria-selected') || '',
          tabIndex: node.getAttribute('tabindex') || '',
          focused: document.activeElement === node
        })),
        panelLabelledBy: document.querySelector('#artifactWorkspaceBody')?.getAttribute('aria-labelledby') || '',
        activeArtifactId: document.querySelector('#artifactWorkspaceBody')?.dataset.activeArtifactId || ''
      }))()`
    );
    const keyboardTabs = summary.artifactWorkspaceKeyboard.tabs;
    const activeKeyboardTab = keyboardTabs.find((tab) => tab.selected === "true");
    if (
      !activeKeyboardTab ||
      activeKeyboardTab.tabIndex !== "0" ||
      !activeKeyboardTab.focused ||
      summary.artifactWorkspaceKeyboard.panelLabelledBy !== activeKeyboardTab.id
    ) {
      throw new Error(
        `artifact workspace keyboard contract failed: ${JSON.stringify(summary.artifactWorkspaceKeyboard)}`
      );
    }

    summary.problemVisualizationWorkspace = await browser.evaluate(
      sessionId,
      `(() => {
        if (
          typeof getActiveConversation !== 'function' ||
          typeof getMessageArtifactDescriptors !== 'function' ||
          typeof openArtifactWorkspace !== 'function'
        ) {
          return { ok: false, reason: 'problem visualization hooks unavailable' };
        }

        if (typeof closeArtifactWorkspace === 'function') {
          closeArtifactWorkspace({ renderNow: false, restoreFocus: false });
        }

        const conversation = getActiveConversation();
        if (!conversation || !Array.isArray(conversation.messages)) {
          return { ok: false, reason: 'missing active conversation' };
        }

        const messageId = 'ui-check-problem-visualization';
        let message = conversation.messages.find((item) => item.id === messageId);
        if (!message) {
          message = {
            id: messageId,
            role: 'assistant',
            status: 'done',
            composerMode: 'problem',
            messageKind: 'problem_blueprint',
            content: [
              'Problem visualization artifact message.',
              '',
              '\`\`\`graph',
              '{',
              '  "title": "导数草图",',
              '  "viewport": { "x": [-2, 4], "y": [-2, 8] },',
              '  "functions": [',
              '    { "expr": "x^2", "label": "y=x^2" }',
              '  ],',
              '  "points": [',
              '    { "x": 1, "y": 1, "label": "A" }',
              '  ]',
              '}',
              '\`\`\`'
            ].join('\\n')
          };
          conversation.messages.push(message);
        }

        const descriptor = getMessageArtifactDescriptors(message).find(
          (item) => item && item.kind === 'graph'
        );
        if (!descriptor) {
          return { ok: false, reason: 'missing graph descriptor' };
        }

        openArtifactWorkspace(descriptor);
        const workspace = document.querySelector('#artifactWorkspace');
        return {
          ok: true,
          descriptorId: descriptor.id,
          workspaceClassName: workspace?.className || '',
          subtitle: document.querySelector('#artifactWorkspaceSubtitle')?.textContent?.trim() || ''
        };
      })()`
    );
    if (!summary.problemVisualizationWorkspace.ok) {
      throw new Error(
        `problem visualization workspace setup failed: ${JSON.stringify(summary.problemVisualizationWorkspace)}`
      );
    }
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const workspace = document.querySelector('#artifactWorkspace');
        const body = document.querySelector('#artifactWorkspaceBody');
        return Boolean(
          workspace &&
          !workspace.classList.contains('artifact-workspace--docked-open') &&
          (workspace.classList.contains('is-open') || workspace.classList.contains('panel--opening')) &&
          body?.dataset.activeArtifactKind === 'graph'
        );
      })()`,
      10000
    );
    summary.problemVisualizationWorkspace = await browser.evaluate(
      sessionId,
      `(() => {
        const workspace = document.querySelector('#artifactWorkspace');
        const body = document.querySelector('#artifactWorkspaceBody');
        return {
          ok: true,
          className: workspace?.className || '',
          isFloatingOpen: Boolean(
            workspace &&
            (workspace.classList.contains('is-open') || workspace.classList.contains('panel--opening'))
          ),
          isDockedOpen: Boolean(workspace?.classList.contains('artifact-workspace--docked-open')),
          activeArtifactKind: body?.dataset.activeArtifactKind || '',
          subtitle: document.querySelector('#artifactWorkspaceSubtitle')?.textContent?.trim() || ''
        };
      })()`
    );
    summary.screenshots.problemVisualizationWorkspace = await browser.screenshot(
      sessionId,
      "workbench-problem-visualization.png"
    );
    if (
      !summary.problemVisualizationWorkspace.isFloatingOpen ||
      summary.problemVisualizationWorkspace.isDockedOpen ||
      summary.problemVisualizationWorkspace.activeArtifactKind !== "graph"
    ) {
      throw new Error(
        `problem visualization presentation contract failed: ${JSON.stringify(summary.problemVisualizationWorkspace)}`
      );
    }
    await browser.pressEscape(sessionId);
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const workspace = document.querySelector('#artifactWorkspace');
        return Boolean(
          workspace &&
          workspace.hidden &&
          !workspace.classList.contains('artifact-workspace--docked-open') &&
          !workspace.classList.contains('is-open')
        );
      })()`,
      10000
    );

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
