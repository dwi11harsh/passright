import { PassrightBrowser } from "./browser";

const main = async () => {
  const browser = await PassrightBrowser.launch({
    headless: false,
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  // visit detection site
  await page.goto(
    "https://www.reddit.com/r/gameofthrones/comments/1r066pv/hi_rgameofthrones_im_ira_parker_the_showrunner_of/",
  );
  await page.waitForTimeout(8000);

  await page.screenshot({
    path: "test-screenshots/02.passright-detection-reddit.png",
    fullPage: true,
  });

  await browser.close();
};

main().catch(console.timeLog);
