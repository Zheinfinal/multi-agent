const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const chromeHost = "http://127.0.0.1:9223";
const baseUrl = "http://127.0.0.1:3000";
const screenshotDir = path.join(process.cwd(), "tmp-browser-check");
const dbFile = path.join(process.cwd(), "data", "workbench.sqlite");

fs.mkdirSync(screenshotDir, { recursive: true });

class BrowserCDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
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
      if (!message.id) {
        return;
      }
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
    });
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
        // Ignore transient evaluation failures.
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    throw new Error(`timeout waiting selector: ${selector}`);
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
    const data = await this.send("Page.captureScreenshot", { format: "png", fromSurface: true }, sessionId);
    const filePath = path.join(screenshotDir, fileName);
    fs.writeFileSync(filePath, Buffer.from(data.data, "base64"));
    return filePath;
  }
}

function createLoadWaiter(browser, sessionId) {
  return new Promise((resolve) => {
    const handler = async () => {
      resolve();
    };
    browser.send("Page.enable", {}, sessionId).catch(() => null);
    browser.ws.addEventListener("message", function listener(event) {
      try {
        const message = JSON.parse(event.data);
        if (message.sessionId === sessionId && message.method === "Page.loadEventFired") {
          browser.ws.removeEventListener("message", listener);
          handler();
        }
      } catch (error) {
        // Ignore parse errors from unrelated messages.
      }
    });
  });
}

function getLegacyProblemConversationTargets() {
  const db = new DatabaseSync(dbFile);
  try {
    const completed = db.prepare(`
      SELECT p.conversation_id AS conversationId
      FROM messages p
      JOIN messages s
        ON s.conversation_id = p.conversation_id
       AND s.sequence = p.sequence + 1
       AND s.role = 'assistant'
       AND s.message_kind = 'standard'
      WHERE p.role = 'assistant'
        AND p.composer_mode = 'problem'
        AND p.message_kind = 'problem_blueprint'
        AND p.stopped = 1
      ORDER BY p.created_at DESC
      LIMIT 1
    `).get();

    const retryable = db.prepare(`
      SELECT p.conversation_id AS conversationId
      FROM messages p
      LEFT JOIN messages s
        ON s.conversation_id = p.conversation_id
       AND s.sequence = p.sequence + 1
       AND s.role = 'assistant'
       AND s.message_kind = 'standard'
      WHERE p.role = 'assistant'
        AND p.composer_mode = 'problem'
        AND p.message_kind = 'problem_blueprint'
        AND p.stopped = 1
        AND s.id IS NULL
      ORDER BY p.created_at DESC
      LIMIT 1
    `).get();

    return {
      completedConversationId: completed?.conversationId || "",
      retryableConversationId: retryable?.conversationId || "",
    };
  } finally {
    db.close();
  }
}

async function selectConversation(browser, sessionId, conversationId) {
  return browser.evaluate(
    sessionId,
    `(async () => {
      if (typeof openConversation !== "function") {
        return { ok: false };
      }
      await openConversation(${JSON.stringify(conversationId)});
      const conversation = typeof getActiveConversation === "function" ? getActiveConversation() : null;
      return {
        ok: true,
        conversationId: conversation?.id || "",
        messageCount: Array.isArray(conversation?.messages) ? conversation.messages.length : 0,
      };
    })()`
  );
}

function buildPlanStateExpression() {
  return `(() => {
    const conversation = typeof getActiveConversation === 'function' ? getActiveConversation() : null;
    const planMessage = Array.isArray(conversation?.messages)
      ? conversation.messages.find((message) => message.messageKind === 'problem_plan')
      : null;
    const planState =
      planMessage && typeof getProblemPlanState === 'function'
        ? getProblemPlanState(conversation, planMessage.id)
        : null;
    const planCard = document.querySelector('.problem-plan-card--strategy');
    const blueprintMessage = Array.isArray(conversation?.messages)
      ? conversation.messages.find((message) => message.messageKind === 'problem_blueprint')
      : null;
    return {
      conversationId: conversation?.id || '',
      retryable: Boolean(planState?.retryable),
      used: Boolean(planState?.used),
      hasBlueprint: Boolean(planState?.hasBlueprint),
      hasAnswer: Boolean(planState?.hasAnswer),
      planButtonText:
        planCard?.querySelector('[data-action="continue-problem-plan"]')?.textContent?.trim() || '',
      hint: planCard?.querySelector('.problem-plan-card__hint')?.textContent?.trim() || '',
      statusText: planCard?.querySelector('.status-pill')?.textContent?.trim() || '',
      blockingBannerText:
        document.querySelector('.toast, .problem-plan-card__error, .problem-plan-card__warning')?.textContent?.trim() || '',
      blueprintStatus: blueprintMessage?.status || '',
      blueprintStopped: Boolean(blueprintMessage?.stopped),
      blueprintError: blueprintMessage?.error || '',
      blueprintContentLength: typeof blueprintMessage?.content === 'string' ? blueprintMessage.content.length : 0,
    };
  })()`;
}

