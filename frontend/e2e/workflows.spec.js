import { test, expect } from "@playwright/test";
const button = (p, name) => p.getByRole("button", { name, exact: true });
const link = (p, name) => p.getByRole("link", { name, exact: true });
const field = (p, name) => p.locator('[name="' + name + '"]');
const fill = (p, name, value) => field(p, name).fill(value);
const dialog = (p) => p.getByRole("dialog");
const password = "LocalTest123";
async function signup(page, email) {
  await page.goto("/signup");
  await fill(page, "name", "QA Member");
  await fill(page, "email", email);
  await fill(page, "password", password);
  await fill(page, "confirmPassword", "wrong");
  await button(page, "Create account").click();
  await expect(page.getByText("Passwords don’t match.")).toBeVisible();
  await fill(page, "confirmPassword", password);
  await button(page, "Create account").click();
  await expect(page.locator("h1")).toHaveText("Overview");
}
async function nav(page, mobile, name) {
  if (mobile) await button(page, "Open menu").click();
  await (
    name === "Profile" ? page.getByRole("link", { name: /^Profile/ }) : link(page, name)
  ).click();
}
test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", (route) => {
    const host = new URL(route.request().url()).hostname;
    return ["localhost", "127.0.0.1"].includes(host) ? route.continue() : route.abort();
  });
});
test("session, email login, appearance, recovery, profile and navigation", async ({
  page,
  isMobile,
}) => {
  const email = "session" + Date.now() + "@example.test";
  await page.goto("/app/profile");
  await expect(page).toHaveURL(/login/);
  await signup(page, email);
  await expect(page.getByText("No expenses yet")).toBeVisible();
  let requests = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/")) requests++;
  });
  if (!isMobile) {
    await button(page, "Collapse sidebar").click();
    await expect(button(page, "Expand sidebar")).toBeVisible();
  } else {
    await button(page, "Open menu").click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await button(page, "Open menu").click();
    await page.mouse.click(380, 200);
    await expect(dialog(page)).toHaveCount(0);
  }
  await button(page, "Switch to dark mode").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(requests).toBe(0);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  if (!isMobile) await button(page, "Expand sidebar").click();
  await nav(page, isMobile, "Profile");
  await fill(page, "name", "Updated name");
  await fill(page, "upiId", "demo@bank");
  await button(page, "Save profile").click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.reload();
  await expect(field(page, "name")).toHaveValue("Updated name");
  await fill(page, "currentPassword", password);
  await fill(page, "newPassword", "NewPassword123");
  await fill(page, "confirmPassword", "NewPassword123");
  await button(page, "Change password").click();
  await expect(page.getByText("Password updated.")).toBeVisible();
  if (isMobile) await button(page, "Open menu").click();
  await button(page, "Sign out").click();
  await expect(page).toHaveURL(/login/);
  await fill(page, "email", email);
  await fill(page, "password", password);
  await button(page, "Show password").click();
  await expect(field(page, "password")).toHaveAttribute("type", "text");
  await button(page, "Sign in").click();
  await expect(page.getByText("Invalid email or password")).toBeVisible();
  await fill(page, "password", "NewPassword123");
  await button(page, "Sign in").click();
  await expect(page.locator("h1")).toHaveText("Overview");
  await nav(page, isMobile, "Profile");
  await button(page, "Sign out of all devices").click();
  await expect(page).toHaveURL(/login/);
  if (process.env.E2E_MAIL) {
    const read = () => page.request.get("http://127.0.0.1:2538").then((r) => r.text());
    const old = await read();
    await link(page, "Forgot password?").click();
    await fill(page, "email", email);
    await button(page, "Send reset link").click();
    await expect(page.locator("h1")).toHaveText("Check your inbox");
    await expect.poll(read).not.toBe(old);
    await page.goto("/reset-password#token=" + (await read()));
    await fill(page, "password", password);
    await fill(page, "confirmPassword", password);
    await button(page, "Save new password").click();
    await expect(page.locator("h1")).toHaveText("Overview");
  }
});
test("group ledger, receipt, split preview, edits, history, balances, settlement and plans", async ({
  page,
  isMobile,
}) => {
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  await signup(page, "ledger" + Date.now() + "@example.test");
  await button(page, "New group").click();
  await fill(page, "name", "Shared flat");
  await button(page, "Create group").click();
  await expect(page.locator("h1")).toHaveText("Shared flat");
  const tabs = page.locator(".tabs");
  const go = (name) => link(tabs, name).click();
  await go("Members");
  await button(page, "Add member").click();
  await button(page, "Guest").click();
  await fill(page, "name", "Ravi");
  await button(page, "Add guest").click();
  await expect(page.getByText("Ravi", { exact: true })).toBeVisible();
  const invite = await page.getByLabel("Invite link").inputValue();
  await page.goto(invite);
  await button(page, "Accept invite").click();
  await go("Expenses");
  await button(page, "Add expense").click();
  await fill(page, "amount", "0");
  await fill(page, "title", "Dinner");
  await button(page, "Save expense").click();
  await expect(page.getByRole("alert")).toContainText("positive");
  await fill(page, "amount", "123456789.01");
  await field(page, "amount").selectText();
  await page.keyboard.insertText("100.01");
  await expect(dialog(page).getByText("₹50.01")).toBeVisible();
  await button(page, "Exact").click();
  await page.getByLabel("You INR", { exact: true }).fill("60");
  await page.getByLabel("Ravi INR", { exact: true }).fill("40.01");
  await expect(dialog(page).getByText("₹40.01")).toBeVisible();
  await button(page, "Percent").click();
  await page.getByLabel("You %").fill("25");
  await page.getByLabel("Ravi %").fill("75");
  await expect(dialog(page).getByText("₹75.00")).toBeVisible();
  await page.locator("summary").click();
  await page.getByLabel("Make recurring").check();
  await page.locator("input[type=file]").setInputFiles({
    name: "receipt.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 fixture"),
  });
  let posts = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/expenses") && r.method() === "POST") posts++;
  });
  await button(page, "Save expense").evaluate((b) => {
    b.click();
    b.click();
  });
  await expect(dialog(page)).toHaveCount(0);
  expect(posts).toBe(1);
  await page.reload();
  await page.getByText("Dinner", { exact: true }).click();
  await expect(dialog(page).getByText("₹75.00")).toBeVisible();
  const file = page.waitForEvent("download");
  await button(page, "Download receipt").click();
  expect((await file).suggestedFilename()).toBe("receipt.pdf");
  await button(page, "Edit expense").click();
  await expect(page.getByLabel("Ravi %")).toHaveValue("75");
  await fill(page, "amount", "120.01");
  await button(page, "Shares").click();
  await page.getByLabel("Ravi shares", { exact: true }).fill("2");
  await button(page, "Save changes").click();
  await expect(dialog(page)).toHaveCount(0);
  await page.getByLabel("Search expenses").fill("missing");
  await button(page, "Clear filters").click();
  await page.getByLabel("Filter category").selectOption("Food");
  await page.getByLabel("Sort expenses").selectOption("highest");
  await expect(page.getByText("Dinner", { exact: true })).toBeVisible();
  await go("Balances");
  await expect(page.locator(".suggestion")).toContainText("₹80.00");
  await button(page, "Settle").click();
  await fill(page, "amount", "20.01");
  await fill(page, "note", "Cash paid");
  await button(page, "Record settlement").evaluate((b) => {
    b.click();
    b.click();
  });
  await expect(dialog(page)).toContainText("Settlement recorded");
  await button(page, "Done").click();
  await page.reload();
  await expect(page.locator(".suggestion")).toContainText("₹59.99");
  await go("Budgets");
  await button(page, "Set budget").click();
  await fill(page, "amount", "240");
  await button(dialog(page), "Set budget").click();
  await expect(page.getByText(/50% used/)).toBeVisible();
  await go("Recurring");
  await button(page, "Add bill").click();
  await expect(page.getByLabel("Ravi %")).toHaveValue("75");
  await page.keyboard.press("Escape");
  await button(page, "Delete rule").click();
  await button(page, "Delete").click();
  await expect(page.getByText("No recurring bills")).toBeVisible();
  await button(page, "Create rule").click();
  await fill(page, "title", "Rent");
  await fill(page, "amount", "4800");
  await button(dialog(page), "Create rule").click();
  await button(page, "Pause").click();
  await button(page, "Resume").click();
  await button(page, "Add bill").click();
  await button(page, "Save expense").click();
  await expect(dialog(page)).toHaveCount(0);
  await button(page, "Delete rule").click();
  await button(page, "Delete").click();
  await expect(page.getByText("No recurring bills")).toBeVisible();
  await go("Expenses");
  await page.getByText("Rent", { exact: true }).click();
  await button(page, "Delete").click();
  await button(page, "Delete expense").click();
  await expect(dialog(page)).toHaveCount(0);
  await go("Balances");
  await expect(page.locator(".suggestion")).toContainText("₹59.99");
  await nav(page, isMobile, "Settlements");
  await button(page, "Completed").click();
  await page.locator(".disclosure button.row").click();
  await expect(page.getByText(/Cash paid/)).toBeVisible();
  await nav(page, isMobile, "Overview");
  await expect(page.locator(".net .money")).toHaveText("₹59.99");
  expect(failures).toEqual([]);
});
