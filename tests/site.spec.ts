import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { chromium, expect, test, type Page } from "@playwright/test";

const SITE = "https://rekkoscreen.com";
const PAGES = [...readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].slice(SITE.length) || "/");
const release = JSON.parse(readFileSync("src/data/release.json", "utf8")) as { tag_name: string; published_at: string; assets: { name: string; size: number }[] };

/** The release list comes from a file, so the tests do not depend on GitHub. */
async function offline(page: Page) {
  await page.route("**/data/releases.json", (r) => r.fulfill({ json: [{ ...release, draft: false, body: "" }] }));
  await page.route("https://api.github.com/**", (r) => r.abort());
}
test.beforeEach(({ page }) => offline(page));

for (const path of PAGES) {
  test(`${path} works`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();

    const links = await page.locator("a[href^='/']").evaluateAll((all) => [...new Set(all.map((a) => new URL((a as HTMLAnchorElement).href).pathname))]);
    expect(links.length).toBeGreaterThan(5);
    for (const to of links) expect(PAGES, `link on ${path}`).toContain(to);

    // .ed is a picture of a code editor, with an editor's own faint colours. .off marks a choice that is unavailable.
    const { violations } = await new AxeBuilder({ page }).exclude(".ed").exclude(".off").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("nothing sticks out of a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/", "/download", "/fr/features", "/fr/help"]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }
});

// Once scrolled, the header blurs what is behind it. That blur used to trap the menu inside the header: 52px high, on a locked page.
test("the phone menu fills the screen wherever the page is scrolled", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.locator("#menu");
  for (const path of ["/fr/features", "/tutorials", "/releases"]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    await page.locator("[data-sheet]").first().evaluate((sheet) => sheet.scrollIntoView());
    await expect(page.locator(".header")).toHaveClass(/solid/);
    await expect(page.locator(".header")).toHaveCSS("backdrop-filter", /blur/);
    await page.locator(".burger").click();
    expect((await menu.boundingBox())!.height, path).toBe(844);
    await menu.locator("a[href$='/help']").click();
    await expect(page).toHaveURL(/\/help$/);
    await expect(menu).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/locked/);
  }
});

test("the menu closes when the screen gets wide enough for the full navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1366 });
  await page.goto("/features");
  await page.locator(".burger").click();
  await expect(page.locator("#menu")).toBeVisible();
  await page.setViewportSize({ width: 1366, height: 1024 });
  await expect(page.locator("#menu")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/locked/);
});

for (const [system, agent, file] of [
  ["Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36", /_x64_Setup\.exe$/],
  ["macOS", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15", /_macos_universal\.dmg$/],
  ["Linux", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36", /_linux_x64\.deb$/],
] as const) {
  test(`${system} gets its own file`, async ({ browser }) => {
    const context = await browser.newContext({ userAgent: agent });
    const page = await context.newPage();
    await offline(page);
    // The real processor of the test machine must not win over the one we pretend to have.
    await page.addInitScript(() => Object.defineProperty(navigator, "userAgentData", { value: undefined }));
    await page.goto("/download");
    const button = page.locator("h1 ~ .actions a").first();
    await expect(button).toContainText(system);
    await expect(button).toHaveAttribute("href", file);
    await expect(button).toHaveAttribute("href", new RegExp(`^https://github.com/Rekko-Screen/rekko/releases/download/${release.tag_name}/`));
    await context.close();
  });
}

test("a new release shows up without a new build", async ({ page }) => {
  await page.route("**/data/releases.json", (r) => r.fulfill({ json: [{ ...release, tag_name: "v99.0.0", prerelease: false, draft: false, body: "", assets: release.assets.map((a) => ({ ...a, name: a.name.replace(release.tag_name.slice(1), "99.0.0") })) }] }));
  await page.goto("/download");
  await expect(page.locator(".hero")).toContainText("99.0.0");
});

test("language and theme can be changed and are remembered", async ({ page }) => {
  await page.goto("/help");
  await page.locator(".tool.lang").click();
  await expect(page).toHaveURL(/\/fr\/help$/);
  const before = await page.locator("html").getAttribute("data-theme");
  await page.getByRole("button", { name: /Thème/ }).click();
  await page.reload();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", before!);
});

test("the 3D scene starts", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ baseURL: "http://localhost:4173", viewport: { width: 480, height: 320 } });
  await offline(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-shot", "hero", { timeout: 25_000 });
  await expect(page.locator(".app")).not.toHaveClass(/flat/);
  await browser.close();
});
