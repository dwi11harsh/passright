/**
 * Flags that vanilla Playwright sets but that reveal automation
 * these have to be removed from the launch args
 */
const SWITCHES_TO_REMOVE = [
  "--enable-automation",
  "--disable-popup-blocking",
  "--disable-component-extensions-with-background-pages",
  "--disable-background-networking",
  "--disable-default-apps",
  "--allow-pre-commit-input",
];

/**
 * Flags to add for stealth.
 */
const SWITCHES_TO_ADD = ["--disable-blink-features=AutomationControlled"];

/**
 * Change Chrome launch arguments
 * Remove automation flags and add anti-detection flag
 *
 * @param existingArgs - current arguments array from launch options
 * @returns new arguments array
 */
export const antiDetectionChromeSwitches = (
  existingArgs: string[] = [],
): string[] => {
  // filter out detectable switches
  const filteredSwitches = existingArgs.filter(
    (arg) => !SWITCHES_TO_REMOVE.some((sw) => arg.startsWith(sw)),
  );

  // add anti-detection switches
  for (const sw of SWITCHES_TO_ADD) {
    if (!filteredSwitches.includes(sw)) {
      filteredSwitches.push(sw);
    }
  }

  return filteredSwitches;
};
