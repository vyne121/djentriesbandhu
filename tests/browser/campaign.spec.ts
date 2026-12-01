import { test, expect } from "@playwright/test";

test("the campaign preview loads on demand and closes with focus restored", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => {
    if (request.url().endsWith("/media/ebredj-fel-preview.mp4")) requests.push(request.url());
  });

  await page.goto("/");
  expect(requests).toEqual([]);

  const trigger = page.getByRole("button", { name: "Videórészlet", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Ébredj fel" });
  const video = dialog.locator("video");

  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate((media: HTMLVideoElement) => media.duration)).toBeGreaterThan(10);
  expect(requests.length).toBeGreaterThan(0);
  expect(await video.evaluate((media: HTMLVideoElement) => media.paused)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(video).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
