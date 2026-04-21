const fs = require("fs");
const path = require("path");

const chromeHost = process.env.WORKBENCH_CHROME_HOST || "http://127.0.0.1:9226";
const baseUrl = process.env.WORKBENCH_BASE_URL || "http://127.0.0.1:3016";
const accessPassword = process.env.WORKBENCH_ACCESS_PASSWORD || "";
const targetTitleSnippet =
  process.env.WORKBENCH_PROBLEM_TITLE_SNIPPET || "已知函数 f ( x ) = e x";
const screenshotDir = path.join(process.cwd(), "tmp-browser-check");
const summaryPath = path.join(screenshotDir, "problem-mode-live-summary.json");

fs.mkdirSync(screenshotDir, { recursive: true });

class BrowserCDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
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
          type: message.params?.type || "",
          text: (message.params?.args || [])
            .map((arg) => arg.value ?? arg.description ?? "")
            .join(" "),
        });
      }

      if (message.method === "Log.entryAdded") {
        const entry = message.params?.entry || {};
        this.pageErrors.push({
          level: entry.level || "",
          source: entry.source || "",
          text: entry.text || "",
        });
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
        this.pending.delete(id);
        reject(new Error(`CDP timeout for ${method}`));
      }, 120000);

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

  async evaluate(sessionId, expression) {
    const result = await this.send(
      "Runtime.evaluate",
      {
        expression,
        awaitPromise: true,
        returnByValue: true,
      },
      sessionId
    );

    if (result.exceptionDetails) {
      const exception = result.exceptionDetails.exception;
      throw new Error(
        exception?.description ||
          exception?.value ||
          result.exceptionDetails.text ||
          "evaluation failed"
      );
    }

    return result.result?.value;
  }

  async waitForFunction(sessionId, expression, timeout = 30000) {
    const start = Date.now();
    while (Date.now() - start <= timeout) {
      try {
        const matched = await this.evaluate(sessionId, `(() => Boolean(${expression}))()`);
        if (matched) {
          return true;
        }
      } catch (error) {
        // Ignore transient execution context failures.
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    throw new Error(`timeout waiting for ${expression}`);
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

  async pressEscape(sessionId) {
    await this.send(
      "Input.dispatchKeyEvent",
      {
        type: "keyDown",
        key: "Escape",
        code: "Escape",
        windowsVirtualKeyCode: 27,
        nativeVirtualKeyCode: 27,
      },
      sessionId
    );
    await this.send(
      "Input.dispatchKeyEvent",
      {
        type: "keyUp",
        key: "Escape",
        code: "Escape",
        windowsVirtualKeyCode: 27,
        nativeVirtualKeyCode: 27,
      },
      sessionId
    );
  }

  async screenshot(sessionId, fileName, options = {}) {
    const metrics = await this.send("Page.getLayoutMetrics", {}, sessionId);
    const viewport = await this.evaluate(
      sessionId,
      `(() => {
        const visual = window.visualViewport;
        return {
          x: Math.max(0, Math.round(visual?.pageLeft ?? window.scrollX ?? 0)),
          y: Math.max(0, Math.round(visual?.pageTop ?? window.scrollY ?? 0)),
          width: Math.max(1, Math.round(visual?.width ?? window.innerWidth ?? 1440)),
          height: Math.max(1, Math.round(visual?.height ?? window.innerHeight ?? 960))
        };
      })()`
    );
    const fullPage = Boolean(options.fullPage);
    const width = fullPage
      ? Math.max(1440, Math.ceil(metrics.contentSize.width))
      : Math.max(1, Math.ceil(options.width || viewport.width));
    const height = fullPage
      ? Math.max(960, Math.ceil(metrics.contentSize.height))
      : Math.max(1, Math.ceil(options.height || viewport.height));
    const x = fullPage ? 0 : Math.max(0, Math.ceil(options.x ?? viewport.x));
    const y = fullPage ? 0 : Math.max(0, Math.ceil(options.y ?? viewport.y));
    const result = await this.send(
      "Page.captureScreenshot",
      {
        format: "png",
        captureBeyondViewport: true,
        clip: { x, y, width, height, scale: 1 },
      },
      sessionId
    );
    const target = path.join(screenshotDir, fileName);
    fs.writeFileSync(target, Buffer.from(result.data, "base64"));
    return target;
  }
}

async function unlockWorkbenchIfNeeded(browser, sessionId) {
  const gateVisible = await browser.evaluate(
    sessionId,
    `(() => Boolean(document.querySelector('#authGate') && !document.querySelector('#authGate').hidden))()`
  );
  if (!gateVisible) {
    return;
  }
  if (!accessPassword) {
    throw new Error("auth gate is visible but WORKBENCH_ACCESS_PASSWORD is not set");
  }
  await browser.evaluate(
    sessionId,
    `(() => {
      const input = document.querySelector('#authPasswordInput');
      const submit = document.querySelector('#authSubmitButton');
      if (!input || !submit) {
        throw new Error('missing auth controls');
      }
      input.value = ${JSON.stringify(accessPassword)};
      input.dispatchEvent(new Event('input', { bubbles: true }));
      submit.click();
      return true;
    })()`
  );
  await browser.waitForFunction(
    sessionId,
    `(() => Boolean(document.querySelector('#authGate')?.hidden && document.querySelector('#composerInput')))()`,
    10000
  );
}

async function run() {
  const { webSocketDebuggerUrl } = await fetch(`${chromeHost}/json/version`).then((response) =>
    response.json()
  );
  const browser = new BrowserCDP(webSocketDebuggerUrl);
  await browser.connect();

  let targetId = null;
  try {
    const target = await browser.send("Target.createTarget", { url: "about:blank" });
    targetId = target.targetId;
    const attach = await browser.send("Target.attachToTarget", {
      targetId,
      flatten: true,
    });
    const sessionId = attach.sessionId;

    await browser.send("Page.enable", {}, sessionId);
    await browser.send("Runtime.enable", {}, sessionId);
    await browser.send("Log.enable", {}, sessionId);
    await browser.send("DOM.enable", {}, sessionId);

    await browser.send(
      "Emulation.setDeviceMetricsOverride",
      { width: 1995, height: 1240, deviceScaleFactor: 1, mobile: false },
      sessionId
    );
    await browser.send("Page.navigate", { url: baseUrl }, sessionId);
    await browser.waitForFunction(
      sessionId,
      `(() => Boolean(document.querySelector('#appShell')))()`,
      30000
    );
    await unlockWorkbenchIfNeeded(browser, sessionId);

    await browser.waitForFunction(
      sessionId,
      `(() => Array.from(document.querySelectorAll('[data-conversation-id]')).length > 0)()`,
      30000
    );

    const summary = {
      ok: true,
      checkedAt: new Date().toISOString(),
      targetTitleSnippet,
      screenshots: {},
    };

    summary.sidebarMatch = await browser.evaluate(
      sessionId,
      `(() => {
        const buttons = Array.from(document.querySelectorAll('[data-conversation-id]'));
        const match = buttons.find((node) => (node.getAttribute('title') || '').includes(${JSON.stringify(
          targetTitleSnippet
        )}));
        if (!match) {
          return { found: false, availableTitles: buttons.slice(0, 12).map((node) => node.getAttribute('title') || '') };
        }
        match.click();
        return {
          found: true,
          title: match.getAttribute('title') || '',
          conversationId: match.getAttribute('data-conversation-id') || ''
        };
      })()`
    );

    if (!summary.sidebarMatch.found) {
      throw new Error(`missing target conversation: ${JSON.stringify(summary.sidebarMatch)}`);
    }

    await browser.waitForFunction(
      sessionId,
      `(() => {
        const title = document.querySelector('#conversationTitle');
        return Boolean(title && title.textContent.includes(${JSON.stringify("已知函数")}));
      })()`,
      30000
    );
    await browser.evaluate(
      sessionId,
      `(() => {
        if (typeof closeArtifactWorkspace === 'function') {
          closeArtifactWorkspace({ renderNow: true, restoreFocus: false });
        }
        const workspace = document.querySelector('#artifactWorkspace');
        if (workspace && !workspace.hidden) {
          workspace.hidden = true;
        }
        const scrollRoot = document.querySelector('#workspaceContent');
        const target = document.querySelector('.problem-stage-receipt, .problem-plan-card, .problem-answer');
        if (scrollRoot && target) {
          const rootRect = scrollRoot.getBoundingClientRect();
          const targetRect = target.getBoundingClientRect();
          scrollRoot.scrollTop += targetRect.top - rootRect.top - 12;
        } else {
          target?.scrollIntoView({ block: 'start', behavior: 'auto' });
        }
        return true;
      })()`
    );
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const receipts = Array.from(document.querySelectorAll('.problem-stage-receipt'));
        if (!receipts.length) {
          return false;
        }
        const containsRawMath = (text) =>
          String(text || '').includes('\\\\(') ||
          String(text || '').includes('\\\\frac') ||
          String(text || '').includes('\\\\neq') ||
          String(text || '').includes('\\\\times');
        const hasVisibleRawMath = (root) => {
          const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_TEXT,
            {
              acceptNode(node) {
                if (!containsRawMath(node.nodeValue)) {
                  return NodeFilter.FILTER_REJECT;
                }
                if (node.parentElement?.closest('.katex')) {
                  return NodeFilter.FILTER_REJECT;
                }
                return NodeFilter.FILTER_ACCEPT;
              }
            }
          );
          return Boolean(walker.nextNode());
        };
        return receipts.every((node) => !hasVisibleRawMath(node)) &&
          receipts.some((node) => node.querySelector('.katex'));
      })()`,
      15000
    );

    summary.mainView = await browser.evaluate(
      sessionId,
      `(() => {
        const workspace = document.querySelector('#workspaceContent');
        const thread = document.querySelector('#thread');
        const activeConversation = typeof getActiveConversation === 'function' ? getActiveConversation() : null;
        const solutionButton =
          document.querySelector('[data-action="open-solution-sheet"]') ||
          document.querySelector('.problem-answer__toolbar-action');
        const visualizationButton = document.querySelector('[data-visualization-action="open-artifact"]');
        const problemSection = document.querySelector('.problem-answer__section');
        const problemSectionBody = document.querySelector('.problem-answer__section-body');
        const problemSectionRect = problemSection?.getBoundingClientRect();
        const problemSectionBodyRect = problemSectionBody?.getBoundingClientRect();
        const artifactWorkspace = document.querySelector('#artifactWorkspace');
        return {
          appShellClassName: document.querySelector('#appShell')?.className || '',
          bodyClassName: document.body.className,
          artifactWorkspaceClassName: artifactWorkspace?.className || '',
          artifactWorkspaceHidden: Boolean(artifactWorkspace?.hidden),
          dockedArtifactOpen: Boolean(
            artifactWorkspace?.classList.contains('artifact-workspace--docked-open') ||
              document.querySelector('#appShell')?.classList.contains('app-shell--artifact-open')
          ),
          workspaceWidth: Math.round(workspace?.clientWidth || 0),
          threadWidth: Math.round(thread?.clientWidth || 0),
          firstAssistantBodyWidth: Math.round(
            document.querySelector('.message--assistant .message__body')?.getBoundingClientRect().width || 0
          ),
          workspaceRightGap: Math.round(window.innerWidth - (workspace?.getBoundingClientRect().right || 0)),
          problemSectionWidth: Math.round(problemSectionRect?.width || 0),
          problemSectionBodyWidth: Math.round(problemSectionBodyRect?.width || 0),
          problemSectionBodyRightGap: Math.round(
            problemSectionRect && problemSectionBodyRect ? problemSectionRect.right - problemSectionBodyRect.right : 0
          ),
          title: document.querySelector('#conversationTitle')?.textContent?.trim() || '',
          activeConversationId: activeConversation?.id || '',
          messageCount: Array.isArray(activeConversation?.messages) ? activeConversation.messages.length : 0,
          stageReceiptCount: document.querySelectorAll('.problem-stage-receipt').length,
          stageReceiptHeights: Array.from(document.querySelectorAll('.problem-stage-receipt')).map((node) =>
            Math.round(node.getBoundingClientRect().height)
          ),
          stageReceiptMathCount: document.querySelectorAll('.problem-stage-receipt .katex').length,
          stageReceiptRawMathStillVisible: (() => {
            const containsRawMath = (text) =>
              String(text || '').includes('\\\\(') ||
              String(text || '').includes('\\\\frac') ||
              String(text || '').includes('\\\\neq') ||
              String(text || '').includes('\\\\times');
            const walker = document.createTreeWalker(
              document.body,
              NodeFilter.SHOW_TEXT,
              {
                acceptNode(node) {
                  if (!node.nodeValue || !containsRawMath(node.nodeValue)) {
                    return NodeFilter.FILTER_REJECT;
                  }
                  if (node.parentElement?.closest('.katex')) {
                    return NodeFilter.FILTER_REJECT;
                  }
                  if (!node.parentElement?.closest('.problem-stage-receipt')) {
                    return NodeFilter.FILTER_REJECT;
                  }
                  return NodeFilter.FILTER_ACCEPT;
                }
              }
            );
            return Boolean(walker.nextNode());
          })(),
          solutionButtonPresent: Boolean(solutionButton),
          answerSectionCount: document.querySelectorAll('.problem-answer__section').length,
          planCardsUsed: Array.from(document.querySelectorAll('.problem-plan-card')).map((card) => ({
            title: card.querySelector('.problem-plan-card__title')?.textContent?.trim() || '',
            status: card.querySelector('.status-pill')?.textContent?.trim() || '',
            height: Math.round(card.getBoundingClientRect().height)
          })),
          solutionButtonText: solutionButton?.textContent?.trim() || '',
          visualizationButtonText: visualizationButton?.textContent?.trim() || ''
        };
      })()`
    );
    if (
      !summary.mainView.bodyClassName.includes("body--conversation-problem") ||
      summary.mainView.stageReceiptCount < 2 ||
      summary.mainView.answerSectionCount < 4 ||
      summary.mainView.planCardsUsed.length ||
      summary.mainView.threadWidth < 1500 ||
      summary.mainView.firstAssistantBodyWidth < 1500 ||
      summary.mainView.workspaceRightGap > 24 ||
      summary.mainView.dockedArtifactOpen ||
      summary.mainView.problemSectionBodyWidth < 900 ||
      summary.mainView.problemSectionBodyRightGap > 96 ||
      summary.mainView.stageReceiptMathCount < 1 ||
      summary.mainView.stageReceiptRawMathStillVisible ||
      !summary.mainView.solutionButtonPresent ||
      (summary.mainView.stageReceiptHeights[0] || 0) > 320 ||
      (summary.mainView.stageReceiptHeights[1] || 0) > 560
    ) {
      throw new Error(`problem mode main-view contract failed: ${JSON.stringify(summary.mainView)}`);
    }
    summary.screenshots.main = await browser.screenshot(sessionId, "problem-mode-live-main.png");

    await browser.evaluate(
      sessionId,
      `(() => {
        const solutionButton =
          document.querySelector('[data-action="open-solution-sheet"]') ||
          document.querySelector('.problem-answer__toolbar-action');
        if (!solutionButton) {
          throw new Error('missing solution sheet button');
        }
        solutionButton.click();
        return true;
      })()`
    );
    await browser.waitForFunction(
      sessionId,
      `(() => {
        const panel = document.querySelector('#artifactWorkspace');
        return Boolean(panel && !panel.hidden && (panel.classList.contains('is-open') || panel.classList.contains('panel--opening')));
      })()`,
      10000
    );
    summary.solutionSheet = await browser.evaluate(
      sessionId,
      `(() => ({
        className: document.querySelector('#artifactWorkspace')?.className || '',
        title: document.querySelector('#artifactWorkspaceTitle')?.textContent?.trim() || '',
        subtitle: document.querySelector('#artifactWorkspaceSubtitle')?.textContent?.trim() || '',
        firstHeading: document.querySelector('.solution-sheet__paper h1, .solution-sheet__paper h2, .solution-sheet__paper h3')?.textContent?.trim() || ''
      }))()`
    );
    summary.screenshots.solutionSheet = await browser.screenshot(sessionId, "problem-mode-live-solution-sheet.png");

    await browser.pressEscape(sessionId);
    await browser.waitForFunction(
      sessionId,
      `(() => Boolean(document.querySelector('#artifactWorkspace')?.hidden))()`,
      10000
    );

    const hasVisualizationCard = await browser.evaluate(
      sessionId,
      `(() => Boolean(document.querySelector('[data-visualization-action="open-artifact"]')))()`
    );
    if (hasVisualizationCard) {
      await browser.click(sessionId, '[data-visualization-action="open-artifact"]');
      await browser.waitForFunction(
        sessionId,
        `(() => {
          const panel = document.querySelector('#artifactWorkspace');
          return Boolean(panel && !panel.hidden && (panel.classList.contains('is-open') || panel.classList.contains('panel--opening')));
        })()`,
        10000
      );
      summary.visualization = await browser.evaluate(
        sessionId,
        `(() => ({
          className: document.querySelector('#artifactWorkspace')?.className || '',
          title: document.querySelector('#artifactWorkspaceTitle')?.textContent?.trim() || '',
          subtitle: document.querySelector('#artifactWorkspaceSubtitle')?.textContent?.trim() || '',
          activeKind: document.querySelector('#artifactWorkspaceBody')?.dataset.activeArtifactKind || ''
        }))()`
      );
      summary.screenshots.visualization = await browser.screenshot(sessionId, "problem-mode-live-visualization.png");
      await browser.pressEscape(sessionId);
      await browser.waitForFunction(
        sessionId,
        `(() => Boolean(document.querySelector('#artifactWorkspace')?.hidden))()`,
        10000
      );
    }

    summary.consoleEntries = browser.consoleEntries;
    summary.pageErrors = browser.pageErrors;
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    try {
      if (targetId) {
        await browser.send("Target.closeTarget", { targetId });
      }
    } catch (error) {
      // Ignore close failures.
    }
    try {
      browser.ws?.close();
    } catch (error) {
      // Ignore socket close failures.
    }
  }
}

run().catch((error) => {
  const payload = {
    ok: false,
    checkedAt: new Date().toISOString(),
    error: String(error?.stack || error?.message || error),
  };
  fs.writeFileSync(summaryPath, JSON.stringify(payload, null, 2));
  console.error(payload.error);
  process.exitCode = 1;
});
