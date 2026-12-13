import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";

const directory = new URL("../", import.meta.url);

test("Chromium checks the 360 px viewport, keyboard reader and offline subfolder", async (t) => {
  const module = process.env.PANEL_PASSAGE_PLAYWRIGHT;
  let playwright;
  try {
    playwright = await import(module || "playwright");
  } catch (error) {
    if (!module && error.code === "ERR_MODULE_NOT_FOUND") {
      return t.skip("Playwright is not on Node's module path. Set PANEL_PASSAGE_PLAYWRIGHT to a local module.");
    }
    throw error;
  }

  let browser;
  try {
    browser = await playwright.chromium.launch({
      executablePath: process.env.PANEL_PASSAGE_CHROMIUM,
      args: ["--disable-background-networking", "--no-proxy-server"],
    });
  } catch (error) {
    if (/Operation not permitted|spawn .*EPERM|spawn EPERM/.test(error.message)) {
      return t.skip("Chromium could not start in this sandbox (Operation not permitted).");
    }
    if (/Executable doesn't exist/.test(error.message) && !process.env.PANEL_PASSAGE_CHROMIUM) {
      return t.skip("Chromium is not installed where Playwright expects it.");
    }
    throw error;
  }
  t.after(() => browser.close());

  const page = await browser.newPage({ viewport: { width: 360, height: 540 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  await page.goto(new URL("index.html", directory).href);
  const status = page.locator("#outcome");
  const summary = page.locator("#sequence-summary");
  const repair = page.getByRole("button", { name: "Fix sample order" });
  const opener = page.getByRole("button", { name: "Open reader" });
  await repair.waitFor();

  async function assertFirstScreen() {
    const [comparison, comic, button] = await Promise.all([
      summary.boundingBox(), page.locator("#whole-page").boundingBox(), opener.boundingBox(),
    ]);
    assert.equal(await page.evaluate(() => window.scrollY), 0);
    assert.ok(comparison && comparison.y + comparison.height < Math.min(comic.y, 540));
    assert.ok(button && button.y + button.height < 540);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
  }

  assert.match(await status.innerText(), /Thank you.*You're welcome/);
  assert.deepEqual(await page.locator("#summary-reader li").allTextContents(), ["3. You're welcome", "4. Thank you"]);
  assert.equal(await page.locator("#whole-page .mismatch:visible").count(), 2);
  assert.equal(await page.locator("#preview-strip .mismatch:visible").count(), 2);
  await assertFirstScreen();
  await page.keyboard.press("Tab");
  assert.equal(await repair.evaluate((element) => document.activeElement === element), true);
  await page.keyboard.press("Enter");
  assert.equal(await status.innerText(), "Both reading orders match");
  assert.deepEqual(await page.locator("#summary-reader li").allTextContents(), ["3. Thank you", "4. You're welcome"]);
  assert.equal(await page.locator(".mismatch").count(), 0);
  await assertFirstScreen();
  assert.equal(await opener.evaluate((element) => getComputedStyle(element).backgroundColor), "rgb(70, 53, 173)");
  assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches && getComputedStyle(document.body).scrollBehavior === "auto"), true);
  await page.keyboard.press("Tab");
  assert.equal(await opener.evaluate((element) => document.activeElement === element), true);
  await page.keyboard.press("Enter");
  await page.getByRole("dialog", { name: "One-panel reader" }).waitFor();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  assert.match(await page.locator("#reader-caption").innerText(), /Panel 3 of 4.*Thank you/);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(await opener.evaluate((element) => document.activeElement === element), true);
  await page.getByRole("button", { name: "Reset sample" }).press("Enter");
  const move = page.getByRole("button", { name: "Move “Thank you” up" });
  await move.press("Space");
  assert.equal(await status.innerText(), "Both reading orders match");
  assert.equal(await move.evaluate((element) => document.activeElement === element), true);

  // Intercept every request. Fulfil the subfolder from local files only.
  const subfolder = "http://panel-passage.test/project/";
  const requests = [];
  await page.route("**/*", (route) => {
    const url = route.request().url();
    requests.push(url);
    if (url === subfolder || url === `${subfolder}styles.css`) {
      const file = url === subfolder ? "index.html" : "styles.css";
      return route.fulfill({ path: fileURLToPath(new URL(file, directory)) });
    }
    return route.abort();
  });
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto(subfolder);
  await repair.waitFor();
  assert.equal(await summary.isVisible(), false);
  assert.equal(await page.locator('link[rel="icon"]').getAttribute("href"), "data:,");
  assert.deepEqual([...new Set(requests)].sort(), [subfolder, `${subfolder}styles.css`]);
});
