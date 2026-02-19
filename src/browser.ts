import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
} from "playwright";
import { antiDetectionChromeSwitches } from "./patches/1.chromium-switches";
import { forceNewHeadlessMode } from "./patches/2.headless-mode";
import type { PassrightContextOptions, PassrightLaunchOptions } from "./types";

export class PassrightBrowser {
  private browser: Browser;
  private options: PassrightLaunchOptions;

  /**
   * PassrightBrowser wraps Playwright's Browser with stealth capabilities
   */
  private constructor(browser: Browser, options: PassrightLaunchOptions) {
    this.browser = browser;
    this.options = options;
  }

  /**
   * Launch a stealth browser instance
   */
  static launch = async (
    options: PassrightLaunchOptions = {},
  ): Promise<PassrightBrowser> => {
    const {
      stealth = true,
      fingerprintEvasion = false,
      ...playwrightOptions
    } = options;

    playwrightOptions.args = playwrightOptions.args || [];

    if (stealth) {
      playwrightOptions.args = antiDetectionChromeSwitches(
        playwrightOptions.args,
      );

      if (playwrightOptions.headless !== false) {
        playwrightOptions.headless = false;
        playwrightOptions.args = forceNewHeadlessMode(playwrightOptions.args);
      }
    }

    const browser = await chromium.launch(playwrightOptions);
    return new PassrightBrowser(browser, options);
  };

  /**
   * Create new browser context with stealth settings applied
   */
  newContext = async (
    options: PassrightContextOptions = {},
  ): Promise<BrowserContext> => {
    const context = await this.browser.newContext(options);

    // TODO: add: service worker fix
    // TODO: add: execution context management
    // TODO: add fingerpring evasion via init script

    return context;
  };

  /**
   * Create a new page in default context
   */
  newPage = async (options: PassrightContextOptions = {}): Promise<Page> => {
    const context = await this.newContext(options);
    return context.newPage();
  };

  /**
   * close the browser
   */
  close = async (): Promise<void> => {
    await this.browser.close();
  };
}
