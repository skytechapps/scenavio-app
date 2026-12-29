// Run `node scripts/render-vio.cjs` after editing the Vio vector artwork.
require("tsx/cjs");
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");
const { vioArt, vioSVG, monochrome, wordmark } = require("../src/brand/vio");

async function render() {
  const root = path.join(__dirname, "..");
  const res = path.join(root, "android/app/src/main/res");
  const browser = await chromium.launch(process.env.CHROME_PATH ?
    { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage();
    const { base } = vioArt("icon");
    const mark = vioArt("mark");
    const lockup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1342 376">
  <g transform="translate(-68 -39)">${mark.detail}${mark.base}</g>
  ${wordmark.replace("<svg ", '<svg x="477" y="110" width="852" height="156" ')}
</svg>\n`;
    fs.writeFileSync(path.join(root, "docs/scenavio.svg"), lockup);
    const sources = [base, monochrome].map(content =>
      vioSVG(content).replace("<svg ", '<svg width="2160" height="1824" '));
    const canvas = await page.evaluateHandle(async sources => {
      const images = await Promise.all(sources.map(async svg => {
        const image = new Image();
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        await image.decode();
        return image;
      }));
      return ({ size, width, style, webp }) => {
        const target = document.createElement("canvas");
        target.width = target.height = size;
        const ctx = target.getContext("2d", { alpha: style !== "square" });
        ctx.imageSmoothingQuality = "high";
        if (style === "round") {
          ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
          ctx.clip();
        }
        if (style === "round" || style === "square") {
          ctx.fillStyle = "#252939";
          ctx.fillRect(0, 0, size, size);
        }
        const mono = style === "mono";
        const scale = width / 340;
        ctx.drawImage(images[mono ? 1 : 0], size / 2 - 268 * scale, size / 2 - 228 * scale,
          540 * scale, 456 * scale);
        if (mono) {
          const bitmap = ctx.getImageData(0, 0, size, size);
          const pixels = bitmap.data;
          for (let i = 0; i < pixels.length; i += 4) {
            pixels[i + 3] *= pixels[i] / 255;
            pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
          }
          ctx.putImageData(bitmap, 0, 0);
        }
        return target.toDataURL(webp ? "image/webp" : "image/png", 1);
      };
    }, sources);
    async function save(file, size, width, style) {
      const data = await canvas.evaluate((draw, spec) => draw(spec), { size, width, style, webp: file.endsWith(".webp") });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      if (style === "square" && file.endsWith(".png")) {
        // Chrome's PNG canvas encoder adds an alpha channel even to opaque
        // surfaces. Capture the composited RGB result for the iOS App Store.
        await page.setViewportSize({ width: size, height: size });
        await page.setContent(`<body style="margin:0"><img src="${data}"></body>`);
        await page.screenshot({ path: file });
      } else fs.writeFileSync(file, Buffer.from(data.split(",")[1], "base64"));
    }
    // The launcher adds its own mask. Keep the entire character inside the
    // central 66 dp safe circle of Android's 108 dp adaptive foreground.
    await save(path.join(root, "brand/icon.png"), 1024, 730, "square");
    await save(path.join(root, "brand/foreground.png"), 1024, 448);
    await save(path.join(root, "brand/monochrome.png"), 1024, 448, "mono");
    await save(path.join(root, "brand/splash.png"), 672, 424);
    await save(path.join(root, "brand/favicon.png"), 96, 66, "round");
    fs.copyFileSync(path.join(root, "brand/favicon.png"), path.join(root, "docs/favicon.png"));
    if (fs.existsSync(res)) {
      for (const [dpi, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
        const mip = path.join(res, `mipmap-${dpi}`);
        await save(path.join(mip, "ic_launcher.webp"), 48 * scale, 34 * scale, "square");
        await save(path.join(mip, "ic_launcher_round.webp"), 48 * scale, 34 * scale, "round");
        await save(path.join(mip, "ic_launcher_foreground.webp"), 108 * scale, 47.25 * scale);
        await save(path.join(mip, "ic_launcher_monochrome.webp"), 108 * scale, 47.25 * scale, "mono");
        await save(path.join(res, `drawable-${dpi}/splashscreen_logo.png`), 288 * scale, 106 * scale);
      }
    }
  } finally {
    await browser.close();
  }
}
render().catch(error => { console.error(error); process.exitCode = 1; });
