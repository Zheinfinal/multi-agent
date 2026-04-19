const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const chromeHost = "http://127.0.0.1:9223";
const baseUrl = "http://127.0.0.1:3000";
const screenshotDir = path.join(process.cwd(), "tmp-browser-check");
const dbFile = path.join(process.cwd(), "data", "workbench.sqlite");

fs.mkdirSync(screenshotDir, { recursive: true });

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
        // Ignore transient execution-context failures while the page updates.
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
        // Ignore transient execution-context failures while the page updates.
      }
      await new Promise((resolve) => setTimeout(resolve, 120));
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

  async scrollIntoView(sessionId, selector) {
    return this.evaluate(
      sessionId,
      `(() => {
        const element = document.querySelector(${JSON.stringify(selector)});
        if (!element) {
          return false;
        }
        element.scrollIntoView({ block: 'center', inline: 'nearest' });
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
    const filePath = path.join(screenshotDir, fileName);
    fs.writeFileSync(filePath, Buffer.from(data.data, "base64"));
    return filePath;
  }
}

function createLoadWaiter(browser, sessionId) {
  return new Promise((resolve) => browser.on("Page.loadEventFired", resolve, sessionId));
}

async function selectConversation(browser, sessionId, conversationId) {
  if (!conversationId) {
    throw new Error("missing conversationId");
  }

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
      state.activeConversationId = ${JSON.stringify(conversationId)};
      state.mobileSidebarOpen = false;
      if (typeof closeArtifactWorkspace === "function") {
        closeArtifactWorkspace({ renderNow: false });
      }
      saveAndRender();

      const conversation =
        typeof getActiveConversation === "function" ? getActiveConversation() : null;
      return {
        ok: true,
        title: conversation?.title || "",
        messageCount: Array.isArray(conversation?.messages) ? conversation.messages.length : 0,
      };
    })()`
  );

  if (!selectState?.ok) {
    throw new Error(`failed to select conversation: ${JSON.stringify(selectState)}`);
  }

  return selectState;
}

function buildAnswerDiagnosticsExpression() {
  return `(() => {
    const assistantMessages = Array.from(document.querySelectorAll('.message--assistant'));
    const lastMessage = assistantMessages[assistantMessages.length - 1];
    if (!lastMessage) {
      return null;
    }

    const answerRoot = lastMessage.querySelector('.problem-answer');
    const headings = Array.from(
      lastMessage.querySelectorAll('.problem-answer__section-title, h1, h2, h3, h4')
    ).map((node) => (node.textContent || '').trim()).filter(Boolean);

    return {
      hasProblemAnswer: Boolean(answerRoot),
      hasInsight: Boolean(lastMessage.querySelector('.problem-answer__section--insight')),
      hasConclusion: Boolean(lastMessage.querySelector('.problem-answer__section--conclusion')),
      hasSolutionButton: Boolean(lastMessage.querySelector('[data-action="open-solution-sheet"]')),
      numberedProblemHeadings: headings.filter((heading) => /^问题\\s*\\d+/.test(heading)),
      headings,
      katexCount: lastMessage.querySelectorAll('.katex').length,
      rawMathMatches: (lastMessage.innerText.match(/\\\\\\(|\\\\\\[|\\$\\$?/g) || []).length,
      preview: (lastMessage.innerText || '').slice(0, 1800),
    };
  })()`;
}

