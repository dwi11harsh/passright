import { PassrightBrowser } from "./browser";

interface LinksArrayInterface {
  name: string;
  link: string;
}

const TEST_LINKS_ARRAY: LinksArrayInterface[] = [
  {
    name: "SannySoft",
    link: "https://bot.sannysoft.com",
  },
  {
    name: "AreYouABot",
    link: "https://deviceandbrowserinfo.com/are_you_a_bot",
  },
  {
    name: "AreYouHeadless",
    link: "https://arh.antoinevastel.com/bots/areyouheadless",
  },
  {
    name: "Webgl",
    link: "https://browserleaks.com/webgl",
  },
  {
    name: "Reddit",
    link: "https://www.reddit.com/r/gameofthrones/comments/1r066pv/hi_rgameofthrones_im_ira_parker_the_showrunner_of/",
  },
];

const main = async () => {
  const browser = await PassrightBrowser.launch({
    headless: false,
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  const currLink = TEST_LINKS_ARRAY[4];
  // visit detection site
  await page.goto(currLink?.link!);
  await page.waitForTimeout(3000);

  await page.screenshot({
    path: `test-screenshots/03.passright-detection-${currLink?.name}.png`,
    fullPage: true,
  });

  const webdriverValue = await page.evaluate(
    () => (navigator as any).webdriver,
  );
  console.log(`navigator.webdriver = ${webdriverValue}`);

  await browser.close();
};

main().catch(console.timeLog);
