import { expect, test, type ConsoleMessage } from "@playwright/test";

function trackConsoleErrors(page: import("@playwright/test").Page) {
  const errors: string[] = [];
  page.on("console", (m: ConsoleMessage) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("home loads with no console errors and core sections", async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Shram Kadia");
  for (const id of ["projects", "experience", "about", "skills", "contact"]) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
  await page.waitForTimeout(1000);
  expect(errors).toEqual([]);
});

test("old section routes redirect to anchors", async ({ page }) => {
  await page.goto("/projects");
  await expect(page).toHaveURL(/\/#projects$/);
  await page.goto("/education");
  await expect(page).toHaveURL(/\/#about$/);
});

test("robots, sitemap and OG image are served", async ({ request }) => {
  for (const path of ["/robots.txt", "/sitemap.xml", "/opengraph-image"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("security headers are present", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["permissions-policy"]).toContain("microphone=()");
});

test("only the Voice Tutor demo may use the mic", async ({ request }) => {
  const res = await request.get("/demos/voice-tutor/index.html");
  expect(res.status()).toBe(200);
  expect(res.headers()["permissions-policy"]).toContain("microphone=(self)");
  expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
});

test("unknown routes show the 404 page", async ({ page }) => {
  const res = await page.goto("/definitely-not-a-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Lost in space" })).toBeVisible();
});

test("theme toggle switches to dark and back", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: /switch to (dark|light) theme/i }).first();
  const html = page.locator("html");
  const wasDark = (await html.getAttribute("class"))?.includes("dark") ?? false;
  await toggle.click();
  await expect(html).toHaveClass(wasDark ? /^(?!.*dark).*$/ : /dark/);
});

