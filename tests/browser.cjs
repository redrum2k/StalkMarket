const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require("playwright");
const { default: AxeBuilder } = require("@axe-core/playwright");
const base = process.env.BASE_URL || "http://127.0.0.1:8000";
const output =
  process.env.TEST_OUTPUT || path.join(__dirname, "../test-results");
fs.mkdirSync(output, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const checkWidth = async (label) => {
    const metrics = await page.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    assert(
      metrics.scroll <= metrics.width,
      `${label}: ${JSON.stringify(metrics)}`,
    );
  };
  const audit = async (label) => {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    fs.writeFileSync(
      path.join(output, `${label}-accessibility.json`),
      JSON.stringify(results.violations, null, 2),
    );
    assert.deepEqual(
      results.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
      [],
      label,
    );
  };
  await page.goto(base);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await checkWidth(`intro ${width}`);
    const panel = page.locator(".welcome-panel");
    assert(
      await panel.evaluate((el) => el.scrollWidth <= el.clientWidth),
      `intro content ${width}`,
    );
  }
  await audit("intro");
  await page.screenshot({ path: path.join(output, "welcome.png") });
  await page.click("#edu-mode-button");
  assert.equal(
    await page.getAttribute("#edu-mode-button", "aria-pressed"),
    "true",
  );
  await page.click("#start-button");
  await page.waitForFunction(() =>
    document.getElementById("intro-overlay").classList.contains("hidden"),
  );
  assert.equal(await page.locator(".plant-card").count(), 4);
  assert.equal(await page.textContent("#stat-current-step"), "Day 1");
  await audit("market");
  const snapshot = () =>
    page.evaluate(() => ({
      cash: state.cash,
      holdings: { ...state.holdings },
      shorts: { ...state.shorts },
      txns: state.txns.length,
      value: portfolioValue(),
    }));
  const money = (value) =>
    "$" +
    value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  await page.locator('[data-crop="wheat"]').click();
  await page.waitForFunction(() => modalChart !== null);
  await page.fill("#trade-quantity", "5");
  const before = await snapshot();
  await page.getByRole("button", { name: "Buy Plants", exact: true }).click();
  const bought = await snapshot();
  assert.equal(bought.holdings.wheat, 5);
  assert.equal(bought.txns, 1);
  assert.equal(await page.textContent("#stat-today-growth"), "+$0.00");
  assert(Math.abs(bought.value - before.value) < 0.001);
  assert.equal(
    await page.textContent("#modal-available-cash"),
    money(bought.cash),
  );
  assert.equal(await page.textContent("#modal-holdings"), "5 plants");
  for (const invalid of ["1.5", "-1", "0", "1000001"]) {
    await page.fill("#trade-quantity", invalid);
    await page.getByRole("button", { name: "Buy Plants", exact: true }).click();
    assert.equal((await snapshot()).txns, 1);
  }
  await page.fill("#trade-quantity", "1000000");
  await page.getByRole("button", { name: "Buy Plants", exact: true }).click();
  assert.equal((await snapshot()).txns, 1);
  await page.fill("#trade-quantity", "2");
  await page.getByRole("button", { name: "Sell Plants", exact: true }).click();
  assert.equal((await snapshot()).holdings.wheat, 3);
  await page.fill("#trade-quantity", "2");
  await page
    .getByRole("button", { name: "Borrow & Short", exact: true })
    .click();
  assert.equal((await snapshot()).shorts.wheat, 2);
  assert.equal(await page.textContent("#stat-plants-owned"), "3");
  await page.fill("#trade-quantity", "1");
  await page.getByRole("button", { name: "Cover Short", exact: true }).click();
  assert.equal((await snapshot()).shorts.wheat, 1);
  await audit("trade");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForFunction(() => {
      const el = document.querySelector(".trade-modal-panel");
      return el.scrollWidth <= el.clientWidth;
    });
    await checkWidth(`trade ${width}`);
    assert(
      await page
        .locator(".trade-modal-panel")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
      `trade content ${width}`,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(output, "trade-mobile.png") });
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#trade-modal").isVisible(), false);
  assert.equal(
    await page.evaluate(() => document.activeElement.dataset.crop),
    "wheat",
  );
  await page.click("#btn-step");
  await page.waitForFunction(
    () => document.getElementById("stat-current-step").textContent === "Day 2",
  );
  await page.click("#btn-mc");
  await page.waitForSelector("#insight-content .insight-grid", {
    timeout: 30000,
  });
  assert(!(await page.textContent("#insight-content")).includes("NaN"));
  await audit("risk");
  await page.screenshot({ path: path.join(output, "risk-mobile.png") });
  await page.keyboard.press("Escape");
  await page.click("#btn-report");
  await page.waitForSelector("#benchmark-report .insight-grid", {
    timeout: 30000,
  });
  assert((await page.textContent("#insight-content")).includes("4 trades"));
  await page.keyboard.press("Escape");
  // Verify live clock pauses during trading and resumes on close.
  await page.evaluate(() => (state.tickIntervalMs = 500));
  await page.click("#btn-toggle-clock");
  await page.waitForFunction(() => state.currentStep >= 53);
  await page.locator('[data-crop="corn"]').click();
  const frozen = await page.evaluate(() => state.currentStep);
  await page.waitForTimeout(1100);
  assert.equal(await page.evaluate(() => state.currentStep), frozen);
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => state.timerRunning), true);
  await page.click("#btn-toggle-clock");
  // Modal focus remains inside the dialog, even when tabbing backwards.
  await page.click("#btn-new-season");
  await page.keyboard.press("Shift+Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "confirm-season",
  );
  await page.keyboard.press("Escape");
  assert.equal((await snapshot()).txns, 4);
  await page.click("#btn-new-season");
  await page.click("#confirm-season");
  await page.waitForFunction(() =>
    document.getElementById("insight-modal").classList.contains("hidden"),
  );
  assert.equal((await snapshot()).cash, 10000);
  assert.equal((await snapshot()).txns, 0);
  // Populate the demo garden for final visual review.
  for (const crop of ["wheat", "corn", "berries"]) {
    await page.locator(`[data-crop="${crop}"]`).click();
    await page.fill("#trade-quantity", "10");
    await page.getByRole("button", { name: "Buy Plants", exact: true }).click();
    await page.keyboard.press("Escape");
  }
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => scrollTo(0, 0));
    await checkWidth(`market ${width}`);
    const overflowing = await page.evaluate(() =>
      [...document.querySelectorAll("#app-shell *")]
        .filter((el) => {
          if (!el.getClientRects().length) return false;
          const r = el.getBoundingClientRect();
          return r.right > innerWidth + 1 || r.left < -1;
        })
        .map((el) => ({ tag: el.tagName, cls: el.className })),
    );
    assert.deepEqual(overflowing, [], `elements ${width}`);
  }
  await page.waitForTimeout(4600);
  await page.screenshot({
    path: path.join(output, "desktop.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: path.join(output, "mobile.png"),
    fullPage: true,
  });
  const broken = await page.evaluate(() =>
    [...document.images]
      .filter((i) => !i.complete || !i.naturalWidth)
      .map((i) => i.src),
  );
  assert.deepEqual(broken, []);
  assert.deepEqual(errors, []);
  // Launch failure keeps the welcome screen usable, and retry succeeds.
  const failure = await browser.newPage();
  await failure.route("**/demo_seed?*", (r) =>
    r.fulfill({ status: 503, body: "Unavailable" }),
  );
  await failure.goto(base);
  await failure.click("#start-button");
  await failure.waitForFunction(
    () => !document.getElementById("start-button").disabled,
  );
  assert(await failure.locator("#intro-overlay").isVisible());
  await failure.unroute("**/demo_seed?*");
  await failure.click("#start-button");
  await failure.waitForFunction(() =>
    document.getElementById("intro-overlay").classList.contains("hidden"),
  );
  await browser.close();
  console.log(
    "PASS: trading, invalid orders, cash/holdings, signed positions, reports, risk, clock, modal focus, season reset, failed-start retry, five viewport widths, four accessibility audits, no browser errors or broken images.",
  );
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
