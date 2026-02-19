// TODO: THIS DOESN'T WORK, this still gets detected by https://arh.antoinevastel.com/bots/areyouheadless

/**
 * Ensure new headless mode is always enforced when running headless
 * Replaces `--headless` with `--headless=new` in Chrome arguments
 *
 * @param args - chrome launch arguments
 * @returns Modified arguments with new headless mode
 */
export const forceNewHeadlessMode = (args: string[]): string[] => {
  if (args.includes("--headless=new")) {
    console.log("02.[found pre-present --headless=new]");
    return args;
  }

  console.log("02.[did not find --headless=new and adding it on top]");
  return [...args, "--headless=new"];
};