function buildRenderedMathReadyExpression() {
  return `(() => {
    const assistantMessages = Array.from(document.querySelectorAll('.message--assistant'));
    const lastMessage = assistantMessages[assistantMessages.length - 1];
    if (!lastMessage) {
      return false;
    }

    const answerRoot = lastMessage.querySelector('.problem-answer');
    if (!answerRoot) {
      return false;
    }

    const headings = Array.from(answerRoot.querySelectorAll('.problem-answer__section-title'))
      .map((node) => (node.textContent || '').trim())
      .filter(Boolean);
    const hasNumberedProblems = headings.some((heading) => /^问题\\s*\\d+/.test(heading));
    const text = lastMessage.innerText || '';
    const hasRawMath = /\\\\\\(|\\\\\\[|\\$\\$?/g.test(text);
    const hasRenderedMath = Boolean(lastMessage.querySelector('.katex'));

    return (
      Boolean(answerRoot.querySelector('.problem-answer__section--insight')) &&
      Boolean(answerRoot.querySelector('.problem-answer__section--conclusion')) &&
      !hasNumberedProblems &&
      (hasRenderedMath || !hasRawMath)
    );
  })()`;
}

function buildSolutionSheetReadyExpression() {
  return `(() => {
    const pane = document.querySelector('.artifact-pane--solution-sheet');
    if (!pane) {
      return false;
    }

    const text = pane.innerText || '';
    const hasRawMath = /\\\\\\(|\\\\\\[|\\$\\$?/g.test(text);
    const hasRenderedMath = Boolean(pane.querySelector('.katex'));

    return Boolean(pane.querySelector('.solution-sheet__paper')) && (hasRenderedMath || !hasRawMath);
  })()`;
}

function buildVisualizationPreviewReadyExpression(kind = "graph") {
  return `(() => {
    const card = document.querySelector('[data-visualization-card][data-visualization-kind="${kind}"]');
    if (!card) {
      return false;
    }
    return Boolean(card.querySelector('.visual-card__preview-shell--static'));
  })()`;
}

function buildVisualizationWorkspaceReadyExpression() {
  return `(() => {
    const card = document.querySelector('.artifact-workspace [data-visualization-card]');
    if (!card) {
      return false;
    }
    const board = card.querySelector('[data-visualization-board] svg, [data-visualization-board] canvas');
    return card.dataset.visualizationPhase === 'ready' && Boolean(board);
  })()`;
}

function buildGeometryFixtureExpression() {
  return `(() => {
    if (
      typeof getActiveConversation !== 'function' ||
      typeof saveAndRender !== 'function'
    ) {
      return {
        ok: false,
        reason: 'missing runtime helpers',
      };
    }

    const rawCode = JSON.stringify(
      {
        version: 1,
        title: '动态几何示意',
        viewport: { xmin: -6, xmax: 6, ymin: -4, ymax: 5 },
        objects: [
          {
            id: 'C',
            type: 'ellipse',
            center: [0, 0],
            a: 5,
            b: 3,
            label: 'C',
            style: {
              strokeColor: '#2e7be9',
              lineWidth: 2.4,
              fillColor: '#dbeafe',
              fillOpacity: 0.12,
            },
          },
          {
            id: 'F1',
            type: 'point',
            coordinate: [-4, 0],
            label: 'F1',
            style: { strokeColor: '#111827', fillColor: '#111827', radius: 4.6 },
          },
          {
            id: 'F2',
            type: 'point',
            coordinate: [4, 0],
            label: 'F2',
            style: { strokeColor: '#111827', fillColor: '#111827', radius: 4.6 },
          },
          {
            id: 'omega',
            type: 'circle',
            center: [0, 0],
            radius: 4,
            label: 'ω',
            style: {
              strokeColor: '#94a3b8',
              lineWidth: 1.8,
              lineStyle: 'dashed',
            },
          },
          {
            id: 'P',
            type: 'point',
            coordinate: [3.307, 2.25],
            label: 'P',
            style: { strokeColor: '#111827', fillColor: '#111827', radius: 4.6 },
          },
          {
            id: 'PF1',
            type: 'segment',
            endpoints: ['P', 'F1'],
            style: {
              strokeColor: '#2e7be9',
              lineWidth: 2.2,
            },
          },
          {
            id: 'PF2',
            type: 'segment',
            endpoints: ['P', 'F2'],
            style: {
              strokeColor: '#2e7be9',
              lineWidth: 2.2,
            },
          },
          {
            id: 'F1F2',
            type: 'segment',
            endpoints: ['F1', 'F2'],
            style: {
              strokeColor: '#475569',
              lineWidth: 2,
            },
          },
        ],
      },
      null,
      2
    );

    const conversation = getActiveConversation();
    const assistantMessages = Array.isArray(conversation?.messages)
      ? conversation.messages.filter(
          (message) => message.role === 'assistant' && message.messageKind === 'standard'
        )
      : [];
    const targetMessage = assistantMessages[assistantMessages.length - 1];
    if (!targetMessage) {
      return {
        ok: false,
        reason: 'missing answer message',
      };
    }

    const geometryBlock = '\\n\\n\`\`\`geometry\\n' + rawCode + '\\n\`\`\`';
    if (!String(targetMessage.content || '').includes('\`\`\`geometry')) {
      targetMessage.content = String(targetMessage.content || '') + geometryBlock;
      saveAndRender();
    }

    const card = document.querySelector(
      '[data-message-id="' +
        targetMessage.id +
        '"] [data-visualization-card][data-visualization-kind="geometry"]'
    );
    return {
      ok: Boolean(card),
      hasStaticPreview: Boolean(card?.querySelector('.visual-card__preview-shell--static')),
      selector:
        '[data-message-id="' +
        targetMessage.id +
        '"] [data-visualization-card][data-visualization-kind="geometry"] [data-visualization-action="open-artifact"]',
    };
  })()`;
}