test("command palette opens with Ctrl+K, filters and closes", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await expect(dialog).toBeVisible();
  await page.keyboard.type("clinic");
  await expect(dialog.getByRole("option").first()).toContainText("ClinicFlow");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("project shelf opens a project, filters by kind and steps with the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const spines = page.locator("[data-shelf-spine]");
  const title = page.locator("#project-detail-title");
  await expect(spines).toHaveCount(14);
  await expect(title).toHaveText("ClinicFlow");

  await spines.filter({ hasText: "Travel Agent Atlas" }).click();
  await expect(title).toHaveText("Travel Agent Atlas");
  await expect(page.locator("#project-detail").getByText("DeepSeek-R1", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Screenshot of Travel Agent Atlas" })).toBeVisible();

  await page.getByRole("group", { name: /filter projects/i }).getByRole("button", { name: /ML research/ }).click();
  await expect(spines).toHaveCount(3);
  await expect(title).toHaveText("Redesigning Residual Connections");
  await page.getByRole("button", { name: "Next project" }).click();
  await expect(title).toHaveText("Traffic Sign Detection");

  await spines.filter({ hasText: "Traffic Sign Detection" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(title).toHaveText("Movie Recommendation System");
  await expect(spines.filter({ hasText: "Movie Recommendation System" })).toBeFocused();
});

test("how I build: the stack opens as you scroll past it", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const stack = page.locator("#stack");
  await expect(stack.getByRole("heading", { name: "How I build" })).toBeVisible();
  await expect(stack.getByRole("listitem")).toHaveCount(5);
  await expect(stack.getByRole("heading", { level: 3 }).first()).toContainText("Interface");

  // Pinned on a wide screen with a mouse: stacked on arrival, fully apart near the end of the band.
  const band = stack.locator("> div");
  const top = await band.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const height = await band.evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeGreaterThan(page.viewportSize()!.height * 1.5);
  const p = () => stack.locator("[style*='--scroll-p']").evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--scroll-p")));
  await page.evaluate((y) => window.scrollTo(0, y), top - 200);
  await expect.poll(p).toBeLessThan(0.05);
  await page.evaluate((y) => window.scrollTo(0, y), top + height * 0.9);
  await expect.poll(p).toBeGreaterThan(0.95);
});

test("featured projects lead the shelf", async ({ page }) => {
  await page.goto("/");
  const names = page.locator("[data-shelf-spine]");
  await expect(names.nth(0)).toContainText("ClinicFlow");
  await expect(names.nth(1)).toContainText("Office Hub");
  await expect(names.nth(2)).toContainText("Voice Tutor: Whiteboard Interviewer");
});

test("experience: hover, keyboard and click focus a role", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const tabs = page.getByRole("tab");
  const panel = page.getByRole("tabpanel");
  await expect(tabs).toHaveCount(4);
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await expect(panel).toContainText("Orris Care");

  await tabs.nth(2).hover();
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await expect(panel).toContainText("North Carolina State University");
  await expect(panel.getByRole("list", { name: "Highlights" })).toContainText("60%");

  await tabs.nth(2).focus();
  await page.keyboard.press("ArrowDown");
  await expect(tabs.nth(3)).toHaveAttribute("aria-selected", "true");
  await expect(panel).toContainText("Resilient Tech");

  await tabs.nth(1).click();
  await expect(panel).toContainText("OpenPRA");
});

test.describe("Mission Control", () => {
  const game = (page: import("@playwright/test").Page) => page.getByRole("dialog", { name: "Mission Control game" });

  test("console entry plays through to the report, with a wrong pick on the way", async ({ page }) => {
    const logs: string[] = [];
    page.on("console", (m) => logs.push(m.text()));
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(logs.join(" ")).toContain("play()");

    await page.evaluate(() => window.play?.());
    await expect(game(page)).toBeVisible();
    await page.keyboard.press("Enter");

    await page.keyboard.press("a");
    await expect(game(page).getByRole("status")).toContainText("What happens to score");
    await page.keyboard.press("b");
    await expect(game(page)).toContainText("NAVIGATION ONLINE");
    await expect(game(page)).toContainText("60%");

    for (const key of ["c", "a", "c"]) {
      await page.keyboard.press("Enter");
      await expect(game(page).getByRole("progressbar")).toBeVisible();
      await page.keyboard.press("Enter");
      await page.keyboard.press(key);
      await expect(game(page)).toContainText("Unlocked: the real work");
    }
    await page.keyboard.press("Enter");

    await expect(game(page)).toContainText("LIFTOFF");
    await expect(game(page)).toContainText("Senior Flight Engineer");
    await expect(game(page).getByRole("link", { name: /view resume/i })).toBeVisible();
    await game(page).getByRole("button", { name: "Back to site" }).click();
    await expect(game(page)).toBeHidden();
  });

  test("opens from the palette and Esc closes it", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Control+k");
    await page.keyboard.type("mission");
    await page.keyboard.press("Enter");
    await expect(game(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(game(page)).toBeHidden();
  });

  test("opens from the astronaut and can be skipped", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const astronaut = page.getByRole("button", { name: /play mission control/i });
    // it never stops wandering, so confirm nothing covers it, then click it directly
    const onTop = await astronaut.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + 20, r.top + 20));
    });
    expect(onTop).toBe(true);
    await astronaut.dispatchEvent("click");
    await expect(game(page)).toBeVisible();
    await page.keyboard.press("s");
    await expect(game(page)).toContainText("Mission Observer");
  });
});

test("contact form shows success and error states (API mocked)", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const fill = async () => {
    await page.getByLabel("Name").fill("Ada");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("Message").fill("Hello");
  };

  await page.route("**/api/contact", (route) => route.fulfill({ status: 500, json: { ok: false } }));
  await fill();
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText(/something went wrong/i)).toBeVisible();

  await page.unroute("**/api/contact");
  await page.route("**/api/contact", (route) => route.fulfill({ status: 200, json: { ok: true } }));
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText(/your message was sent/i)).toBeVisible();
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

  test("no horizontal overflow and menu works", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.locator("#mobile-menu");
    await expect(menu).toBeVisible();
    await menu.getByRole("link", { name: "Projects" }).click();
    await expect(menu).toBeHidden();
  });

  test("the build stack is drawn already apart, with no pinning", async ({ page }) => {
    await page.goto("/");
    const band = page.locator("#stack > div");
    expect(await band.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(1400);
    const label = page.locator("#stack li").last().locator("h3");
    await label.scrollIntoViewIfNeeded();
    await expect(label).toBeVisible();
    expect(await label.evaluate((el) => Number(getComputedStyle(el.parentElement!).opacity))).toBe(1);
  });
});
