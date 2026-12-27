import { test, expect, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import type { Commitment } from "../../src/domain/commitments";
const base: Commitment = {
  id: "a",
  attemptId: "a",
  path: "build",
  name: "Morning walk",
  description: "",
  startDate: "2026-10-16",
  duration: 7,
  pace: { kind: "daily", count: 1 },
  reward: "Coffee",
  timeZone: "UTC",
  status: "active",
  createdAt: "2026-10-16T06:00:00Z",
};
async function local(page: Page) {
  await page.clock.setFixedTime(new Date("2026-10-16T06:00:00Z"));
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem("lockin.device-session.v1", "1");
    localStorage.setItem(
      "lockin.device-data.v1",
      JSON.stringify({ commitments: [], checkIns: [] }),
    );
  });
  await page.goto("/");
  await expect(page.getByText("No active commitments found.")).toBeVisible();
}
test("basic profile saves across restarts and is reachable from the account icon", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await local(page);
  await page.getByRole("button", { name: "Open account", exact: true }).click();
  await page.getByLabel("Your name", { exact: true }).fill("Aryan");
  await page.getByRole("button", { name: "SAVE PROFILE", exact: true }).click();
  await expect(page.getByText("Your profile is saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Your name", { exact: true })).toHaveValue(
    "Aryan",
  );
  await mkdir("artifacts/phase-7", { recursive: true });
  await page.screenshot({
    path: "artifacts/phase-7/profile.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
test("History filters daily results and paths, supports cancellation, and clears empty results", async ({
  page,
}) => {
  await local(page);
  await page.evaluate((base) => {
    const commitments = [
      base,
      {
        ...base,
        id: "b",
        attemptId: "b",
        name: "Drink water",
        pace: { kind: "daily", count: 5 },
      },
      {
        ...base,
        id: "c",
        attemptId: "c",
        path: "quit",
        name: "Less scrolling",
      },
    ];
    localStorage.setItem(
      "lockin.device-data.v1",
      JSON.stringify({
        commitments,
        checkIns: [
          {
            attemptId: "a",
            date: base.startDate,
            count: 1,
            updatedAt: base.createdAt,
          },
          {
            attemptId: "b",
            date: base.startDate,
            count: 2,
            updatedAt: base.createdAt,
          },
        ],
      }),
    );
  }, base);
  await page.goto("/history");
  await expect(page.getByText("3 results for this date")).toBeVisible();
  await page
    .getByRole("button", { name: "FILTER RESULTS", exact: true })
    .click();
  await page.getByRole("radio", { name: "Partial", exact: true }).click();
  await page
    .getByRole("button", { name: "APPLY FILTERS", exact: true })
    .click();
  await expect(page.getByText("1 result for this date")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Drink water, 2 of 5", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Morning walk, 1 of 1", exact: true }),
  ).toBeHidden();
  await page
    .getByRole("button", { name: "FILTER RESULTS (1)", exact: true })
    .click();
  await page.getByRole("radio", { name: "Quit", exact: true }).click();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await expect(page.getByText("1 result for this date")).toBeVisible();
  await page
    .getByRole("button", { name: "FILTER RESULTS (1)", exact: true })
    .click();
  await page.getByRole("radio", { name: "Quit", exact: true }).click();
  await page
    .getByRole("button", { name: "APPLY FILTERS", exact: true })
    .click();
  await expect(
    page.getByText("No results match your filters for this date."),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "CLEAR FILTERS", exact: true })
    .click();
  await expect(page.getByText("3 results for this date")).toBeVisible();
  await page.screenshot({
    path: "artifacts/phase-7/history.png",
    fullPage: true,
  });
});
test("destructive confirmation uses red and remains reachable at compact width with larger text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await local(page);
  await page.goto("/settings");
  await page.addStyleTag({
    content:
      'div[dir="auto"], input { font-size: 20px !important; line-height: 1.5 !important; }',
  });
  await page
    .getByRole("button", { name: "LEAVE LOCAL SESSION", exact: true })
    .click();
  const end = page.getByRole("button", { name: "LEAVE SESSION", exact: true });
  await expect(end).toBeVisible();
  await expect(end.locator("div").first()).toHaveCSS(
    "background-color",
    "rgb(186, 26, 26)",
  );
  await end.click();
  await expect(
    page.getByRole("button", { name: "Continue on this device", exact: true }),
  ).toBeVisible();
});
test("a build without its Clerk key shows recovery instead of an uncaught startup crash", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4174");
  await expect(page.getByText(/LockIn couldn’t open/)).toBeVisible();
  expect(errors).toEqual([]);
});
