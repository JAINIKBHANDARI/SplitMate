import { test, expect } from "@playwright/test";

test("landing motion respects accessibility and leaves charts off the initial path", async ({
  page,
}) => {
  const initial = [];
  page.on("request", (req) => initial.push(req.url()));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "SplitMate", exact: true })).toBeVisible();
  await expect(page.locator(".landing-wordmark sup")).toHaveCSS("animation-name", "stamp");
  expect(initial.some((url) => /DemoChart|accounts.google.com|\/api\//.test(url))).toBe(false);
  await page.locator(".landing-hero-visual").scrollIntoViewIfNeeded();
  await expect(page.locator(".payment-trail")).toHaveCSS("animation-name", "payment");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".payment-trail")).toHaveCSS("animation-name", "none");
  await page.getByText("View Demo").click();
  await page.locator(".landing-chart-box").scrollIntoViewIfNeeded();
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.getByText("Category Breakdown", { exact: true }).last().scrollIntoViewIfNeeded();
  await expect(page.locator("canvas")).toHaveCount(2);
  await page.getByRole("navigation").getByText("Sign in").click();
  await expect(page).toHaveURL(/\/login$/);
});

test("auth detects a misrouted API and recovers without posting the form", async ({ page }) => {
  let fail = true;
  let posts = 0;
  await page.route("**/api/**", async (route) => {
    if (route.request().method() === "POST") posts++;
    if (!route.request().url().endsWith("/auth/providers")) return route.abort();
    return route.fulfill(
      fail
        ? { contentType: "text/html", body: "<html>Misrouted</html>" }
        : { json: { googleClientId: null } },
    );
  });
  await page.goto("/login");
  await expect(page.getByText(/API address returned a web page/)).toBeVisible();
  await page.locator("[name=email]").fill("example@example.test");
  fail = false;
  await page.getByRole("button", { name: "Check connection" }).click();
  await page.locator(".google-info summary").click();
  await expect(page.getByText(/You can still use email/)).toBeVisible();
  await expect(page.locator("[name=email]")).toHaveValue("example@example.test");
  expect(posts).toBe(0);
});

test("Google is discovered from the API, supports linking and respects session choice", async ({
  page,
}) => {
  const user = { name: "Test account", email: "user@example.test", defaultCurrency: "INR" };
  const googleClientId = "example.apps.googleusercontent.com";
  let challenges = 0;
  const attempts = [];
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith("/providers")) return route.fulfill({ json: { googleClientId } });
    if (path.endsWith("/google/challenge"))
      return route.fulfill({ json: { nonce: "test-" + ++challenges } });
    if (path.endsWith("/google")) {
      const data = request.postDataJSON();
      attempts.push(data.credential);
      return data.password === "test-password"
        ? route.fulfill({ json: { token: "fixture", user } })
        : route.fulfill({ status: 409, json: { code: "LINK_PASSWORD", email: user.email } });
    }
    if (path.endsWith("/groups")) return route.fulfill({ json: { groups: [] } });
    if (path.endsWith("/dashboard"))
      return route.fulfill({
        json: {
          summary: {
            youOweMinor: 0,
            youAreOwedMinor: 0,
            yourPaidMinor: 0,
            totalSpentMinor: 0,
            yourShareMinor: 0,
          },
          groups: [],
          recentExpenses: [],
          pendingSettlements: [],
          recurringDue: [],
          monthlySpending: [],
          categorySpending: [],
          topGroups: [],
          budgetStatus: [],
        },
      });
    return route.abort();
  });
  // Only replace the external SDK in Playwright. API tests use signed ID tokens.
  await page.route("https://accounts.google.com/gsi/client", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.google = { accounts: { id: {
      initialize(o) { this.options = o },
      renderButton(host) {
        const btn = document.createElement("button")
        btn.type = "button"
        btn.textContent = "Continue with Google"
        const { client_id, nonce, callback } = this.options
        btn.onclick = () => callback({ credential: client_id + "/" + nonce })
        host.append(btn)
      }
    } } }`,
    }),
  );
  const google = page.getByRole("button", { name: "Continue with Google" });
  await page.goto("/signup");
  await expect(google).toBeVisible();
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await google.click();
  await page.getByRole("button", { name: "Cancel linking" }).click();
  await page.getByLabel("Remember me").uncheck();
  await google.click();
  await page.locator("[name=password]").fill("test-password");
  await page.getByRole("button", { name: "Link and sign in" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText("No expenses yet")).toBeVisible();
  expect(attempts).toEqual(
    ["test-1", "test-2", "test-2"].map((nonce) => googleClientId + "/" + nonce),
  );
  expect(
    await page.evaluate(() => [
      localStorage.getItem("splitmate_token"),
      sessionStorage.getItem("splitmate_token"),
    ]),
  ).toEqual([null, "fixture"]);
});
