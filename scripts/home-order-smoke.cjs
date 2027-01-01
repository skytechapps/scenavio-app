// Start the web server on localhost:8081 before running this smoke test.
const { chromium } = require("playwright-core");

async function assertNoVisibleContinue(page, name) {
  const labels = await page.getByText("Continue learning", { exact: true }).all();
  if ((await Promise.all(labels.map(label => label.isVisible()))).some(Boolean))
    throw Error(`${name} should not repeat Continue learning`);
}

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    args: ["--no-sandbox"],
  });
  try {
    for (const viewport of [{ width: 393, height: 852 }, { width: 1024, height: 768 }]) {
      const page = await browser.newPage({ viewport });
      await page.addInitScript(() => {
        localStorage.setItem("scenavio-player", JSON.stringify({
          state: {
            onboardingComplete: true, selectedWorld: "japan", selectedLanguage: "ja",
            active: "hello-little-host",
            runs: { "hello-little-host": { episode: "hello-little-host", scene: "hello", steps: [], flags: [], words: [], xp: 0 } },
          },
          version: 1,
        }));
      });
      await page.goto("http://localhost:8081/", { waitUntil: "domcontentloaded" });
      await page.getByText("Explore worlds", { exact: true }).waitFor();
      await page.getByText("Continue learning", { exact: true }).waitFor();
      const text = await page.locator("body").innerText();
       if (text.indexOf("Continue learning") > text.indexOf("Explore worlds")) throw Error("Continue learning must precede discovery");
      const japan = page.getByRole("button", { name: /Japan Adventure, .* episodes complete/ });
      await japan.waitFor();
      await page.getByRole("button", { name: /Seoul Stories, coming soon/ }).waitFor();
      const summary = page.getByText(/My First Days in Japan:/);
      if (await summary.innerText() !== "My First Days in Japan: meet the Tanaka family and ...") {
        throw Error("Home Japan summary is not the requested short text");
      }
      const clamp = await summary.evaluate((element) => getComputedStyle(element).webkitLineClamp);
      if (clamp !== "2") throw Error("Home world summary must be limited to two lines");
      const card = await japan.boundingBox();
      if (viewport.width < 640 && (!card || card.width < 250)) throw Error("Featured world artwork is too narrow");
      await japan.click();
      await page.waitForURL(url => url.pathname === "/world");
      await page.getByText("My First Days in Japan: meet the Tanaka family and find your place in a Tokyo household, from your first hello to a seat at the table.", { exact: true }).waitFor();
      await page.getByText("Learning series", { exact: true }).waitFor();
      await assertNoVisibleContinue(page, "World");
      await page.goto("http://localhost:8081/series?world=japan&id=tanaka-family", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: /^Chapter 1:/ }).waitFor();
      await assertNoVisibleContinue(page, "Series");
      await page.goto("http://localhost:8081/chapter?world=japan&series=tanaka-family&id=meet-the-family", { waitUntil: "domcontentloaded" });
      await page.getByText("Chapter episodes", { exact: true }).waitFor();
      await assertNoVisibleContinue(page, "Chapter");
      const lastEpisode = page.getByRole("button", { name: /^(Start|Resume|Replay) .+/ }).last();
      await lastEpisode.scrollIntoViewIfNeeded();
      if (!await lastEpisode.isVisible()) throw Error("Last chapter episode should be reachable by scrolling");
      await page.goto("http://localhost:8081/", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: /Seoul Stories, coming soon/ }).click();
      await page.getByText("Coming soon · Stories are in development.", { exact: true }).waitFor();
      await page.goto("http://localhost:8081/", { waitUntil: "domcontentloaded" });
      // Tap inside the artwork, away from the text and Continue control.
      const lesson = page.getByRole("button", { name: /^Continue lesson: Hello, Little Host!/ });
      await lesson.click({ position: { x: 64, y: 56 } });
      await page.waitForURL(url => url.pathname === "/play" && url.searchParams.get("id") === "hello-little-host");
      await page.getByRole("button", { name: "Leave episode" }).waitFor();
      console.log(`World order and resume from artwork passed (${viewport.width}x${viewport.height})`);
      await page.close();
    }
  } finally { await browser.close(); }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
