import { PassrightBrowser } from "./browser";

const main = async () => {
  const browser = await PassrightBrowser.launch({
    headless: false,
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  // visit detection site
  await page.goto("https://browserleaks.com/webgl");
  await page.waitForTimeout(8000);

  await page.screenshot({
    path: "02.passright-detection-webgl.png",
    fullPage: true,
  });

  await browser.close();
};

main().catch(console.timeLog);
