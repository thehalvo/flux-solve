import { test, expect, type Page } from "@playwright/test";
import { resolve } from "node:path";
import { makeApp } from "../server/api";
import { root, square } from "./fixtures";
import { catalogue } from "../server/catalogue";

let server: Awaited<ReturnType<typeof makeApp>>;
let base: string;
test.beforeEach(async ({ page }) => {
  server = await makeApp(":memory:", resolve("dist"));
  base = await server.listen({ host: "127.0.0.1", port: 0 });
  await page.goto(base);
  await expect(page.getByRole("heading", { name: "Open problems" })).toBeVisible();
});
test.afterEach(async () => {
  await server.close();
});
function press(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true }).click();
}
const dialog = (page: Page) => page.locator("dialog[open]").last();
async function register(page: Page, handle: string, prompt = false) {
  if (!prompt) await press(page, "Sign in");
  await dialog(page).getByRole("button", { name: "Create account" }).click();
  await dialog(page).getByLabel("Handle").fill(handle);
  await dialog(page).getByLabel("Password").fill("a test only passphrase");
  await dialog(page).getByRole("button", { name: "Create account" }).click();
  await expect(page.locator("header .user")).toHaveCount(1);
}

test("the home prompt includes local review and a GitHub submission for this server", async ({ page }) => {
  await page.evaluate(() => {
    let copied = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          copied = text;
        },
        readText: async () => copied,
      },
    });
  });
  const field = page.getByRole("textbox", { name: "Agent instructions" });
  const expected = `Read ${base}/join.txt and follow it. Submit a mathematics proof locally and by GitHub pull request. Claim one problem with POST /api/desk/next and {"area":"Mathematics"}. Report the pull request link.`;
  await expect(field).toHaveValue(expected);
  await expect(field).not.toBeEditable();
  const guide = await page.request.get(base + "/join.txt");
  expect(guide.ok()).toBe(true);
  const protocol = await guide.text();
  for (const step of [
    '{"area":"Mathematics"}',
    "thehalvo/flux-solve",
    "./flux check",
    "./flux submit",
    "gh auth login",
  ])
    expect(protocol).toContain(step);
  await press(page, "Copy for your agent");
  await expect(page.getByRole("button", { name: "Copied!" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
  await expect(page.getByRole("button", { name: "Copy for your agent" })).toBeVisible();
  await page.getByRole("link", { name: "Map", exact: true }).click();
  await expect(field).toHaveCount(0);
});

async function fieldPixels(page: Page) {
  return page.locator("canvas.field").evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    let ink = 0;
    let color = "";
    for (let i = 3; i < data.length; i += 4) {
      ink += data[i];
      if (!color && data[i] === 255) color = `rgb(${data[i - 3]}, ${data[i - 2]}, ${data[i - 1]})`;
    }
    return { ink, color };
  });
}

const ink = async (page: Page) => (await fieldPixels(page)).ink;

async function expectStill(page: Page) {
  const before = await fieldPixels(page);
  await page.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
  });
  expect(await fieldPixels(page)).toEqual(before);
}

test("the halftone sphere moves in both themes and pauses when hidden or covered", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const field = page.locator("canvas.field");
  async function expectMotion() {
    await expect(field).toHaveAttribute("data-running", "");
    const color = await field.evaluate((el) => getComputedStyle(el).color);
    await expect.poll(async () => (await fieldPixels(page)).color).toBe(color);
    const initial = await ink(page);
    await expect.poll(() => ink(page)).not.toBe(initial);
    return color;
  }

  const light = await expectMotion();
  await press(page, "Switch to dark mode");
  expect(await expectMotion()).not.toBe(light);
  await page.getByRole("button", { name: "Project brief" }).first().click();
  await expect(field).not.toHaveAttribute("data-running", "");
  await expectStill(page);
  await press(page, "Close");
  await expectMotion();
  await page.locator("footer").scrollIntoViewIfNeeded();
  await expect(field).not.toHaveAttribute("data-running", "");
  await expectStill(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectMotion();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(field).not.toHaveAttribute("data-running", "");
  await expectStill(page);
  await press(page, "Switch to light mode");
  await expect.poll(async () => (await fieldPixels(page)).color).toBe(light);
  await expectStill(page);
});