async function waitForLegacyRetryProgress(browser, sessionId, conversationId, timeout = 90000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt <= timeout) {
    const state = await browser.evaluate(
      sessionId,
      `(async () => {
        const local = ${buildPlanStateExpression()};
        let serverBlueprint = null;
        try {
          const response = await fetch('/api/conversations/' + encodeURIComponent(${JSON.stringify(conversationId)}), {
            cache: 'no-store',
          });
          if (response.ok) {
            const snapshot = await response.json();
            serverBlueprint = Array.isArray(snapshot?.messages)
              ? snapshot.messages.find((message) => (message.messageKind || message.message_kind) === 'problem_blueprint')
              : null;
          }
        } catch (error) {
          serverBlueprint = { fetchError: String(error?.message || error) };
        }
        return {
          local,
          serverBlueprint: serverBlueprint
            ? {
                status: serverBlueprint.status || '',
                stopped: Boolean(serverBlueprint.stopped),
                error: serverBlueprint.error || '',
                contentLength: typeof serverBlueprint.content === 'string' ? serverBlueprint.content.length : 0,
              }
            : null,
        };
      })()`
    );

    const blockingText = `${state?.local?.blockingBannerText || ""}${state?.local?.hint || ""}`;
    if (blockingText.includes("已经生成过作答蓝图")) {
      throw new Error(`legacy retry hit blocking guard: ${blockingText}`);
    }

    const serverBlueprint = state?.serverBlueprint;
    if (
      serverBlueprint &&
      (
        serverBlueprint.status === "streaming" ||
        serverBlueprint.contentLength > 0 ||
        serverBlueprint.error
      )
    ) {
      return state;
    }

    await new Promise((resolve) => setTimeout(resolve, 1500));
  }

  throw new Error("timeout waiting for legacy retry to update server blueprint state");
}

