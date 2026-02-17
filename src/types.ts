import type { LaunchOptions, BrowserContextOptions } from "playwright";

/** Options for launching Passright browser */
export interface PassrightLaunchOptions extends LaunchOptions {
  // Enable all stealth patches. Default: true
  stealth?: boolean;
  // Enable fingerprint evasion. Default: false
  fingerprintEvasion?: boolean;
}

/** Options for creating Passright browser context */
export interface PassrightContextOptions extends BrowserContextOptions {
  // enable captcha auto-solving. Default: false
  captchaSolving?: boolean;
  // CAPTCHA solver API key
  captchaApiKey?: string;
}
