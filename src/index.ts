import { chromium } from "playwright";

const main = async () => {
  console.log("[launching browser via vanilla playwright]");

  const browser = await chromium.launch({
    headless: false, // good for browser visibility
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  // visit bot detection site
  await page.goto("https://bot.sannysoft.com/");
  await page.waitForTimeout(8000);

  // take screenshot for baseling comparison
  await page.screenshot({
    path: "01.baseline.png",
    fullPage: true,
  });
  console.log("screenshot taken");

  await browser.close();
};

main().catch(console.error);