function buildVisualizationWorkspaceDiagnosticsExpression() {
  return `(() => {
    const card = document.querySelector('.artifact-workspace [data-visualization-card]');
    if (!card) {
      return null;
    }

    return {
      phase: card.dataset.visualizationPhase || '',
      hasStaticPreview: Boolean(card.querySelector('.visual-card__preview-shell--workspace')),
      hasRetry: Boolean(card.querySelector('[data-visualization-action="retry-board"]:not([hidden])')),
      hasBoardSvg: Boolean(card.querySelector('[data-visualization-board] svg')),
      hasBoardCanvas: Boolean(card.querySelector('[data-visualization-board] canvas')),
      svgPathCount: card.querySelectorAll('[data-visualization-board] svg path').length,
      svgCircleCount: card.querySelectorAll('[data-visualization-board] svg circle').length,
      svgTextCount: card.querySelectorAll('[data-visualization-board] svg text').length,
      pathSamples: Array.from(card.querySelectorAll('[data-visualization-board] svg path'))
        .slice(0, 10)
        .map((node) => {
          let bbox = null;
          try {
            const rect = node.getBBox();
            bbox = {
              x: Number(rect.x || 0),
              y: Number(rect.y || 0),
              width: Number(rect.width || 0),
              height: Number(rect.height || 0),
            };
          } catch (error) {
            bbox = null;
          }
          const computed = window.getComputedStyle(node);
          return {
            className: node.getAttribute('class') || '',
            stroke: node.getAttribute('stroke') || node.style.stroke || '',
            fill: node.getAttribute('fill') || node.style.fill || '',
            strokeOpacity: node.getAttribute('stroke-opacity') || node.style.strokeOpacity || '',
            opacity: node.getAttribute('opacity') || node.style.opacity || '',
            display: computed.display || '',
            visibility: computed.visibility || '',
            computedOpacity: computed.opacity || '',
            dLength: (node.getAttribute('d') || '').length,
            dPreview: (node.getAttribute('d') || '').slice(0, 220),
            bbox,
          };
        }),
      svgMarkupPreview: ((card.querySelector('[data-visualization-board] svg') || {}).outerHTML || '').slice(0, 2400),
      status: (card.querySelector('[data-visualization-status]')?.textContent || '').trim(),
    };
  })()`;
}

