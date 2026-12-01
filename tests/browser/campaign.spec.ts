import { test, expect } from "@playwright/test";

test("the campaign video embeds immediately with autoplay disabled", async ({ page }) => {
  const url = "https://www.youtube-nocookie.com/embed/ThRdw44lATc?autoplay=0&playsinline=1&hl=hu";
  await page.route(url, route =>
    route.fulfill({ contentType: "text/html", body: "<title>Video fixture</title>" }),
  );

  const request = page.waitForRequest(url);
  await page.goto("/");
  await request;

  const video = page.locator('.hero iframe[title="Ébredj fel – dalszövegvideó"]');
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute("src", url);
  await expect(page.locator("iframe.youtube-frame")).toHaveCount(1);
});