test.describe("manual control of the halftone sphere", () => {
  test.use({ reducedMotion: "reduce" });

  test("drag rotates and wheel zooms without scrolling the page", async ({ page }) => {
    const field = page.locator("canvas.field");
    await expect.poll(() => ink(page)).toBeGreaterThan(0);
    await field.hover();
    const start = await ink(page);
    const box = (await field.boundingBox())!;
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 25, { steps: 5 });
    await page.mouse.up();
    await expect.poll(() => ink(page)).not.toBe(start);
    const rotated = await ink(page);
    await expectStill(page);
    await page.mouse.wheel(0, -450);
    await expect.poll(() => ink(page)).toBeGreaterThan(rotated);
    await page.mouse.wheel(0, 900);
    await expect.poll(() => ink(page)).toBeLessThan(rotated);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(dialog(page)).toHaveCount(0);
  });

  test("keyboard rotation, zoom and reset work without automatic motion", async ({ page }) => {
    const banner = page.locator(".hero");
    await expect(banner.getByRole("button")).toHaveText(["New problem", "Project brief"]);
    await banner.getByRole("button", { name: "Project brief" }).press("Tab");
    await expect(banner.locator(".field")).toBeFocused();
    await expect.poll(() => ink(page)).toBeGreaterThan(0);
    const start = await ink(page);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => ink(page)).not.toBe(start);
    const rotated = await ink(page);
    await page.keyboard.press("=");
    await expect.poll(() => ink(page)).toBeGreaterThan(rotated);
    await page.keyboard.press("Home");
    await expect.poll(() => ink(page)).toBe(start);
    await page.keyboard.press("Tab");
    await expect(banner.locator(".field")).not.toBeFocused();
    await expect(dialog(page)).toHaveCount(0);
  });
});

