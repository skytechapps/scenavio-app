// Start the local web server before running this smoke test.
const { chromium } = require("playwright-core");

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    args: ["--no-sandbox"],
  });
  try {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({ viewport: { width: 393, height: 852 }, reducedMotion });
      await page.goto("http://localhost:8081/play?id=hello-little-host", { waitUntil: "domcontentloaded" });
      await page.getByLabel("Conversation timeline").press("End");
      const notice = page.getByText("Video paused · Tap an answer to continue");
      await notice.waitFor();
      for (const name of ["It's a pleasure to meet you, too.", "Hello, Mochi!"]) {
        const button = page.getByRole("button", { name });
        await button.waitFor();
        const box = await button.boundingBox();
        if (!box || box.y < 0 || box.y + box.height > 852) throw Error(`Choice is off-screen: ${name}`);
      }
      await page.getByRole("button", { name: "Hello, Mochi!" }).click();
      await notice.waitFor({ state: "hidden" });
      console.log(`Decision guidance and selection passed (${reducedMotion})`);
      await page.close();
    }
  } finally { await browser.close(); }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
