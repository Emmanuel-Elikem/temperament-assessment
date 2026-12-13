import { expect, test } from "@playwright/test"

async function answerCurrent(page: import("@playwright/test").Page) {
  const peek = page.getByTestId("peek-continue")
  if (await peek.isVisible()) {
    const before = await page.getByTestId("question").getAttribute("data-question-id")
    await peek.click()
    await expect(page.getByTestId("question")).not.toHaveAttribute("data-question-id", before ?? "")
    return
  }

  const before = await page.getByTestId("question").getAttribute("data-question-id")
  const isMulti = (await page.getByTestId("question").getAttribute("data-multi-select")) === "true"
  const slider = page.getByTestId("slider")
  if (await slider.isVisible()) {
    await slider.fill("72")
    await page.getByTestId("next-question").click()
  } else if (await page.getByTestId("tap-2").isVisible()) {
    await page.getByTestId("tap-2").click()
  } else if (isMulti) {
    await page.locator("[data-testid^='choice-']").first().click()
    await page.locator("[data-testid^='choice-']").nth(1).click()
    await page.getByTestId("next-question").click()
  } else {
    await page.locator("[data-testid^='choice-']").first().click()
  }

  await expect(
    page.getByTestId("peek-continue").or(page.getByTestId("calculating")).or(page.locator(`[data-testid="question"][data-question-id]:not([data-question-id="${before}"])`)),
  ).toBeVisible()
}

test("a leader can pause, resume, finish, and the pastor can see them", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Why do you lead the way you do?" })).toBeVisible()
  await page.getByTestId("first-name").fill("Kojo")
  await page.getByTestId("last-name").fill("Boateng")
  await page.getByTestId("start-test").click()
  await expect(page.getByTestId("question")).toBeVisible()

  for (let step = 0; step < 4; step += 1) await answerCurrent(page)

  await page.goto("/")
  await page.getByTestId("first-name").fill("Kojo")
  const match = page.locator("[data-testid^='match-']").first()
  await expect(match).toBeVisible()
  await match.click()
  await expect(page.getByTestId("question")).toBeVisible()

  for (let step = 0; step < 40; step += 1) {
    if (page.url().includes("/result/")) break
    if (await page.getByTestId("result-hero").isVisible().catch(() => false)) break
    if (await page.getByTestId("calculating").isVisible().catch(() => false)) {
      await page.waitForURL(/\/result\//)
      break
    }
    await answerCurrent(page)
  }

  await expect(page.getByTestId("result-hero")).toBeVisible()
  await expect(page.getByText("Kojo Boateng")).toBeVisible()
  const download = page.waitForEvent("download")
  await page.getByTestId("download-pdf").click()
  expect((await download).suggestedFilename()).toContain(".pdf")

  await page.goto("/admin")
  await page.getByTestId("admin-passcode").fill(process.env.E2E_ADMIN_PASSWORD ?? "")
  await page.getByTestId("admin-login").click()
  await expect(page.getByText("Kojo Boateng").first()).toBeVisible()
  await expect(page.getByText("Finished").first()).toBeVisible()
})
