import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCREENSHOT_DIR = path.resolve(__dirname, "../../docs/screenshots/phase3");
const VIEWPORTS = [360, 390, 768, 1024, 1440];

const VALID_PDF_BUFFER = Buffer.from(
  "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n",
  "utf8"
);
const SPOOFED_EXE_BUFFER = Buffer.concat([
  Buffer.from([0x4d, 0x5a, 0x90, 0x00]),
  Buffer.from("MZ-SPOOFED-EXECUTABLE", "utf8"),
]);

async function assertNoHorizontalOverflow(page) {
  for (const width of VIEWPORTS) {
    await page.setViewportSize({ width, height: 850 });
    await page.waitForTimeout(80);
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      metrics.scrollWidth,
      `Horizontal overflow at width ${width}px on ${page.url()}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
    ).toBeLessThanOrEqual(metrics.innerWidth);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}

test.describe("Phase 3 Student Portal Real-Browser E2E", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("complete student registration, profile/resume/privacy, explorer/save/apply, withdraw, and responsive checks", async ({
    page,
  }) => {
    const unexpectedConsoleErrors = [];
    const pageErrors = [];
    let allowExpected400Error = false;

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (allowExpected400Error && text.includes("status of 400")) {
          return;
        }
        unexpectedConsoleErrors.push(text);
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    const openOppId = process.env.E2E_OPEN_OPP_ID;
    const expiredOppId = process.env.E2E_EXPIRED_OPP_ID;
    expect(openOppId).toBeTruthy();
    expect(expiredOppId).toBeTruthy();

    const uniqueEmail = `e2e.student.${Date.now()}@example.org`;
    const password = "StrongPassword1";

    // 1. Register as a student
    await page.goto("/register");
    await page.getByLabel("Full Name").fill("Aarav E2E");
    await page.getByLabel("Email Address").fill(uniqueEmail);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Create Account" }).click();

    await page.waitForURL("**/dashboard");
    await expect(page.getByText("Welcome back, Aarav E2E")).toBeVisible();

    // Verify honest empty metrics, recommended next step CTA link, and absence of legacy fake institution
    await expect(page.getByText("No applications submitted yet")).toBeVisible();
    await expect(page.getByRole("link", { name: "Complete profile" })).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Prashikshan Institute");
    await expect(page.getByText("13% complete")).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "student-dashboard-desktop.png"),
      fullPage: true,
    });
    await assertNoHorizontalOverflow(page);

    // 2. Sign out and sign back in via /login
    await page.getByRole("button", { name: /Sign out/i }).first().click();
    await page.waitForURL("**/login");
    await page.getByLabel("Email Address").fill(uniqueEmail);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/dashboard");
    await expect(page.getByText("Welcome back, Aarav E2E")).toBeVisible();

    // 3. Profile, skills, privacy, and resume validation
    await page.getByRole("link", { name: "Profile & Resume" }).first().click();
    await page.waitForURL("**/student/profile");
    await expect(page.getByText("Student Profile & Resume")).toBeVisible();
    await expect(page.getByLabel("College / Institution")).toHaveValue("");

    await page.getByLabel("College / Institution").fill("College of Engineering, Pune");
    await page.getByLabel("Course / Program").fill("B.Tech Computer Science");
    await page.getByLabel("Semester").fill("6");
    await page.getByLabel("Graduation Year").fill("2027");
    await page
      .getByLabel("Short Bio")
      .fill("Focused on accessible React interfaces and APIs.");

    await page.getByLabel("Self-Reported Skills").fill("React");
    await page.getByRole("button", { name: /^Add$/i }).click();

    await page.getByLabel("Profile Visibility").selectOption("private");
    await page
      .getByLabel(/Allow verified industry teams to view my email/i)
      .check();
    await page
      .getByLabel(/Restrict resume downloads strictly to employers/i)
      .uncheck();

    await page.getByRole("button", { name: "Save Profile" }).click();
    await expect(page.getByText("Profile saved")).toBeVisible();
    await expect(page.getByText("88%")).toBeVisible();

    // Reload and verify persistence
    await page.reload();
    await expect(page.getByLabel("College / Institution")).toHaveValue(
      "College of Engineering, Pune"
    );
    await expect(page.getByLabel("Course / Program")).toHaveValue(
      "B.Tech Computer Science"
    );
    await expect(page.getByText("React", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Profile Visibility")).toHaveValue("private");
    await expect(
      page.getByLabel(/Allow verified industry teams to view my email/i)
    ).toBeChecked();
    await expect(
      page.getByLabel(/Restrict resume downloads strictly to employers/i)
    ).not.toBeChecked();

    // Spoofed .exe renamed to .pdf must fail server magic-byte check
    allowExpected400Error = true;
    await page.locator("#resume-file-input").setInputFiles({
      name: "spoofed.pdf",
      mimeType: "application/pdf",
      buffer: SPOOFED_EXE_BUFFER,
    });
    await expect(page.getByRole("alert").first()).toContainText(
      /Invalid resume file type/i
    );
    allowExpected400Error = false;

    // Valid PDF upload succeeds and reaches 100% profile readiness
    await page.locator("#resume-file-input").setInputFiles({
      name: "aarav_resume.pdf",
      mimeType: "application/pdf",
      buffer: VALID_PDF_BUFFER,
    });
    await expect(page.getByText("aarav_resume.pdf", { exact: true })).toBeVisible();
    await expect(page.getByText("100%", { exact: true })).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "student-profile-desktop.png"),
      fullPage: true,
    });
    await assertNoHorizontalOverflow(page);

    // 4. Opportunity Explorer: search, empty state, filter, save, desktop split + mobile detail, apply
    await page.getByRole("link", { name: "Opportunities" }).first().click();
    await page.waitForURL("**/student/opportunities");
    await expect(page.getByText("Opportunity Explorer")).toBeVisible();
    await expect(page.getByText("Frontend Engineering Intern").first()).toBeVisible();
    await expect(page.getByText("Legacy Expired Role")).not.toBeVisible();

    // Unchecking "Open deadlines only" reveals expired opportunity
    await page.getByLabel("Open deadlines only").uncheck();
    await expect(page.getByText("Legacy Expired Role").first()).toBeVisible();
    await page.getByLabel("Open deadlines only").check();
    await expect(page.getByText("Legacy Expired Role")).not.toBeVisible();

    // Empty search state + Clear filters
    await page.getByLabel("Search roles").fill("NoSuchRoleXYZ999");
    await expect(page.getByText("No matching opportunities found")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByText("Frontend Engineering Intern").first()).toBeVisible();

    // Filter to Frontend Engineering Intern & save bookmark in desktop split view
    await page.getByLabel("Search roles").fill("Frontend Engineering");
    await expect(
      page.getByRole("heading", { name: "Frontend Engineering Intern" }).first()
    ).toBeVisible();

    await page.getByRole("button", { name: /^Save$/i }).first().click();
    await expect(page.getByRole("button", { name: /^Saved$/i }).first()).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "student-explorer-desktop.png"),
      fullPage: true,
    });
    await assertNoHorizontalOverflow(page);

    // Mobile 360px inspection & drill-down to standalone detail page
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(100);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "student-explorer-mobile-360.png"),
      fullPage: true,
    });

    await page
      .locator("button")
      .filter({ hasText: "Frontend Engineering Intern" })
      .first()
      .click();
    await page.waitForURL(`**/student/opportunities/${openOppId}`);
    await expect(page.getByText("Opportunity Specification")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Apply via Dialog
    await page.getByRole("button", { name: /Apply now/i }).click();
    await page
      .getByLabel(/Cover Note/i)
      .fill("Excited to build accessible frontend components.");
    await page.getByRole("button", { name: /Submit application/i }).click();
    await expect(page.getByText("Application submitted")).toBeVisible();
    await expect(page.getByRole("link", { name: "View application" })).toBeVisible();

    // Verify expired opportunity shows Closed state when opened directly
    await page.goto(`/student/opportunities/${expiredOppId}`);
    await expect(page.getByText("Applications closed")).toBeVisible();
    await expect(page.getByRole("button", { name: "Closed" })).toBeDisabled();

    // 5. Saved Opportunities
    await page.getByRole("link", { name: "Saved" }).first().click();
    await page.waitForURL("**/student/saved");
    await expect(page.getByText("Frontend Engineering Intern")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 6. My Applications & Withdraw via ConfirmDialog
    await page.getByRole("link", { name: "Applications" }).first().click();
    await page.waitForURL("**/student/applications");
    await expect(page.getByText("Frontend Engineering Intern").first()).toBeVisible();
    await expect(
      page.locator("table").getByText("Submitted", { exact: true })
    ).toBeVisible();

    await page.getByRole("button", { name: /^Withdraw$/i }).click();
    await expect(page.getByText("Withdraw application?")).toBeVisible();
    await page.getByRole("button", { name: "Withdraw application" }).click();
    await expect(page.getByText("Application withdrawn")).toBeVisible();
    await expect(
      page.locator("table").getByText("Withdrawn", { exact: true })
    ).toBeVisible();

    await page.reload();
    await expect(
      page.locator("table").getByText("Withdrawn", { exact: true })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 7. Return to Dashboard & verify real counts + recent applications
    await page.getByRole("link", { name: "Dashboard" }).first().click();
    await page.waitForURL("**/dashboard");
    await expect(page.getByText("Frontend Engineering Intern").first()).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(unexpectedConsoleErrors).toEqual([]);
  });
});
