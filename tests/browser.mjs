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
  const root = "http://localhost:4173/keyboardchords/";
  await page.goto(root);
  await page.waitForURL("**/da/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.equal(await page.locator(".logo").innerText(), "Alvin's App");
  assert.equal(await page.title(), "Akkorder på klaver | Alvin's App");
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
  assert.deepEqual(await page.locator("footer a").allTextContents(), [
    "mcronberg",
    "GitHub",
  ]);
  await page.locator("footer button").click();
  await page.getByText("Open source og licenser", { exact: true }).click();
  assert.equal(await page.locator(".credits li").count(), 13);
  await page.locator(".credits li").last().scrollIntoViewIfNeeded();
  await shot("credits");
  await page.keyboard.press("Escape");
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
  await page.goto(root + "da/");
  await page.locator(".openLoop").click();
  await page.locator(".startLoop").click();
  await page.waitForSelector(".strike");
  await page.locator(".jam select[aria-label=Tempo]").selectOption("60");
  assert.equal(
    await page.locator(".jam audio").evaluate((a) => a.playbackRate),
    0.75,
  );
  await page.locator(".barstrip button").nth(2).click();
  await page.getByText("F-dur", { exact: true }).waitFor();
  await page.locator(".startLoop").click();
  assert.equal(await page.locator(".jam .piano rect").count(), 25);
  await shot("jam");
  await page.locator(".barstrip button").last().click();
  await page.locator(".startLoop").click();
  await page.waitForFunction(
    () => document.querySelector(".jam audio").currentTime < 1,
  );
  await page.getByText("C-dur", { exact: true }).waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  const switchMode = async (i) => {
    await page.locator(".modes button").nth(i).click();
    await page.waitForFunction(
      () =>
        document.querySelector(".jam audio").readyState >= 3 &&
        !document.querySelector(".jam audio").paused,
    );
  };
  await switchMode(1);
  await page.waitForSelector(".strike");
  assert.equal(await page.locator(".jam .piano text").count(), 1);
  await page.locator(".exercise select").selectOption("1");
  await page.getByText("C-mol", { exact: true }).waitFor();
  await page.waitForFunction(
    () => document.querySelector(".jam audio").duration === 24,
  );
  assert.deepEqual(await page.locator(".barstrip button").allTextContents(), [
    "Cm",
    "Fm",
    "B♭",
    "E♭",
    "A♭",
    "Fm",
    "G",
    "Cm",
  ]);
  await page.locator(".barstrip button").nth(4).click();
  await page.getByText("A♭-dur", { exact: true }).waitFor();
  await shot("oneNote");
  await switchMode(0);
  await page.waitForSelector(".strike");
  assert.deepEqual(
    await page
      .locator(".jam .piano text")
      .allTextContents()
      .then((x) => x.sort()),
    ["A♭", "C", "E♭"],
  );
  assert.equal(
    await page.locator(".jam audio").evaluate((a) => a.playbackRate),
    0.75,
  );
  await shot("fullChord");
  await switchMode(1);
  await page.locator(".barstrip button").first().click();
  await page.waitForFunction(
    () => document.querySelector(".jam .piano text")?.textContent === "E♭",
  );
  await page.waitForFunction(
    () => document.querySelector(".jam .piano text")?.textContent === "G",
  );
  const tempo = page.locator(".jam select[aria-label=Tempo]");
  for (const [id, bars, size] of [
    ["2", ["C", "G", "Am", "F"], 3],
    ["3", ["Dm7", "G7", "Cmaj7", "Cmaj7"], 4],
    [
      "4",
      ["C7", "C7", "C7", "C7", "F7", "F7", "C7", "C7", "G7", "F7", "C7", "G7"],
      4,
    ],
  ]) {
    await page.locator(".exercise select").selectOption(id);
    await page.waitForSelector(".strike");
    assert.deepEqual(
      await page.locator(".barstrip button").allTextContents(),
      bars,
    );
    await tempo.selectOption("100");
    assert.equal(
      await page.locator(".jam audio").evaluate((a) => a.playbackRate),
      1.25,
    );
    assert.equal(await page.locator(".jam .piano text").count(), 1);
    await switchMode(0);
    await tempo.selectOption("120");
    assert.equal(
      await page.locator(".jam audio").evaluate((a) => a.playbackRate),
      1.5,
    );
    assert.equal(await page.locator(".jam .piano text").count(), size);
    await page.locator(".barstrip button").last().click();
    await shot("exercise" + id);
    await page.waitForFunction(
      () => document.querySelector(".jam audio").currentTime < 1,
    );
    await switchMode(1);
  }
  await page.goto(root + "en/chords/f-sharp/m7/");
  await page.waitForSelector(".staff svg");
  assert.equal(await page.locator("h1").innerText(), "F♯m7");
  await page.locator('input[aria-label="Search"]').fill("Db13");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/c-sharp/13/");
  await page.waitForSelector(".staff svg");
  assert.equal(await page.locator("article").count(), 7);
  await shot("extended");
  await page.setViewportSize({ width: 360, height: 800 });
  await page.locator(".addline button").nth(1).click();
  await page.locator(".addline a").click();
  await page.locator(".editor input").fill("Test");
  await page.locator("textarea").fill("F C/e\nF F/eb");
  await page.locator("form button").click();
  const titles = page.locator(".lists article h2");
  assert.deepEqual(await titles.allTextContents(), [
    "D♭13/E♭",
    "F",
    "C/E",
    "F",
    "F/E♭",
  ]);
  await page.locator('button[aria-label="Move up"]').nth(2).click();
  await page.reload();
  await page.waitForSelector(".lists article");
  assert.deepEqual(await titles.allTextContents(), [
    "D♭13/E♭",
    "C/E",
    "F",
    "F",
    "F/E♭",
  ]);
  await shot("lists");
  // Keep the system clipboard untouched during the browser test.
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copied = text;
        },
      },
    }),
  );
  await page.locator(".share button").click();
  const copied = await page.evaluate(() => window.copied);
  assert.equal(copied, "Alvin's App | Test\nD♭13/E♭ C/E F F F/E♭");
  await page.locator("textarea").fill(copied);
  await page.getByText("Import", { exact: true }).click();
  assert.equal(await page.locator(".editor select option").count(), 2);
  assert.equal(await titles.count(), 5);
  await page.getByText("Practice", { exact: true }).click();
  await page.getByText("Next", { exact: true }).click();
  const sample = page.waitForResponse(
    (r) => r.url().endsWith(".mp3") && r.fromServiceWorker() && r.ok(),
  );
  await page.locator(".chosen .listen").click();
  await sample;
  await shot("practice");
  await page.goto(root + "da/#notes");
  await page.waitForSelector(".treble");
  await page.locator(".treble").focus();
  await page.keyboard.press("ArrowUp");
  await page.getByRole("button", { name: "Kryds" }).click();
  await page.getByText("Tilføj D♯4", { exact: true }).click();
  await page.reload();
  await page.locator(".history button").click();
  await page.evaluate(() => document.fonts.ready);
  await shot("guide");
  await page.getByLabel("Navn på nodeliste").fill("Test");
  await page.locator(".treble").focus();
  await page.keyboard.press("ArrowUp");
  await page.getByText("Tilføj E4", { exact: true }).click();
  await page.getByText("Tilføj E4", { exact: true }).click();
  await page.getByLabel("Flyt til venstre").click();
  await page.getByLabel("Flyt til venstre").click();
  assert.deepEqual(await page.locator(".history button").allTextContents(), [
    "E4",
    "D♯4",
    "E4",
  ]);
  await page.getByText("Ny", { exact: true }).click();
  assert.equal(await page.locator(".history button").count(), 0);
  await page.locator(".noteLists select").selectOption("0");
  await page.reload();
  await page.getByText("Øv (3)", { exact: true }).click();
  await page.getByText("Skjul hjælp", { exact: true }).click();
  await page
    .locator(".guide .piano g")
    .first()
    .click({ position: { x: 4, y: 50 } });
  await page.getByText("Prøv igen", { exact: true }).waitFor();
  await page
    .locator(".guide .piano g")
    .nth(2)
    .click({ position: { x: 7, y: 50 } });
  await page.getByText("Rigtigt!", { exact: true }).waitFor();
  await page.getByText("Næste", { exact: true }).click();
  await page.getByText("Vis hjælp", { exact: true }).click();
  assert.equal(await page.locator(".guide .listen strong").innerText(), "D♯4");
  await shot("notePractice");
  await page.evaluate(() => {
    localStorage.removeItem("kc-note-lists");
    localStorage.setItem(
      "kc-noteguide",
      JSON.stringify([{ step: 0, sign: 0 }]),
    );
  });
  await page.reload();
  await page.locator(".history button").waitFor();
  assert.equal(await page.locator(".history button").innerText(), "C4");
  await page.goto(root + "en/#notes");
  await page.waitForSelector(".treble");
  await page.locator("footer button").click();
  await page.locator(".appQR img").scrollIntoViewIfNeeded();
  assert.equal(
    await page.locator(".appQR img").evaluate((img) => img.naturalWidth > 0),
    true,
  );
  await shot("shareQR");
  await page.getByText("Open source and licenses", { exact: true }).click();
  const license = await page.goto(root + "licenses.txt");
  assert.ok(license.fromServiceWorker());
  assert.match(await page.locator("body").innerText(), /Steinberg Media/);
  await page.waitForTimeout(500);
  assert.deepEqual(errors, []);
  console.log("Responsive layout, offline routing and chord controls OK");
} finally {
  await browser.close();
  await server.close();
}