async function waitForNewBlueprintReady(browser, sessionId, timeout = 180000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt <= timeout) {
    const state = await browser.evaluate(
      sessionId,
      `(() => {
        const conversation = typeof getActiveConversation === 'function' ? getActiveConversation() : null;
        const blueprintCard = document.querySelector('.problem-plan-card--blueprint');
        const button = blueprintCard?.querySelector('[data-action="continue-problem-blueprint"]') || null;
        const blueprint = Array.isArray(conversation?.messages)
          ? conversation.messages.find((message) => message.messageKind === 'problem_blueprint')
          : null;
        return {
          buttonText: button?.textContent?.trim() || '',
          buttonPresent: Boolean(button),
          blueprintStatus: blueprint?.status || '',
          blueprintError: blueprint?.error || '',
          blueprintContentLength: typeof blueprint?.content === 'string' ? blueprint.content.length : 0,
        };
      })()`
    );
    if (state.buttonPresent || state.blueprintError || state.blueprintContentLength > 0) {
      return state;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error("timeout waiting for new blueprint to finish");
}

async function run() {
  const versionResponse = await fetch(`${chromeHost}/json/version`);
  if (!versionResponse.ok) {
    throw new Error(`debug endpoint unavailable: ${versionResponse.status}`);
  }
  const version = await versionResponse.json();
  const browser = new BrowserCDP(version.webSocketDebuggerUrl);
  await browser.connect();

  const created = await browser.send("Target.createTarget", { url: "about:blank" });
  const targetId = created.targetId;
  const attached = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const sessionId = attached.sessionId;

  await browser.send("Page.enable", {}, sessionId);
  await browser.send("Runtime.enable", {}, sessionId);
  await browser.send("Log.enable", {}, sessionId);
  await browser.send("Network.enable", {}, sessionId);
  await browser.send("Emulation.setDeviceMetricsOverride", {
    width: 1512,
    height: 980,
    deviceScaleFactor: 1,
    mobile: false,
  }, sessionId);

  let load = createLoadWaiter(browser, sessionId);
  await browser.send("Page.navigate", { url: `${baseUrl}/?ts=${Date.now()}` }, sessionId);
  await load;
  await browser.waitForSelector(sessionId, "#composerInput", 30000);

  const legacyTargets = getLegacyProblemConversationTargets();
  const summary = {
    legacyTargets,
    completedState: null,
    retryableBefore: null,
    retryableAfterClick: null,
    newFlow: null,
    screenshots: [],
  };

  if (legacyTargets.completedConversationId) {
    await selectConversation(browser, sessionId, legacyTargets.completedConversationId);
    await browser.waitForSelector(sessionId, ".problem-plan-card--strategy", 60000);
    summary.completedState = await browser.evaluate(sessionId, buildPlanStateExpression());
    summary.screenshots.push(await browser.screenshot(sessionId, "legacy-completed-plan.png"));
    if (summary.completedState.retryable) {
      throw new Error("completed legacy conversation still shows retryable plan state");
    }
    if (!summary.completedState.hasAnswer) {
      throw new Error("completed legacy conversation lost answer state");
    }
    if (summary.completedState.planButtonText) {
      throw new Error("completed legacy conversation still shows continue-problem-plan button");
    }
  }

  if (legacyTargets.retryableConversationId) {
    await selectConversation(browser, sessionId, legacyTargets.retryableConversationId);
    await browser.waitForSelector(sessionId, ".problem-plan-card--strategy", 60000);
    summary.retryableBefore = await browser.evaluate(sessionId, buildPlanStateExpression());
    summary.screenshots.push(await browser.screenshot(sessionId, "legacy-retryable-plan-before.png"));
    if (!summary.retryableBefore.retryable) {
      throw new Error("retryable legacy conversation no longer reports retryable");
    }
    if (summary.retryableBefore.hasAnswer) {
      throw new Error("retryable legacy conversation incorrectly reports answer state");
    }
    if (!summary.retryableBefore.planButtonText) {
      throw new Error("retryable legacy conversation missing continue-problem-plan button");
    }

    await browser.click(sessionId, '[data-action="continue-problem-plan"]');
    summary.retryableAfterClick = await waitForLegacyRetryProgress(
      browser,
      sessionId,
      legacyTargets.retryableConversationId
    );
    summary.screenshots.push(await browser.screenshot(sessionId, "legacy-retryable-plan-after.png"));
  }

  if (process.env.PROBLEM_STATE_VERIFY_INCLUDE_NEW_FLOW === "1") {
    load = createLoadWaiter(browser, sessionId);
    await browser.send("Page.navigate", { url: `${baseUrl}/?ts=${Date.now()}&fresh=1` }, sessionId);
    await load;
    await browser.waitForSelector(sessionId, "#composerInput", 30000);
    await browser.click(sessionId, "#newConversationButton").catch(() => true);
    await browser.click(sessionId, "#composerAttachmentButton");
    await browser.waitForSelector(sessionId, '[data-composer-tool-action="problem"]', 10000);
    await browser.click(sessionId, '[data-composer-tool-action="problem"]');
    await browser.waitForSelector(sessionId, "#composerModePill", 10000);
    await browser.setValue(
      sessionId,
      "#composerInput",
      "已知函数 f(x)=x-a\\\\ln x（x>0），讨论方程 f(x)=0 的实根个数。"
    );
    await browser.click(sessionId, "#composerSubmit");
    await browser.waitForSelector(sessionId, ".problem-plan-card--strategy", 180000);
    await browser.waitForSelector(sessionId, '[data-action="continue-problem-plan"]', 180000);
    summary.screenshots.push(await browser.screenshot(sessionId, "new-problem-plan.png"));
    await browser.click(sessionId, '[data-action="continue-problem-plan"]');
    await browser.waitForSelector(sessionId, ".problem-plan-card--blueprint", 180000);
    summary.newFlow = await waitForNewBlueprintReady(browser, sessionId);
    summary.screenshots.push(await browser.screenshot(sessionId, "new-problem-blueprint.png"));
    if (summary.newFlow.blueprintError) {
      throw new Error(`new blueprint errored: ${summary.newFlow.blueprintError}`);
    }
  }

  fs.writeFileSync(
    path.join(screenshotDir, "problem-state-summary.json"),
    JSON.stringify(summary, null, 2)
  );
  console.log(JSON.stringify(summary, null, 2));

  await browser.send("Target.closeTarget", { targetId }).catch(() => null);
  process.exit(0);
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
