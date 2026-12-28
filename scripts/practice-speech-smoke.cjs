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
        await page.getByRole("button", { name: "Continue", exact: true }).click();
      } else {
        await page.evaluate(() => { window.__practiceWords = "違います"; });
        await page.getByRole("button", { name: "Finish speaking" }).click();
        await page.getByText("I couldn’t catch that. Try listening at 0.75×.").waitFor();
        await page.evaluate(() => { window.__practiceWords = "こんにちは"; });
        await page.getByRole("button", { name: "Start speaking" }).click();
        await page.getByRole("button", { name: "Finish speaking" }).click();
        await page.getByLabel("Speech recognized. Continuing.").waitFor();
      }
      await page.getByText("YOUR TURN", { exact: true }).waitFor({ state: "hidden", timeout: 10000 });
      const position = await page.locator("video").evaluate(v => v.currentTime);
      if (position < 2) throw Error("Played the learner’s line instead of jumping to the response");
      if (denial) {
        await page.getByText("3 of 8", { exact: true }).waitFor();
        await page.getByRole("button", { name: "Skip", exact: true }).click();
        await page.getByText("4 of 8", { exact: true }).waitFor({ timeout: 1200 });
        await page.getByText("YOUR TURN", { exact: true }).waitFor();
        if (!await page.locator("video").evaluate(v => v.paused)) throw Error("Consecutive role turn played automatically");
      }
      await page.getByRole("button", { name: "Watch", exact: true }).click();
      await page.waitForFunction((expected) =>
        JSON.stringify(JSON.parse(localStorage.getItem("scenavio-player")).state.runs["hello-little-host"]) === expected,
      prior);
      console.log(denial ? "Permission denial, continue and consecutive turns passed" : "Retry and automatic continuation passed");
      await page.close();
    }
    const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
    const audio = [];
    page.on("request", req => {
      if (/\.(wav|m4a|mp3)(?:\?|$)/i.test(req.url())) audio.push(req.url());
    });
    await page.addInitScript(() => {
      class FakeRecognition extends EventTarget {
        start() {
          if (this.lang !== "ja-JP" || !this.interimResults) throw Error("Missing Japanese interim recognition");
          this.send(["くつを"], false);
        }
        stop() {
          this.send(window.__practiceWords || ["違います"], true);
        }
        send(words, final) {
          const event = new Event("result");
          const result = words.map(transcript => ({ transcript, confidence: 1 }));
          result.isFinal = final;
          event.results = [result];
          event.resultIndex = 0;
          this.dispatchEvent(event);
        }
        abort() {}
      }
      window.webkitSpeechRecognition = FakeRecognition;
      window.SpeechRecognition = FakeRecognition;
    });
    await page.goto("http://localhost:8081/play?id=shoes-off", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Practice", exact: true }).click();
    await page.getByRole("button", { name: "Practice as Yuki" }).click();
    await page.getByText("YOUR TURN", { exact: true }).waitFor({ timeout: 30000 });
    const button = name => page.getByRole("button", { name, exact: true });
    await button("Skip").click();
    await page.getByText("3 of 7", { exact: true }).waitFor();
    for (const rate of [1, 0.75]) {
      await button(rate === 1 ? "Listen" : "Slow · 0.75×").click();
      await page.waitForFunction(speed => {
        const v = document.querySelector("video");
        return !v.paused && !v.muted && v.playbackRate === speed && v.currentTime > 4.8 && v.currentTime < 7.16;
      }, rate);
      await button("Stop").waitFor({ state: "hidden" });
      await page.waitForFunction(() => {
        const v = document.querySelector("video");
        return v.paused && Math.abs(v.currentTime - 4.76) < 0.1 && v.playbackRate === 1;
      });
    }
    if (audio.length) throw Error("Practice fetched separate audio while the reel was available");
    const say = async (...words) => {
      await page.evaluate(value => { window.__practiceWords = value; }, words);
      await button("Start speaking").click();
      await button("Finish speaking").click();
    };
    await say("くつをたべてね");
    await say("ばなな");
    await page.getByText("PART 3 OF 4").waitFor();
    await page.getByText("nu · i · de", { exact: true }).waitFor();
    if (audio.length) throw Error("Coaching fetched audio before the learner requested it");
    await button("Hear part slowly").click();
    await page.getByText("Playing audio…").waitFor({ timeout: 8000 });
    if (!audio.some(url => url.includes("word-take-off"))) throw Error("Wrong word audio");
    await say("ばなな");
    await page.getByText("PART 3 OF 4").waitFor();
    await button("Skip").waitFor();
    if ((await page.locator("body").innerText()).includes("Heard:")) throw Error("Retry should not display a guessed transcript");
    await say("違います", "靴を脱いでね");
    await page.getByLabel("Speech recognized. Continuing.").waitFor();
    await page.getByText("4 of 7", { exact: true }).waitFor({ timeout: 2200 });
    await page.getByText("6 of 7", { exact: true }).waitFor();
    await button("Skip").click();
    await page.getByText("YOUR TURN", { exact: true }).waitFor({ state: "hidden" });
    await button("Replay question").waitFor();
    await page.getByText("Video paused · Tap an answer to continue").locator("..").getByRole("button").first().click();
    await page.getByText("7 of 7", { exact: true }).waitFor();
    await button("Skip").click();
    await button("Back to lesson").waitFor({ timeout: 1200 });
    console.log("Reel audio, coaching, alternative readings, decision gate and final line passed");
    await page.goto("http://localhost:8081/play?id=welcome-to-our-home", { waitUntil: "domcontentloaded" });
    await button("Practice").click();
    await button("Practice as Emi").click();
    await button("Skip").click();
    await page.getByText("はじめまして。よろしくお願いします。", { exact: true }).first().waitFor();
    for (const phrase of ["初めまして", "よろしくお願いします"]) {
      await page.evaluate(value => { window.__practiceWords = [value]; }, phrase);
      await button("Start speaking").click();
      await button("Finish speaking").click();
      if (phrase === "初めまして") await page.getByText("Next: Yoroshiku onegaishimasu.").waitFor();
    }
    await page.getByText("Perfect!", { exact: true }).waitFor();
    await button("Replay question").waitFor();
    console.log("Japanese greeting completed across a speech-service pause");
    await page.reload({ waitUntil: "domcontentloaded" });
    await button("Practice").click();
    await button("Practice as Emi").click();
    await button("Skip").click();
    await page.getByText("はじめまして。よろしくお願いします。", { exact: true }).first().waitFor();
    await say("ばなな");
    await say("はじまして");
    await page.getByText("Listen for “me”, then repeat.").waitFor();
    await page.getByText("ha · ji · me · ma · shi · te", { exact: true }).waitFor();
    await say("初めまして");
    await page.getByText("PART 2 OF 3").waitFor();
    await say("ばなな");
    await page.getByText("Say just this part.").waitFor();
    await page.getByText("yo · ro · shi · ku", { exact: true }).waitFor();
    await say("よろしく");
    await page.getByText("PART 3 OF 3").waitFor();
    await say("お願いします");
    await page.getByLabel("Speech recognized. Continuing.").waitFor();
    await button("Replay question").waitFor();
    console.log("Guided pronunciation, random speech rejection and individual part retries passed");
    await page.close();
  } finally {
    await browser.close();
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
