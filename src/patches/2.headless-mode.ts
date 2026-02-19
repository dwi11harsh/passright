/**
 * Ensure new headless mode is always enforced when running headless
 * Replaces `--headless` with `--headless=new` in Chrome arguments
 *
 * @param args - chrome launch arguments
 * @returns Modified arguments with new headless mode
 */

export const forceNewHeadlessMode = (args: string[]): string[] => {
  return args.map((arg) => {
    if (arg === "--headless") {
      return "--headless=new";
    }
    return arg;
  });
};
