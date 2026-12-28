// Run with the web server already listening on localhost:8081.
// A mock recognizer tests UI behavior without accessing a microphone.
const { chromium } = require("playwright-core");

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    args: ["--no-sandbox"],
  });
  try {
    for (const denial of [false, true]) {
      const page = await browser.newPage({ viewport: { width: 393, height: 852 } });
      await page.addInitScript((deny) => {
        class FakeRecognition extends EventTarget {
          start() {
            if (deny) {
              const event = new Event("error");
              event.error = "not-allowed";
              event.message = "denied";
              this.dispatchEvent(event);
            }
          }
          stop() {
            const event = new Event("result");
            const result = [{ transcript: window.__practiceWords, confidence: 1 }];
            result.isFinal = true;
            event.results = [result];
            event.resultIndex = 0;
            this.dispatchEvent(event);
            this.dispatchEvent(new Event("end"));
          }
          abort() { this.dispatchEvent(new Event("end")); }
        }
        window.webkitSpeechRecognition = FakeRecognition;
        window.SpeechRecognition = FakeRecognition;
      }, denial);
      await page.goto("http://localhost:8081/play?id=hello-little-host", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "Next dialogue" }).click();
      await page.waitForFunction(() => {
        const value = JSON.parse(localStorage.getItem("scenavio-player") || "{}");
        return value.state?.runs?.["hello-little-host"]?.scene !== "hello" &&
          !!value.state?.runs?.["hello-little-host"]?.scene;
      });
      await page.getByRole("button", { name: "Practice", exact: true }).click();
      await page.getByText("Choose your role", { exact: true }).waitFor();
      if (await page.getByRole("button", { name: "Toggle playback" }).isVisible()) {
        throw new Error("The video must stay hidden until a role is selected");
      }
      const prior = await page.evaluate(() =>
        JSON.stringify(JSON.parse(localStorage.getItem("scenavio-player")).state.runs["hello-little-host"]));
      await page.getByRole("button", { name: "Practice as Yuki" }).click();
      await page.getByText("YOUR TURN", { exact: true }).waitFor({ timeout: 30000 });
      await page.getByText("こんにちは！", { exact: true }).first().waitFor();
      await page.getByRole("button", { name: "Start speaking" }).click();
      if (denial) {
        await page.getByText("Microphone or speech access is off. Check your device settings.").waitFor();
        await page.getByRole("button", { name: "Skip", exact: true }).click();
      } else {
        await page.evaluate(() => { window.__practiceWords = "違います"; });
        await page.getByRole("button", { name: "Finish speaking" }).click();
        await page.getByText("We didn’t catch that. Try again.").waitFor();
        await page.evaluate(() => { window.__practiceWords = "こんにちは"; });
        await page.getByRole("button", { name: "Start speaking" }).click();
        await page.getByRole("button", { name: "Finish speaking" }).click();
        await page.getByLabel("Speech recognized. Continuing.").waitFor();
      }
      await page.getByText("YOUR TURN", { exact: true }).waitFor({ state: "hidden", timeout: 10000 });
      await page.getByRole("button", { name: "Watch", exact: true }).click();
      await page.waitForFunction((expected) =>
        JSON.stringify(JSON.parse(localStorage.getItem("scenavio-player")).state.runs["hello-little-host"]) === expected,
      prior);
      console.log(denial ? "Permission denial and skip passed" : "Retry and automatic continuation passed");
      await page.close();
    }
    const page = await browser.newPage({ viewport: { width: 393, height: 852 } });
    await page.addInitScript(() => {
      class FakeRecognition extends EventTarget {
        start() {}
        stop() {
          const event = new Event("result");
          const result = [{ transcript: window.__practiceWords || "じゃあ あれを買います", confidence: 1 }];
          result.isFinal = true;
          event.results = [result];
          event.resultIndex = 0;
          this.dispatchEvent(event);
        }
        abort() {}
      }
      window.webkitSpeechRecognition = FakeRecognition;
      window.SpeechRecognition = FakeRecognition;
    });
    await page.goto("http://localhost:8081/play?id=small-shopping-list", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Practice", exact: true }).click();
    await page.getByRole("button", { name: "Practice as Emi" }).click();
    await page.getByText("YOUR TURN", { exact: true }).waitFor({ timeout: 30000 });
    await page.getByRole("button", { name: "Start speaking" }).click();
    await page.getByRole("button", { name: "Finish speaking" }).click();
    await page.getByText("Heard: Jā are o kaimasu").waitFor();
    if ((await page.locator("body").innerText()).includes("Japanese: じゃあ あれを買います")) {
      throw Error("Retry feedback should not repeat recognized Japanese");
    }
    await page.evaluate(() => { window.__practiceWords = "何が ヒット しょうでしょうか"; });
    await page.getByRole("button", { name: "Start speaking" }).click();
    await page.getByRole("button", { name: "Finish speaking" }).click();
    await page.getByText("Heard: Nani ga hitto shou de shou ka").waitFor();
    if ((await page.locator("body").innerText()).includes("Reading unavailable for some words.")) {
      throw Error("Retry feedback should not show the unavailable-reading message");
    }
    console.log("Recognized Japanese reading displayed");
    await page.close();
  } finally {
    await browser.close();
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