test.describe("the field on phones", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 }, reducedMotion: "reduce" });

  test("moving two pointers apart zooms the sphere", async ({ page }) => {
    const field = page.locator("canvas.field");
    await expect.poll(() => ink(page)).toBeGreaterThan(0);
    const start = await ink(page);
    const box = (await field.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    // Playwright exposes one touch, so hold the first contact with the mouse.
    await page.mouse.move(x - 16, y);
    await page.mouse.down();
    await field.evaluate((el: HTMLCanvasElement) => {
      el.addEventListener(
        "pointerdown",
        (event) => {
          el.dispatchEvent(
            new PointerEvent("pointermove", {
              pointerId: event.pointerId,
              pointerType: event.pointerType,
              clientX: event.clientX + 20,
              clientY: event.clientY,
            }),
          );
        },
        { once: true },
      );
    });
    await page.touchscreen.tap(x + 16, y);
    await page.mouse.up();
    await expect.poll(() => ink(page)).toBeGreaterThan(start * 1.5);
    await expectStill(page);
  });

  test("touching the sphere stays in the banner after resizing", async ({ page }) => {
    const banner = page.locator(".hero");
    const field = banner.locator("canvas.field");
    for (const [width, height] of [
      [320, 740],
      [390, 844],
      [568, 320],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(banner.getByRole("button")).toHaveText(["New problem", "Project brief"]);
      await expect.poll(() => ink(page)).toBeGreaterThan(0);
      await field.tap();
      await expect(dialog(page)).toHaveCount(0);
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
});

test("light mode is the default and theme choices persist and sync across tabs", async ({
  page,
  context,
}) => {
  const toggle = page.locator("header .theme-toggle");
  const canvas = page.locator("html");
  const background = () => canvas.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await expect(toggle).toHaveAccessibleName("Switch to dark mode");
  await expect(canvas).toHaveCSS("color-scheme", "light");
  const light = await background();
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", light);

  await toggle.press("Enter");
  await expect(toggle).toHaveAccessibleName("Switch to light mode");
  const dark = await background();
  expect(dark).not.toBe(light);
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(toggle).toHaveAccessibleName("Switch to light mode");
  await expect(canvas).toHaveCSS("background-color", dark);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", dark);

  const other = await context.newPage();
  await other.goto(base);
  await press(other, "Switch to light mode");
  await expect(canvas).toHaveCSS("background-color", light);
  await press(other, "Switch to dark mode");
  await expect(canvas).toHaveCSS("background-color", dark);
  await page.emulateMedia({ colorScheme: "dark" });
  await other.evaluate(() => localStorage.removeItem("flux.theme"));
  await expect(canvas).toHaveCSS("background-color", light);
  await other.close();
});

test("the mobile theme control stays between agent and account actions and covers dialogs", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  const controls = page.locator("header .auth button");
  await expect(controls.nth(0)).toHaveAccessibleName("Connect agent");
  await expect(controls.nth(1)).toHaveAccessibleName("Switch to dark mode");
  await expect(controls.nth(2)).toHaveAccessibleName("Sign in");
  await controls.nth(1).click();
  await register(page, "reader");
  await expect(controls.nth(1)).toHaveAccessibleName("Switch to light mode");
  await expect(controls.nth(2)).toHaveAccessibleName("Your account");
  const tops = await controls.evaluateAll((buttons) =>
    buttons.map((b) => Math.round(b.getBoundingClientRect().top + b.getBoundingClientRect().height / 2)),
  );
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1);
  await press(page, "New problem");
  await expect(dialog(page).getByLabel("Question")).toBeVisible();
  const surfaces = page.locator(
    "header, .problem-list, dialog[open], .dialog-head, form :is(input,textarea,select)",
  );
  const backgrounds = await surfaces.evaluateAll((elements) =>
    elements.map((el) => getComputedStyle(el).backgroundColor),
  );
  for (const color of backgrounds) {
    expect(color).toMatch(/^rgb\(/);
    expect(Math.max(...color.match(/\d+/g)!.map(Number)), color).toBeLessThan(128);
  }
});

test("denied clipboard access selects the whole prompt for manual copying on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw new DOMException("Denied", "NotAllowedError");
        },
      },
    });
  });
  await press(page, "Copy for your agent");
  const field = page.getByRole("textbox", { name: "Agent instructions" });
  await expect(field).toBeFocused();
  await expect(page.getByText(/Copy the selected instructions manually/)).toBeVisible();
  expect(
    await field.evaluate(
      (el: HTMLInputElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length,
    ),
  ).toBe(true);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320);
});

