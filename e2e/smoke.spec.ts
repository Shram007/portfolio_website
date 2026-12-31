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

const projectName = (page: Page, name: string) => page.locator("#projects").getByRole("button", { name, exact: true });
const openStage = (page: Page) => page.locator("#projects [id^=project-]");

test("projects: one is always on stage, and pressing a name swaps it", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const names = page.locator("#projects button[aria-expanded]");
  await expect(names).toHaveCount(14);
  await expect(projectName(page, "Office Hub")).toHaveAttribute("aria-expanded", "true");
  await expect(openStage(page).getByRole("link", { name: /open demo/i })).toHaveAttribute("href", "/demos/office-hub/index.html");

  await projectName(page, "Travel Agent Atlas").click();
  await expect(openStage(page)).toHaveCount(1);
  await expect(openStage(page)).toContainText("DeepSeek V4 Flash");
  await expect(page.getByRole("img", { name: "Screenshot of Travel Agent Atlas" })).toBeVisible();
  await expect(projectName(page, "Office Hub")).toHaveAttribute("aria-expanded", "false");

  // beside the names there is no empty state
  await projectName(page, "Travel Agent Atlas").click();
  await expect(openStage(page)).toHaveCount(1);
});

test("projects: arrow keys move between names and Enter opens one", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await projectName(page, "Office Hub").focus();
  await page.keyboard.press("ArrowDown");
  await expect(projectName(page, "Voice Tutor")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(openStage(page)).toContainText("Whiteboard Interviewer");
  await page.keyboard.press("Tab");
  await expect(openStage(page).getByRole("link", { name: /open demo/i })).toBeFocused();
  await projectName(page, "Voice Tutor").press("End");
  await expect(projectName(page, "Movie Recommendations")).toBeFocused();
});

test("projects: every name ends on the same edge and nothing on stage is cut off", async ({ page }) => {
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    const names = page.locator("#projects button[aria-expanded]");

    const slack = await names.evaluateAll((buttons) =>
      buttons.map((button) => {
        const text = document.createRange();
        text.selectNodeContents(button.querySelector("span")!);
        const padding = parseFloat(getComputedStyle(button).paddingRight);
        return Math.round(button.getBoundingClientRect().right - padding - text.getBoundingClientRect().right);
      })
    );
    for (const gap of slack) expect(Math.abs(gap), `gaps at ${width}px: ${slack}`).toBeLessThanOrEqual(3);

    for (const name of await names.all()) {
      await name.click();
      const spill = await openStage(page).evaluate((stage) => stage.scrollHeight - stage.clientHeight);
      expect(spill, `${await name.textContent()} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("projects: opening one drips its colour over the whole section and the site's bar", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const settled = page.locator("#projects [data-settled]");
  await expect(settled).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  await page.locator("#projects ul").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(settled).toHaveCSS("background-color", "rgb(244, 114, 182)");
  await expect(page.locator("html")).toHaveAttribute("data-drip", "");

  // two quick presses: the last one wins and nothing is left falling
  await projectName(page, "Watch Together").click();
  await projectName(page, "Job Search").click();
  await expect(settled).toHaveCSS("background-color", "rgb(96, 165, 250)");
  await expect(page.locator("#projects [data-falling] path")).toHaveCount(0);

  await page.locator("#contact").evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator("html")).not.toHaveAttribute("data-drip");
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

  test("a pressed project name stays put while the one above it closes", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const name = projectName(page, "ClinicFlow");
    await name.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const top = () => name.evaluate((el) => el.getBoundingClientRect().top);
    const before = await top();
    await name.tap();
    await expect(name).toHaveAttribute("aria-expanded", "true");
    expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(2);

    await name.tap();
    await expect(openStage(page)).toHaveCount(0);
  });
});
