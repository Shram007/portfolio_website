import { expect, test, type ConsoleMessage, type Page } from "@playwright/test";

function trackConsoleErrors(page: Page) {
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
  // the Projects section runs the demos in the page, so this site may frame them and nobody else
  expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect(res.headers()["x-frame-options"]).toBe("SAMEORIGIN");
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

const projects = (page: Page) => page.locator("#projects");

test("projects: an app runs in place, one at a time, and closes again", async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(projects(page).locator("iframe")).toHaveCount(0);

  const start = projects(page).getByRole("button", { name: "Use Job Search here" });
  await start.click();
  const jobs = page.frameLocator('iframe[title^="Job Search"]');
  await expect(jobs.getByRole("heading", { name: "Job search pipeline" })).toBeVisible();
  // the app itself answers, not its picture
  await jobs.getByRole("button", { name: "15 min" }).click();

  await projects(page).getByRole("button", { name: "Use Office Hub here" }).click();
  await expect(projects(page).locator("iframe")).toHaveCount(1);
  await expect(page.frameLocator('iframe[title^="Office Hub"]').getByText(/^Say anything/)).toBeVisible();

  await projects(page).getByRole("button", { name: "Close Office Hub" }).click();
  await expect(projects(page).locator("iframe")).toHaveCount(0);
  await expect(projects(page).getByRole("button", { name: "Use Office Hub here" })).toBeFocused();
  expect(errors).toEqual([]);
});

test("projects: a running app is all in view under the bar", async ({ page }) => {
  for (const [width, height] of [[1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await projects(page).getByRole("button", { name: "Use Voice Tutor here" }).click();
    const app = projects(page).locator("iframe");
    const close = projects(page).getByRole("button", { name: "Close Voice Tutor" });
    await expect.poll(async () => {
      const [appBox, closeBox] = [(await app.boundingBox())!, (await close.boundingBox())!];
      return appBox.y >= 64 && closeBox.y + closeBox.height <= height;
    }, { message: `${width}x${height}` }).toBe(true);
  }
});

test("projects: the rest open to their details, with links beside them", async ({ page }) => {
  await page.goto("/");
  const atlas = projects(page).locator("details", { hasText: "Travel Agent Atlas" });
  await expect(atlas.getByText("Travel-planning agent")).toBeHidden();
  await atlas.locator("summary").click();
  await expect(atlas.getByText("Travel-planning agent")).toBeVisible();
  await expect(atlas.getByRole("img", { name: "Screenshot of Travel Agent Atlas" })).toBeVisible();
  await expect(projects(page).getByRole("link", { name: /open demo: clinicflow/i })).toHaveAttribute("href", "https://clinicflow-skeleton.vercel.app/");
  await expect(projects(page).locator("h3, h4")).toHaveCount(15); // fourteen projects and "More projects"
});

test("the demos on this site load without errors", async ({ page }) => {
  for (const demo of ["office-hub", "voice-tutor", "job-search", "watch-together"]) {
    const errors = trackConsoleErrors(page);
    const res = await page.goto(`/demos/${demo}/index.html`);
    expect(res?.status(), demo).toBe(200);
    await page.waitForTimeout(800);
    expect(errors, demo).toEqual([]);
  }
});

test("experience shows every role at once, with Orris Care in the past", async ({ page }) => {
  await page.goto("/");
  const roles = page.locator("[data-role]");
  await expect(roles).toHaveCount(4);
  await expect(roles.first()).toContainText("Orris Care");
  await expect(roles.first()).toContainText("Jul 2026 – Aug 2026");
  await expect(page.locator("#experience")).not.toContainText("Present");
  await expect(page.locator("#home")).not.toContainText("Orris");
});

test.describe("Mission Control", () => {
  const game = (page: Page) => page.getByRole("dialog", { name: "Mission Control game" });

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

  test("projects: apps open on a page of their own", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(projects(page).getByRole("button", { name: /^Use / })).toHaveCount(0);
    await expect(projects(page).getByRole("link", { name: /^Use Watch Together/ })).toHaveAttribute("href", "/demos/watch-together/index.html");
  });
});