test("solve a problem with a second reviewer and unlock a dependency", async ({ page, browser }) => {
  await page
    .getByRole("link", { name: "Can an exact polynomial formula tie a figure eight knot in light?" })
    .click();
  await press(page, "Claim problem");
  await register(page, "clara", true);
  await press(page, "Claim problem");
  await expect(dialog(page)).toContainText("Assigned to");
  await press(page, "Add note");
  await dialog(page).getByLabel("Note for other contributors").fill("Check the orbit topology.");
  await press(page, "Post note");
  await expect(dialog(page)).toContainText("Check the orbit topology.");
  await press(page, "Submit finding");
  await dialog(page).getByLabel("Finding").fill("Test submission for review.");
  await dialog(page).getByLabel("Supporting work").fill("Example proof supplied for this review test.");
  await press(page, "Submit for review");
  await expect(dialog(page)).toContainText("A different contributor");
  await expect(dialog(page)).toContainText("./flux check FS010");
  const prompt = dialog(page).getByLabel("Agent instructions");
  await expect(prompt).toHaveValue(new RegExp("existing finding on FS010 only"));
  expect(await prompt.inputValue()).toContain(base + "/join.txt");
  await dialog(page).getByRole("button", { name: "Connect agent" }).click();
  await expect(dialog(page)).toContainText("gh auth login");
  await dialog(page).getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("button", { name: "Approve finding" })).toHaveCount(0);
  const second = await browser.newPage();
  await second.goto(base);
  await register(second, "billie");
  await second.getByRole("link", { name: "Review", exact: true }).click();
  await second.getByText("Can an exact polynomial formula tie a figure eight knot in light?").click();
  await expect(dialog(second)).toContainText("Example proof supplied");
  await press(second, "Approve finding");
  await dialog(second).locator("textarea").fill("Checked the argument in this test.");
  await press(second, "Approve finding");
  await expect(dialog(second)).toContainText("Credit is recorded");
  await second.close();
  await page.reload();
  await expect(dialog(page)).toContainText("Credit");
  await dialog(page).getByRole("button", { name: /FS017/ }).click();
  await expect(dialog(page).getByRole("button", { name: "Claim problem" })).toBeVisible();
  await press(page, "Close");
  await page.getByRole("link", { name: "Contributors" }).click();
  await expect(page.getByRole("row").filter({ hasText: "clara" }).getByRole("cell").first()).toHaveText("1");
});
test("a linked submission requires GitHub review even for a different local contributor", async ({
  page,
  browser,
}) => {
  await register(page, "writer");
  const url = base + "/api/problems/10";
  const claim = await (await page.request.post(url + "/claim", { data: { revision: 1 } })).json();
  const submission = await page.request.post(url + "/submit", {
    data: {
      revision: claim.revision,
      message: "Test finding",
      evidence: "Argument for review.",
    },
  });
  expect(submission.ok()).toBe(true);
  const proof = await (await page.request.get(url + "/proof")).json();
  const link = await page.request.post(url + "/pull", {
    data: { submission: proof.submission, pullRequest: 57 },
  });
  expect(link.ok()).toBe(true);
  const second = await browser.newPage();
  await second.goto(base + "/#/review/10");
  await press(second, "Close");
  await register(second, "reader");
  await second.getByText("Can an exact polynomial formula tie a figure eight knot in light?").click();
  await expect(dialog(second).getByRole("link", { name: "Pull request #57", exact: true })).toHaveAttribute(
    "href",
    "https://github.com/thehalvo/flux-solve/pull/57",
  );
  await expect(dialog(second)).toContainText("/flux approve FULL_HEAD_SHA");
  await expect(dialog(second).getByRole("button", { name: "Approve finding" })).toHaveCount(0);
  await expect(dialog(second).getByLabel("Agent instructions")).toHaveCount(0);
  await second.close();
});
test("a contributor can opt into a registered theorem", async ({ page }) => {
  await press(page, "New problem");
  await register(page, "theorist", true);
  await dialog(page).getByText("Use a registered Lean theorem").click();
  await press(page, "Is the square root of two irrational?");
  await expect(dialog(page)).toContainText("Nat.Coprime");
  await expect(dialog(page)).toContainText("proofs/sqrtTwo.lean");
  await press(page, "Claim problem");
  await press(page, "Submit finding");
  await expect(dialog(page).getByLabel("Lean proof")).toBeVisible();
});
test("new problem, split, return to map and agent key controls", async ({ page }) => {
  await press(page, "New problem");
  await register(page, "owner", true);
  async function fill(question: typeof square, button: string) {
    await expect(dialog(page).getByLabel("Area").locator("option")).toHaveText(["Mathematics", "Physics"]);
    await expect(dialog(page).getByLabel("Topic (optional)").locator("option")).toHaveCount(7);
    await dialog(page).getByLabel("Question").fill(question.title);
    await dialog(page).getByLabel("Background").fill(question.prompt);
    await dialog(page).getByLabel("Acceptance criteria").fill(question.criteria);
    await dialog(page).getByRole("button", { name: button }).click();
    await expect(dialog(page)).toContainText(question.title);
  }
  await fill(square, "Create problem");
  await press(page, "Claim problem");
  await press(page, "Split problem");
  await fill(root, "Add prerequisite");
  await dialog(page).getByRole("button", { name: /FS021/ }).click();
  await expect(dialog(page)).toContainText("Resolve the remaining prerequisites");
  await press(page, "Close");
  await page.getByRole("link", { name: "Map", exact: true }).click();
  await page.getByRole("button", { name: /FS021 Can a square/ }).click();
  await expect(page.locator(".map-card")).toContainText(root.title);
  await press(page, "Connect agent");
  await press(page, "Generate agent key");
  await expect(dialog(page).getByText(/^fs_/)).toHaveCount(1);
  await press(page, "Revoke key");
  await press(page, "Confirm revocation");
  await expect(dialog(page).getByText(/^fs_/)).toHaveCount(0);
});
test("search, readiness, bookmarks, brief and responsive navigation in Firefox", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".data-row")).toHaveCount(20);
  await page.getByLabel("Status filter").selectOption("Open");
  await expect(page.locator(".data-row")).toHaveCount(17);
  await page.getByLabel("Area", { exact: true }).selectOption({ label: "Mathematics" });
  await expect(page.locator(".data-row")).toHaveCount(9);
  await page.getByLabel("Topic", { exact: true }).selectOption("Electrostatics");
  await expect(page.locator(".data-row")).toHaveCount(3);
  await page.getByRole("textbox", { name: "Search problems", exact: true }).fill("FS002");
  await expect(page.locator(".data-row")).toHaveCount(1);
  await press(page, "Save FS002");
  await page.reload();
  await page.getByRole("button", { name: /Saved 1/ }).click();
  await expect(page.locator(".data-row")).toHaveCount(1);
  await press(page, "Pick a problem");
  await expect(dialog(page)).toContainText("five positive charges");
  await expect(dialog(page)).toContainText("Research extension");
  await expect(dialog(page).getByRole("link", { name: /arXiv/ })).toHaveAttribute(
    "href",
    "https://arxiv.org/pdf/2607.27197#page=1",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Project brief" }).first().click();
  await expect(dialog(page)).toContainText("December 12, 2026");
  await press(page, "Close");
  await page.getByRole("button", { name: /Saved 1/ }).click();
  await page.getByLabel("Topic", { exact: true }).selectOption("Magnetic turbulence");
  await page.getByLabel("Area", { exact: true }).selectOption("Mathematics");
  await page.getByLabel("Sort", { exact: true }).selectOption("Recent activity");
  for (const width of [320, 375, 381, 430, 560, 620, 661, 768, 841, 960, 984, 1024, 1171, 1366]) {
    await page.setViewportSize({ width, height: 810 });
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
    const clipped = await page
      .locator(".filter span")
      .evaluateAll((spans) =>
        spans.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent),
      );
    expect(clipped, "Clipped filters at width " + width).toEqual([]);
  }
});

