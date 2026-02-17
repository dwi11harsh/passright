import { PassrightBrowser } from "./browser";

const main = async () => {
  const browser = await PassrightBrowser.launch({
    headless: false,
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  // visit detection site
  await page.goto("https://deviceandbrowserinfo.com/are_you_a_bot");
  await page.waitForTimeout(8000);

  await page.screenshot({
    path: "02.passright-detection-areyouabot.png",
    fullPage: true,
  });

  await browser.close();
};

main().catch(console.timeLog);