async function run() {
  const mark = (label) => console.log(`[browser-check] ${label}`);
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

  mark("open app");
  let load = createLoadWaiter(browser, sessionId);
  await browser.send("Page.navigate", { url: `${baseUrl}/?ts=${Date.now()}` }, sessionId);
  await load;

  mark("wait composer");
  await browser.waitForSelector(sessionId, "#composerInput", 20000);
  await browser.waitForSelector(sessionId, "#composerSubmit", 20000);

  mark("switch to problem mode");
  await browser.click(sessionId, "#newConversationButton").catch(() => true);
  await browser.click(sessionId, "#composerAttachmentButton");
  await browser.waitForSelector(sessionId, '[data-composer-tool-action="problem"]', 10000);
  await browser.click(sessionId, '[data-composer-tool-action="problem"]');
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const pill = document.querySelector('#composerModePill');
      return Boolean(pill && !pill.hidden && (pill.textContent || '').trim().length);
    })()`,
    10000
  );

  mark("submit problem");
  await browser.setValue(
    sessionId,
    "#composerInput",
    "已知函数 f(x)=x-a\\\\ln x（x>0）。讨论方程 f(x)=0 的实根个数，并说明参数 a 的取值范围。"
  );
  await browser.waitForFunction(
    sessionId,
    `(() => {
      const button = document.querySelector('#composerSubmit');
      return Boolean(button && !button.disabled);
    })()`,
    10000
  );
  await browser.click(sessionId, "#composerSubmit");

  mark("wait strategy");
  await browser.waitForSelector(sessionId, ".problem-plan-card--strategy", 180000);
  const strategyStateSnapshot = await browser.evaluate(
    sessionId,
    `(() => {
      const conversation = typeof getActiveConversation === 'function' ? getActiveConversation() : null;
      const strategyCard = document.querySelector('.problem-plan-card--strategy');
      const button = strategyCard?.querySelector('[data-action="continue-problem-plan"]') || null;
      return {
        streamingTask: Boolean(state?.streamingTask),
        messages: Array.isArray(conversation?.messages)
          ? conversation.messages.map((message) => ({
              role: message.role,
              messageKind: message.messageKind,
              status: message.status,
              stopped: Boolean(message.stopped),
              error: message.error || "",
              contentLength: typeof message.content === 'string' ? message.content.length : 0,
            }))
          : [],
        strategyButtonPresent: Boolean(button),
        strategyButtonDisabled: Boolean(button?.disabled),
        strategyFooterHtml: strategyCard?.querySelector('.problem-plan-card__footer')?.innerHTML || '',
      };
    })()`
  );
  console.log("[browser-check] strategy-state", JSON.stringify(strategyStateSnapshot, null, 2));
  await browser.waitForSelector(sessionId, '[data-action="continue-problem-plan"]', 180000);
  await browser.scrollIntoView(sessionId, ".problem-plan-card--strategy");
  const planShot = await browser.screenshot(sessionId, "student-plan.png");

  mark("open blueprint");
  await browser.click(sessionId, '[data-action="continue-problem-plan"]');
  await browser.waitForSelector(sessionId, ".problem-plan-card--blueprint", 180000);
  const blueprintStateSnapshot = await browser.evaluate(
    sessionId,
    `(() => {
      const conversation = typeof getActiveConversation === 'function' ? getActiveConversation() : null;
      const blueprintCard = document.querySelector('.problem-plan-card--blueprint');
      const button = blueprintCard?.querySelector('[data-action="continue-problem-blueprint"]') || null;
      return {
        streamingTask: Boolean(state?.streamingTask),
        messages: Array.isArray(conversation?.messages)
          ? conversation.messages.map((message) => ({
              role: message.role,
              messageKind: message.messageKind,
              status: message.status,
              stopped: Boolean(message.stopped),
              error: message.error || "",
              contentLength: typeof message.content === 'string' ? message.content.length : 0,
            }))
          : [],
        blueprintButtonPresent: Boolean(button),
        blueprintButtonDisabled: Boolean(button?.disabled),
        blueprintFooterHtml: blueprintCard?.querySelector('.problem-plan-card__footer')?.innerHTML || '',
        hasStaticPreview: Boolean(
          blueprintCard?.querySelector('[data-visualization-card][data-visualization-kind="graph"] .visual-card__preview-shell--static')
        ),
      };
    })()`
  );
  console.log("[browser-check] blueprint-state", JSON.stringify(blueprintStateSnapshot, null, 2));
  let blueprintButtonReady = false;
  const blueprintWaitStartedAt = Date.now();
  while (Date.now() - blueprintWaitStartedAt <= 180000) {
    const blueprintWaitState = await browser.evaluate(
      sessionId,
      `(async () => {
        const conversation = typeof getActiveConversation === 'function' ? getActiveConversation() : null;
        const blueprintCard = document.querySelector('.problem-plan-card--blueprint');
        const button = blueprintCard?.querySelector('[data-action="continue-problem-blueprint"]') || null;
        const blueprintMessage = Array.isArray(conversation?.messages)
          ? conversation.messages.find((message) => message.messageKind === 'problem_blueprint')
          : null;
        const blueprintState = blueprintMessage && typeof getProblemBlueprintState === 'function'
          ? getProblemBlueprintState(conversation, blueprintMessage.id)
          : null;
        const rerenderedCardHtml =
          blueprintMessage &&
          typeof renderProblemBlueprintCard === 'function' &&
          conversation
            ? renderProblemBlueprintCard(conversation, blueprintMessage)
            : '';
        let serverMessages = [];
        if (conversation?.id) {
          try {
            const response = await fetch('/api/conversations/' + encodeURIComponent(conversation.id), {
              cache: 'no-store',
            });
            if (response.ok) {
              const snapshot = await response.json();
              serverMessages = Array.isArray(snapshot?.messages)
                ? snapshot.messages.map((message) => ({
                    role: message.role,
                    messageKind: message.messageKind || message.message_kind,
                    status: message.status,
                    contentLength: typeof message.content === 'string' ? message.content.length : 0,
                  }))
                : [];
            }
          } catch (error) {
            serverMessages = [{ error: String(error?.message || error) }];
          }
        }
        return {
          streamingTask: Boolean(state?.streamingTask),
          buttonPresent: Boolean(button),
          buttonDisabled: Boolean(button?.disabled),
          footerHtml: blueprintCard?.querySelector('.problem-plan-card__footer')?.innerHTML || '',
          blueprintState: blueprintState
            ? {
                pending: Boolean(blueprintState.pending),
                retryable: Boolean(blueprintState.retryable),
                used: Boolean(blueprintState.used),
                nextMessageId: blueprintState.nextMessage?.id || '',
              }
            : null,
          rerenderedContainsButton: /data-action="continue-problem-blueprint"/.test(rerenderedCardHtml),
          clientMessages: Array.isArray(conversation?.messages)
            ? conversation.messages.map((message) => ({
                role: message.role,
                messageKind: message.messageKind,
                status: message.status,
                contentLength: typeof message.content === 'string' ? message.content.length : 0,
              }))
            : [],
          serverMessages,
        };
      })()`
    );
    if (blueprintWaitState.buttonPresent) {
      blueprintButtonReady = true;
      break;
    }
    console.log("[browser-check] blueprint-wait-state", JSON.stringify(blueprintWaitState, null, 2));
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  if (!blueprintButtonReady) {
    throw new Error('timeout waiting selector: [data-action="continue-problem-blueprint"]');
  }
  await browser.waitForFunction(sessionId, buildVisualizationPreviewReadyExpression("graph"), 90000);
  await browser.scrollIntoView(sessionId, ".problem-plan-card--blueprint");
  const blueprintShot = await browser.screenshot(sessionId, "student-blueprint.png");

  mark("continue answer");
  await browser.click(sessionId, '[data-action="continue-problem-blueprint"]');
  await browser.waitForSelector(sessionId, ".problem-answer", 240000);
  await browser.waitForSelector(sessionId, '[data-action="open-solution-sheet"]', 240000);
  await browser.waitForFunction(
    sessionId,
    `(() => !document.querySelector('.message__markdown--streaming') && !document.querySelector('.message__stream-cursor'))()`,
    240000
  );
  await browser.waitForFunction(sessionId, buildRenderedMathReadyExpression(), 45000);
  await browser.scrollIntoView(sessionId, ".problem-answer__toolbar");
  const finalTopShot = await browser.screenshot(sessionId, "student-final-top.png");
  await browser.scrollIntoView(sessionId, ".problem-answer");
  const finalShot = await browser.screenshot(sessionId, "student-final.png");
  const finalDiagnostics = await browser.evaluate(sessionId, buildAnswerDiagnosticsExpression());

  mark("open graph workspace");
  await browser.scrollIntoView(
    sessionId,
    '[data-visualization-card][data-visualization-kind="graph"] [data-visualization-action="open-artifact"]'
  );
  await browser.click(
    sessionId,
    '[data-visualization-card][data-visualization-kind="graph"] [data-visualization-action="open-artifact"]'
  );
  await browser.waitForSelector(
    sessionId,
    '.artifact-workspace [data-visualization-card][data-visualization-phase="booting"]',
    45000
  );
  const graphBootShot = await browser.screenshot(sessionId, "graph-workspace-booting.png");
  await browser.waitForFunction(sessionId, buildVisualizationWorkspaceReadyExpression(), 45000);
  await new Promise((resolve) => setTimeout(resolve, 500));
  const graphReadyShot = await browser.screenshot(sessionId, "graph-workspace-ready.png");
  const visualizationDiagnostics = await browser.evaluate(
    sessionId,
    buildVisualizationWorkspaceDiagnosticsExpression()
  );

  mark("verify geometry preview and workspace");
  const geometryFixtureState = await browser.evaluate(sessionId, buildGeometryFixtureExpression());
  if (!geometryFixtureState?.ok || !geometryFixtureState.selector) {
    throw new Error(
      `geometry fixture setup failed: ${geometryFixtureState?.reason || "missing card"}`
    );
  }
  await browser.waitForFunction(sessionId, buildVisualizationPreviewReadyExpression("geometry"), 45000);
  const geometryPreviewShot = await browser.screenshot(sessionId, "geometry-preview-card.png");
  const geometryWorkspaceOpenState = await browser.evaluate(
    sessionId,
    `(() => {
      const button = document.querySelector(${JSON.stringify(geometryFixtureState.selector)});
      if (!button) {
        return { ok: false, reason: 'missing geometry fixture button' };
      }
      if (
        typeof buildArtifactDescriptor !== 'function' ||
        typeof openArtifactWorkspace !== 'function'
      ) {
        return { ok: false, reason: 'missing workspace open helpers' };
      }
      const card = button.closest('[data-visualization-card]');
      const descriptor = buildArtifactDescriptor(card);
      if (!descriptor) {
        return { ok: false, reason: 'failed to build geometry descriptor' };
      }
      openArtifactWorkspace(descriptor);
      return {
        ok: true,
        descriptorId: descriptor.id,
        kind: descriptor.kind,
      };
    })()`
  );
  if (!geometryWorkspaceOpenState?.ok) {
    throw new Error(
      `geometry workspace open failed: ${geometryWorkspaceOpenState?.reason || "unknown"}`
    );
  }
  const geometryWorkspaceBootState = await browser.evaluate(
    sessionId,
    `(() => {
      const card = document.querySelector(
        '.artifact-workspace [data-visualization-card][data-visualization-kind="geometry"]'
      );
      return {
        hasCard: Boolean(card),
        phase: card?.dataset.visualizationPhase || '',
        hasWorkspaceShell: Boolean(card?.querySelector('.visual-card__workspace-shell')),
        hasWorkspacePreview: Boolean(card?.querySelector('.visual-card__preview-shell--workspace')),
        hasBoardSvg: Boolean(card?.querySelector('[data-visualization-board] svg')),
      };
    })()`
  );
  console.log("[browser-check] geometry-boot-state", JSON.stringify(geometryWorkspaceBootState, null, 2));
  if (!geometryWorkspaceBootState?.hasCard || !geometryWorkspaceBootState?.hasWorkspacePreview) {
    throw new Error("geometry workspace shell missing immediately after open");
  }
  const geometryBootShot = await browser.screenshot(sessionId, "geometry-workspace-booting.png");
  await browser.waitForFunction(sessionId, buildVisualizationWorkspaceReadyExpression(), 45000);
  await new Promise((resolve) => setTimeout(resolve, 500));
  const geometryReadyShot = await browser.screenshot(sessionId, "geometry-workspace-ready.png");
  const geometryVisualizationDiagnostics = await browser.evaluate(
    sessionId,
    buildVisualizationWorkspaceDiagnosticsExpression()
  );
  if (geometryVisualizationDiagnostics?.hasRetry) {
    throw new Error("geometry workspace still shows retry state after ready");
  }
  if ((geometryVisualizationDiagnostics?.status || "").includes("无法解析")) {
    throw new Error(
      `geometry workspace unresolved reference: ${geometryVisualizationDiagnostics.status}`
    );
  }

  mark("open solution sheet");
  await browser.click(sessionId, '[data-action="open-solution-sheet"]');
  await browser.waitForSelector(sessionId, ".artifact-pane--solution-sheet .solution-sheet__paper", 90000);
  await browser.waitForFunction(sessionId, buildSolutionSheetReadyExpression(), 90000);
  const solutionShot = await browser.screenshot(sessionId, "student-solution-sheet.png");
  const solutionDiagnostics = await browser.evaluate(
    sessionId,
    `(() => {
      const pane = document.querySelector('.artifact-pane--solution-sheet');
      if (!pane) {
        return null;
      }
      return {
        hasPaper: Boolean(pane.querySelector('.solution-sheet__paper')),
        hasKatex: Boolean(pane.querySelector('.katex')),
        preview: (pane.innerText || '').slice(0, 1600),
      };
    })()`
  );
  if (!solutionDiagnostics?.hasKatex) {
    throw new Error("solution sheet math did not render");
  }

  mark("reload verify");
  load = createLoadWaiter(browser, sessionId);
  await browser.send("Page.reload", { ignoreCache: true }, sessionId);
  await load;
  await browser.waitForSelector(sessionId, ".problem-plan-card--strategy", 180000);
  await browser.waitForSelector(sessionId, ".problem-plan-card--blueprint", 180000);
  await browser.waitForSelector(sessionId, ".problem-answer", 180000);
  await browser.waitForSelector(sessionId, '[data-action="open-solution-sheet"]', 180000);
  await browser.waitForFunction(
    sessionId,
    `(() => !document.querySelector('.message__markdown--streaming') && !document.querySelector('.message__stream-cursor'))()`,
    180000
  );
  await browser.waitForFunction(sessionId, buildRenderedMathReadyExpression(), 90000);
  await browser.scrollIntoView(sessionId, ".problem-answer__toolbar");
  const reloadTopShot = await browser.screenshot(sessionId, "student-reload-top.png");
  await browser.scrollIntoView(sessionId, ".problem-answer");
  const reloadShot = await browser.screenshot(sessionId, "student-reload.png");
  const reloadDiagnostics = await browser.evaluate(sessionId, buildAnswerDiagnosticsExpression());
  await browser.scrollIntoView(
    sessionId,
    '[data-visualization-card][data-visualization-kind="graph"] [data-visualization-action="open-artifact"]'
  );
  await browser.click(
    sessionId,
    '[data-visualization-card][data-visualization-kind="graph"] [data-visualization-action="open-artifact"]'
  );
  await browser.waitForSelector(
    sessionId,
    '.artifact-workspace [data-visualization-card][data-visualization-phase="booting"]',
    45000
  );
  await browser.waitForFunction(sessionId, buildVisualizationWorkspaceReadyExpression(), 45000);
  const reloadVisualizationDiagnostics = await browser.evaluate(
    sessionId,
    buildVisualizationWorkspaceDiagnosticsExpression()
  );
  const reloadGraphShot = await browser.screenshot(sessionId, "graph-workspace-reload-ready.png");
  const legacyTargets = getLegacyProblemConversationTargets();
  const legacyStateChecks = [];

  for (const [label, conversationId] of [
    ["completed", legacyTargets.completedConversationId],
    ["retryable", legacyTargets.retryableConversationId],
  ]) {
    if (!conversationId) {
      legacyStateChecks.push({ label, conversationId: "", skipped: true });
      continue;
    }

    mark(`verify legacy ${label} conversation`);
    await selectConversation(browser, sessionId, conversationId);
    await browser.waitForSelector(sessionId, ".problem-plan-card--strategy", 90000);
    await new Promise((resolve) => setTimeout(resolve, 250));
    const legacyState = await browser.evaluate(
      sessionId,
      `(() => {
        const conversation = typeof getActiveConversation === 'function' ? getActiveConversation() : null;
        const planMessage = Array.isArray(conversation?.messages)
          ? conversation.messages.find((message) => message.messageKind === 'problem_plan')
          : null;
        const planState =
          planMessage && typeof getProblemPlanState === 'function'
            ? getProblemPlanState(conversation, planMessage.id)
            : null;
        const planCard = document.querySelector('.problem-plan-card--strategy');
        return {
          conversationId: conversation?.id || '',
          retryable: Boolean(planState?.retryable),
          used: Boolean(planState?.used),
          hasBlueprint: Boolean(planState?.hasBlueprint),
          hasAnswer: Boolean(planState?.hasAnswer),
          hint: planCard?.querySelector('.problem-plan-card__hint')?.textContent?.trim() || '',
          statusText: planCard?.querySelector('.status-pill')?.textContent?.trim() || '',
          planButtonText:
            planCard?.querySelector('[data-action="continue-problem-plan"]')?.textContent?.trim() || '',
        };
      })()`
    );
    legacyState.label = label;
    legacyStateChecks.push(legacyState);

    if (label === "completed") {
      if (legacyState.retryable) {
        throw new Error("completed legacy plan still reports retryable");
      }
      if (!legacyState.hasAnswer) {
        throw new Error("completed legacy plan did not report answer state");
      }
      if (legacyState.planButtonText) {
        throw new Error("completed legacy plan still shows continue-problem-plan action");
      }
    }

    if (label === "retryable") {
      if (!legacyState.retryable) {
        throw new Error("retryable legacy plan no longer reports retryable");
      }
      if (legacyState.hasAnswer) {
        throw new Error("retryable legacy plan incorrectly reports answer state");
      }
      if (!legacyState.planButtonText) {
        throw new Error("retryable legacy plan lost continue-problem-plan action");
      }
    }
  }

  const summary = {
    consoleEntries: browser.consoleEntries,
    pageErrors: browser.pageErrors,
    finalDiagnostics,
    visualizationDiagnostics,
    geometryVisualizationDiagnostics,
    solutionDiagnostics,
    reloadDiagnostics,
    reloadVisualizationDiagnostics,
    legacyStateChecks,
    screenshots: [
      planShot,
      blueprintShot,
      finalTopShot,
      finalShot,
      graphBootShot,
      graphReadyShot,
      geometryPreviewShot,
      geometryBootShot,
      geometryReadyShot,
      solutionShot,
      reloadTopShot,
      reloadShot,
      reloadGraphShot,
    ],
  };

  fs.writeFileSync(path.join(screenshotDir, "summary.json"), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));

  await browser.send("Target.closeTarget", { targetId });
  process.exit(0);
}

run().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exit(1);
});
