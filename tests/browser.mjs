import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".test", { recursive: true });
const server = await preview({ preview: { port: 4173, strictPort: true } });
const browser = await chromium.launch({ channel: "msedge" });
try {
  const context = await browser.newContext({
    locale: "da-DK",
    viewport: { width: 1280, height: 940 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const root = "http://localhost:4173/KeyboardChords/";
  await page.goto(root);
  await page.waitForURL("**/da/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  async function shot(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: ".test/" + name + ".png" });
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll("body *")]
        .filter(
          (e) =>
            e.getBoundingClientRect().right > innerWidth && !e.closest(".art"),
        )
        .slice(0, 4)
        .map((e) => e.outerHTML.slice(0, 110)),
    );
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw Error(JSON.stringify(overflow));
  }
  await shot("desktop");
  await page.setViewportSize({ width: 375, height: 812 });
  await shot("phone");
  await page.locator(".card").first().click();
  await page.locator('a[href$="/maj7/"]').first().click();
  await page.waitForSelector(".staff svg");
  await page.locator(".listen").first().click();
  await page.locator(".title button").click();
  await shot("chord");
  await page.setViewportSize({ width: 820, height: 1024 });
  await shot("tablet");
  await page.locator("nav button").last().click();
  await page.locator("select").first().selectOption("en");
  await page.waitForURL("**/en/chords/c/maj7/");
  await context.setOffline(true);
  await page.goto(root + "en/chords/f-sharp/m7/");
  await page.waitForSelector(".staff svg");
  assert.equal(await page.locator("h1").innerText(), "F♯m7");
  await page.locator('input[aria-label="Search"]').fill("Db13");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/c-sharp/13/");
  await page.waitForSelector(".staff svg");
  assert.equal(await page.locator("article").count(), 7);
  await shot("extended");
  assert.deepEqual(errors, []);
  console.log("Responsive layout, offline routing and chord controls OK");
} finally {
  await browser.close();
  await server.close();
}
