import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
await mkdir("assets", { recursive: true });
const mark = `<rect x="224" y="224" width="576" height="576" rx="160" fill="#251F1A"/><g fill="none" stroke="#F4F1EA" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"><rect x="370" y="468" width="284" height="210" rx="32"/><path d="M421 468v-70a91 91 0 0 1 182 0v70"/><path d="M512 554v39"/></g><circle cx="683" cy="683" r="35" fill="#6CF8BB"/>`;
const svg = (background = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${background ? '<rect width="1024" height="1024" fill="#F4F1EA"/>' : ""}${mark}</svg>`;
await writeFile("assets/mark.svg", svg());
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 1024 },
    deviceScaleFactor: 1,
  });
  for (const [name, background] of [
    ["splash", false],
    ["icon", true],
  ]) {
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}</style>${svg(background)}`,
    );
    await page.screenshot({ path: `assets/${name}.png`, omitBackground: true });
  }
} finally {
  await browser.close();
}