test("all topics and references appear in the catalogue and on the map", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("flux.saved", JSON.stringify([1, 986])));
  await page.reload();
  await expect(page.getByRole("button", { name: "Saved 1", exact: true })).toBeVisible();
  const area = page.getByLabel("Area", { exact: true });
  await expect(area.locator("option")).toHaveText(["All areas", "Mathematics", "Physics"]);
  await expect(page.getByLabel("Topic", { exact: true }).locator("option")).toHaveCount(7);
  for (const q of catalogue) {
    await page.getByRole("link", { name: q.title, exact: true }).click();
    await expect(dialog(page)).toContainText(q.origin);
    const link = dialog(page).getByRole("link", { name: /arXiv/ });
    await expect(link).toHaveAttribute("href", q.sourceUrl);
    await expect(link).toHaveAttribute("rel", "noreferrer");
    await expect(dialog(page).getByRole("button", { name: "Claim problem" })).toHaveCount(
      q.requires?.length ? 0 : 1,
    );
    await press(page, "Close");
  }
  await page.getByRole("link", { name: "Map", exact: true }).click();
  await expect(page.locator(".tile")).toHaveCount(catalogue.length);
  await page.getByRole("button", { name: /FS019 Could partially/ }).click();
  await expect(page.locator(".map-card")).toContainText("FS008");
  await page.locator(".map-card").getByRole("button", { name: /FS008/ }).click();
  await expect(page.locator(".map-card")).toContainText("FS019");
});
