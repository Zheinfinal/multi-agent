const fs = require("fs");
const path = require("path");

const chromeHost = "http://127.0.0.1:9223";
const baseUrl = "http://127.0.0.1:3000";
const targetConversationId = "conversation-1776341266626-41e11333";
const screenshotDir = path.join(process.cwd(), "tmp-browser-check");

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
          text: entry.text || "",
          source: entry.source || "",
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
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`timeout ${method}`));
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

    return result.result ? result.result.value : undefined;
  }

  async waitForSelector(sessionId, selector, timeout = 30000) {
    const startedAt = Date.now();
    while (Date.now() - startedAt <= timeout) {
      const found = await this.evaluate(
        sessionId,
        `(() => Boolean(document.querySelector(${JSON.stringify(selector)})))()`
      );
      if (found) {
        return true;
      }
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    throw new Error(`timeout selector ${selector}`);
  }

  async waitForFunction(sessionId, expression, timeout = 30000) {
    const startedAt = Date.now();
    while (Date.now() - startedAt <= timeout) {
      const matched = await this.evaluate(
        sessionId,
        `(() => Boolean(${expression}))()`
      );
      if (matched) {
        return true;
      }
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    throw new Error(`timeout expression ${expression}`);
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

  async screenshot(sessionId, fileName) {
    const metrics = await this.send("Page.getLayoutMetrics", {}, sessionId);
    const width = Math.max(1280, Math.ceil(metrics.contentSize.width));
    const height = Math.max(900, Math.ceil(metrics.contentSize.height));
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

    const outputPath = path.join(screenshotDir, fileName);
    fs.writeFileSync(outputPath, Buffer.from(data.data, "base64"));
    return outputPath;
  }
}

async function run() {
  const versionResponse = await fetch(`${chromeHost}/json/version`);
  if (!versionResponse.ok) {
    throw new Error(`debug endpoint unavailable: ${versionResponse.status}`);
  }

  const version = await versionResponse.json();
  const browser = new BrowserCDP(version.webSocketDebuggerUrl);
  await browser.connect();

  console.log("[targeted-verify] create target");
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send(
    "Target.attachToTarget",
    { targetId, flatten: true }
  );
  await browser.send("Page.enable", {}, sessionId);
  await browser.send("Runtime.enable", {}, sessionId);
  await browser.send("Log.enable", {}, sessionId);

  console.log("[targeted-verify] open app");
  await browser.send("Page.navigate", { url: baseUrl }, sessionId);
  await browser.waitForSelector(sessionId, "[data-composer-mode=\"problem\"]", 90000);

  console.log("[targeted-verify] select conversation");
  const selectState = await browser.evaluate(
    sessionId,
    `(() => {
      if (typeof state !== "object" || typeof saveAndRender !== "function") {
        return {
          ok: false,
          hasState: typeof state,
          hasSaveAndRender: typeof saveAndRender,
        };
      }

      state.workspaceView = "conversation";
      state.activeConversationId = ${JSON.stringify(targetConversationId)};
      state.mobileSidebarOpen = false;
      if (typeof closeArtifactWorkspace === "function") {
        closeArtifactWorkspace({ renderNow: false });
      }
      saveAndRender();

      return {
        ok: true,
        title:
          typeof getActiveConversation === "function"
            ? getActiveConversation()?.title || ""
            : "",
      };
    })()`
  );
  console.log("[targeted-verify] selectState", JSON.stringify(selectState, null, 2));

  await browser.waitForSelector(sessionId, ".problem-answer", 90000);
  await browser.waitForSelector(
    sessionId,
    '[data-visualization-card][data-visualization-kind="geometry"] [data-visualization-action="open-artifact"]',
    90000
  );

  console.log("[targeted-verify] open geometry workspace");
  await browser.click(
    sessionId,
    '[data-visualization-card][data-visualization-kind="geometry"] [data-visualization-action="open-artifact"]'
  );
  await browser.waitForSelector(
    sessionId,
    '.artifact-workspace [data-visualization-card][data-visualization-kind="geometry"]',
    90000
  );
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const card = document.querySelector(
        '.artifact-workspace [data-visualization-card][data-visualization-kind="geometry"]'
      );
      return card && card.dataset.visualizationPhase === "ready";
    })()`,
    90000
  );
  await new Promise((resolve) => setTimeout(resolve, 600));

  const geometryDiagnostics = await browser.evaluate(
    sessionId,
    `(() => {
      const card = document.querySelector(
        '.artifact-workspace [data-visualization-card][data-visualization-kind="geometry"]'
      );
      if (!card) {
        return null;
      }

      return {
        phase: card.dataset.visualizationPhase || "",
        hasRetry: Boolean(
          card.querySelector('[data-visualization-action="retry-workspace"]')
        ),
        noteText: Array.from(
          card.querySelectorAll(".visual-card__status, .visual-card__workspace-note")
        )
          .map((node) => node.textContent.trim())
          .join(" | "),
        svgPathCount: card.querySelectorAll("[data-visualization-board] svg path").length,
        svgTextCount: card.querySelectorAll("[data-visualization-board] svg text").length,
        labels: Array.from(card.querySelectorAll("[data-visualization-board] svg text"))
          .map((node) => node.textContent.trim())
          .filter(Boolean),
      };
    })()`
  );
  const geometryShot = await browser.screenshot(
    sessionId,
    "targeted-geometry-regression.png"
  );

  console.log("[targeted-verify] open solution sheet");
  await browser.click(sessionId, '[data-action="open-solution-sheet"]');
  await browser.waitForSelector(
    sessionId,
    ".artifact-pane--solution-sheet .solution-sheet__paper",
    90000
  );
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const pane = document.querySelector(".artifact-pane--solution-sheet");
      if (!pane) {
        return false;
      }
      const text = pane.innerText || "";
      const hasRawMath = /\\\\\\(|\\\\\\[|\\$\\$?/.test(text);
      return Boolean(pane.querySelector(".katex")) || !hasRawMath;
    })()`,
    90000
  );
  await new Promise((resolve) => setTimeout(resolve, 400));

  const solutionDiagnostics = await browser.evaluate(
    sessionId,
    `(() => {
      const pane = document.querySelector(".artifact-pane--solution-sheet");
      if (!pane) {
        return null;
      }

      const text = pane.innerText || "";
      return {
        hasKatex: Boolean(pane.querySelector(".katex")),
        rawMathMatches: (text.match(/\\\\\\(|\\\\\\[|\\$\\$?/g) || []).length,
        preview: text.slice(0, 800),
      };
    })()`
  );
  const solutionShot = await browser.screenshot(
    sessionId,
    "targeted-solution-regression.png"
  );

  const summary = {
    consoleEntries: browser.consoleEntries,
    pageErrors: browser.pageErrors,
    geometryDiagnostics,
    solutionDiagnostics,
    screenshots: [geometryShot, solutionShot],
  };
  console.log(JSON.stringify(summary, null, 2));

  if (
    geometryDiagnostics?.hasRetry ||
    String(geometryDiagnostics?.noteText || "").includes("无法解析")
  ) {
    throw new Error("geometry regression still present");
  }

  if (!solutionDiagnostics?.hasKatex || solutionDiagnostics?.rawMathMatches > 0) {
    throw new Error("solution sheet regression still present");
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
