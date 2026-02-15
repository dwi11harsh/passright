# Phase 1

- Bun runs .ts and .tsx natively
- By default, Playwright sets flags and exposes CDP usage that bot detection can see (e.g. `navigator.webdriver`, `Runtime.enable`).
- Patchright supports Chromium only
- Patchright removes or changes code so that automation is harder to detect (e.g. no `Runtime.enable`, different Chrome flags, init scripts via route injection). The Node.js package is `patchright`; you use it like Playwright: `import { chromium } from 'patchright'`.
- Need to add context (whatever we want or else Playwright will add it's own ( by default))

```ts
import { chromium } from "playwright";

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("about:blank");

  await context.close();
  await browser.close();
})();
```

# Phase 2

- **WAFs (Web Application Firewalls):** Often sit in front of a site and filter traffic by IP, headers, and request patterns. They can block or rate-limit requests that look automated.
- **Browser-level protection:** Services like Cloudflare, Kasada, Datadome, and Fingerprint.com run JavaScript in the browser and/or analyze TLS, headers, and behavior. They try to tell "real users" from "bots" and may show a CAPTCHA, block the page, or return different content.

## How Sites Detect Automation

#### 1. User-Agent

Browsers send a **User-Agent** string in HTTP requests. Default automation often sends something like `HeadlessChrome/...` or a string that includes "HeadlessChrome" or "Automation". Anti-bot systems can block or challenge such requests. A realistic User-Agent (matching a recent Chrome on a real OS) reduces this signal.

**Example of what real User-agent looks like:**

```ts
const context = await browser.newContext({
  userAgent:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
});
```

**Default:**

```ts
const context = await browser.newContext();
```

#### 2. `navigator.webdriver` and Chrome flags

- In the browser, JavaScript can read `navigator.webdriver`.
- When the browser is driven by WebDriver/Playwright/Puppeteer, this is usually set to `true`.
- Many detection scripts check it.
- Chrome also sets internal state when launched with automation flags. Patchright (and evasions) address this by:

**Solution:**

- **Chrome flags:** Removing `--enable-automation` and adding `--disable-blink-features=AutomationControlled` so the browser does not set the automation-controlled bit. That often makes `navigator.webdriver` false or absent.

- **`navigator.webdriver`** is a JavaScript property that returns `true` when the browser is automated (e.g., by Playwright/Selenium). Anti-bot scripts check it to block automation.

**Default in Playwright**:  
`navigator.webdriver` is `true` → easily detectable.

**To hide it**:  
Use Playwright's **Stealth** or custom `args` to override.

**Example – Remove `webdriver` flag**:

```ts
const browser = await chromium.launch({
  args: ["--disable-blink-features=AutomationControlled"],
});
const context = await browser.newContext();
await context.addInitScript(() => {
  Object.defineProperty(navigator, "webdriver", { get: () => undefined });
});
```

Now `navigator.webdriver` is `undefined` (same as real browser).

#### 3. CDP: `Runtime.enable` & `Console.enable` – Detection & Patchright Fix

Playwright uses Chrome DevTools Protocol (CDP).

- `Runtime.enable` – normally called to inject scripts → easily detected by anti-bots.
- `Console.enable` – signals DevTools attachment → also a fingerprint.

**Patchright removes both**:

- Scripts injected via `Page.addScriptToEvaluateOnNewDocument` or route interception – no `Runtime.enable` needed.
- Console API disabled – `console.log` from page won't reach Node (trade-off: use in‑page loggers).

# [RESTART]: Playwright Architecture

1. **Your script** calls the Playwright API (`chromium.launch()`, `page.goto()`, etc.)
2. **Playwright library** translates API calls into CDP (Chrome DevTools Protocol) messages
3. **CDP** messages are sent over a WebSocket to the browser process
4. **The browser** executes commands and sends events back

## Object Hierarchy

- **Browser**: The Chromium process. One per `chromium.launch()`
- **BrowserContext**: An isolated browser profile (like incognito). Shares browser but has separate cookies, storage
- **Page**: A single tab. Has frames and execution contexts
- **Frame**: The main frame or an iframe. Each has execution contexts
- **ExecutionContext**: A JavaScript runtime within a frame. The **main world** is where page scripts run. The **utility world** is for Playwright's internal scripts (intended to be invisible to the page)

```mermaid
graph TD
    Browser --> BrowserContext1[BrowserContext 1]
    Browser --> BrowserContext2[BrowserContext 2]
    BrowserContext1 --> Page1[Page 1]
    BrowserContext1 --> Page2[Page 2]
    Page1 --> Frame1[Main Frame]
    Frame1 --> SubFrame[Iframe]
    Frame1 --> EC1[ExecutionContext<br/>Main World]
    Frame1 --> EC2[ExecutionContext<br/>Utility World]
```

# How Playwright Gets Detected — The Big Picture

Vanilla Playwright does these things that anti-bot systems detect:

| What Playwright Does                         | How It's Detected                                                 |
| -------------------------------------------- | ----------------------------------------------------------------- |
| Calls `Runtime.enable` CDP command           | Anti-bot JS can detect Runtime domain activation via side effects |
| Uses `Page.addScriptToEvaluateOnNewDocument` | Leaves artifacts, creates observable isolated world               |
| Launches Chrome with `--enable-automation`   | Sets `navigator.webdriver = true`                                 |
| Uses `--disable-popup-blocking` flag         | Not present in normal Chrome                                      |
| Registers `__playwright_utility_world__`     | Visible via CDP domain                                            |
| Creates named bindings like `__pw_binding`   | Visible in global scope                                           |
| Enables `Console.enable` domain              | Creates observable console API attachment                         |

> [!IMPORTANT]
> All 22 Patchright patches work together to fix these issues. They are NOT independent — many patches depend on changes from other patches. That's why we implement them incrementally and test at each step.

# Chrome DevTools Protocol (CDP)

> CDP is the protocol that Playwright uses to control Chrome. Understanding it is essential.

## What CDP Looks Like

Every CDP interaction is a JSON message over WebSocket:

```json
// → Request (your script → browser)
{
  "id": 1,
  "method": "Page.navigate",
  "params": { "url": "https://example.com" }
}

// ← Response (browser → your script)
{
  "id": 1,
  "result": { "frameId": "ABC123", "loaderId": "DEF456" }
}

// ← Event (browser → your script, unsolicited)
{
  "method": "Page.loadEventFired",
  "params": { "timestamp": 1234567890.0 }
}
```

## CDP Domains You Need to Know

| Domain              | Purpose                                 | Detection Risk                                            |
| ------------------- | --------------------------------------- | --------------------------------------------------------- |
| `Runtime`           | Execute JS, manage execution contexts   | **HIGH** — `Runtime.enable` is the #1 detection signal    |
| `Page`              | Navigation, lifecycle, script injection | Medium — `addScriptToEvaluateOnNewDocument` is detectable |
| `Network` / `Fetch` | Request/response interception           | Low — normal browser extension behavior                   |
| `DOM`               | Node inspection, shadow DOM traversal   | Low                                                       |
| `Emulation`         | Device emulation, viewport, timezone    | Medium — if settings are inconsistent                     |
| `Debugger`          | Break/step, script events               | High — creates observable state                           |

# The `Runtime.enable` Problem — Deep Dive

_This is the single most important concept in this entire project._

When a CDP client sends the `Runtime.enable` command, it instructs the browser to start emitting events related to the JavaScript runtime. Specifically, it enables:

- **`Runtime.consoleAPICalled`** – emitted whenever the page calls `console.log`, `console.error`, etc.
- **`Runtime.executionContextCreated`** – emitted when a new execution context is created (e.g., when a new frame is loaded, an isolated world is created, or a worker starts).
- **`Runtime.exceptionThrown`** – emitted when an uncaught JavaScript exception occurs.

In typical automation scenarios, these events are essential for observing console output, tracking new contexts (e.g., for iframes), and catching errors. Therefore, most tools enable the Runtime domain as soon as they attach to a page.

- Enabling `Runtime` doesn’t just start sending events—it also modifies the internal behaviour of the V8 JavaScript engine in subtle ways.

When `Runtime.enable` is issued by a browser automation tool (e.g., via DevTools protocol), the browser activates the DevTools inspector for the target context, V8 switches into a debug-aware mode, and the call stack reflects the DevTools agent routing and any debugger pauses. In the Chromium codebase, this behavior is exercised in auction worklet tests that simulate a debugger session: they send `Runtime.enable` and `Debugger.enable` commands, then wait for `Runtime.executionContextCreated` and `Debugger.scriptParsed` notifications, and finally resume with `Runtime.runIfWaitingForDebugger` [[auction_v8_helper_unittest.cc#923-928]] [[auction_v8_helper_unittest.cc#933-945]] [[auction_v8_helper_unittest.cc#952-962]]. In multi-threaded worklet tests, both threads must be resumed before execution proceeds, demonstrating that the browser coordinates pauses across V8 isolates [[seller_worklet_unittest.cc#5809-5820]] [[seller_worklet_unittest.cc#5827-5842]].

- **Browser**: The DevTools agent is attached to the renderer process and starts emitting runtime events. The browser may also enforce site-specific V8 policies (e.g., disabling JIT or optimizations) when a debugging session is active, as indicated by the per-site V8 optimization controls in `RenderProcessHostImpl` and `ContentBrowserClient` [[render_process_host_impl.cc#4700-4710]] [[content_browser_client.h#2859-2874]].
- **Stack**: The call stack includes the DevTools protocol dispatch (e.g., `TestChannel::RunCommandAndWaitForResult` in tests) and V8 inspector callbacks. When `Runtime.runIfWaitingForDebugger` is sent, the stack unwinds from the paused state back to normal script execution [[seller_worklet_unittest.cc#5719-5724]].
- **V8**: V8 enters debug mode, creates execution contexts, and sends `scriptParsed` events. It may disable or defer optimizations while debugging, and it respects site-specific policies such as `AreV8OptimizationsEnabledForSite` [[content_browser_client.h#2864-2870]].

## Notes

- The cited snippets are from unit tests that simulate DevTools interactions; the actual browser-side `Runtime.enable` handler implementation is not shown here.
- The behavior can vary per site due to JIT and V8 optimization policies [[render_process_host_impl.cc#4700-4710]].
- In multi-threaded contexts (e.g., auction worklets), all debugger sessions must be resumed for execution to continue [[seller_worklet_unittest.cc#5827-5842]].

> [!NOTE]
>
> # From Chromium Codebase
>
> When `Runtime.enable` is issued by a browser automation tool (e.g., via DevTools protocol), the browser activates the DevTools inspector for the target context, V8 switches into a debug-aware mode, and the call stack reflects the DevTools agent routing and any debugger pauses. In the Chromium codebase, this behavior is exercised in auction worklet tests that simulate a debugger session: they send `Runtime.enable` and `Debugger.enable` commands, then wait for `Runtime.executionContextCreated` and `Debugger.scriptParsed` notifications, and finally resume with `Runtime.runIfWaitingForDebugger` [[auction_v8_helper_unittest.cc#923-928]] [[auction_v8_helper_unittest.cc#933-945]] [[auction_v8_helper_unittest.cc#952-962]]. In multi-threaded worklet tests, both threads must be resumed before execution proceeds, demonstrating that the browser coordinates pauses across V8 isolates [[seller_worklet_unittest.cc#5809-5820]] [[seller_worklet_unittest.cc#5827-5842]].
>
> - **Browser**: The DevTools agent is attached to the renderer process and starts emitting runtime events. The browser may also enforce site-specific V8 policies (e.g., disabling JIT or optimizations) when a debugging session is active, as indicated by the per-site V8 optimization controls in `RenderProcessHostImpl` and `ContentBrowserClient` [[render_process_host_impl.cc#4700-4710]] [[content_browser_client.h#2859-2874]].
> - **Stack**: The call stack includes the DevTools protocol dispatch (e.g., `TestChannel::RunCommandAndWaitForResult` in tests) and V8 inspector callbacks. When `Runtime.runIfWaitingForDebugger` is sent, the stack unwinds from the paused state back to normal script execution [[seller_worklet_unittest.cc#5719-5724]].
> - **V8**: V8 enters debug mode, creates execution contexts, and sends `scriptParsed` events. It may disable or defer optimizations while debugging, and it respects site-specific policies such as `AreV8OptimizationsEnabledForSite` [[content_browser_client.h#2864-2870]].

> [!TIP]
> You can observe CDP traffic yourself! Launch Chrome with `--remote-debugging-port=9222`, then open `chrome://inspect` in another Chrome window. You'll see all CDP messages in real-time.
