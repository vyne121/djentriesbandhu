import { test, expect } from "@playwright/test";
test("all pages render without overflow or hydration errors", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of [
    "/",
    "/zene",
    "/koncertek",
    "/epk",
    "/shop",
    "/adatvedelem",
    "/missing-page",
  ]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    if (path === "/koncertek")
      await expect(page.locator(".page-heading .lead")).toHaveCount(0);
    if (path === "/zene") await expect(page.locator("h1")).toHaveText("Zene");
    await expect(page.locator("html")).toHaveAttribute("lang", "hu");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
  await page.goto("/");
  await expect(page.locator(".hero")).toHaveCount(1);
  await page
    .locator("img")
    .evaluateAll((images) =>
      images.forEach((image) => image.setAttribute("loading", "eager")),
    );
  await page.evaluate(() =>
    Promise.all(Array.from(document.images).map((image) => image.decode())),
  );
  for (const image of await page.locator("img").all())
    expect(
      await image.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
  await page.screenshot({
    path: info.outputPath("homepage.png"),
    fullPage: true,
  });
});
test("missing integrations are honest and no third-party content loads automatically", async ({
  page,
}) => {
  await page.route("**/app/content.ts*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace(/spotify: (?:null|"[^"]*")/g, "spotify: null")
      .replace(/spotifyArtist: (?:null|"[^"]*")/, "spotifyArtist: null");
    await route.fulfill({ response, body });
  });
  const external: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1") && /^https?:/.test(r.url()))
      external.push(r.url());
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Hallgass minket!", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Spotify");
  await page.getByRole("button", { name: "Bezárás", exact: true }).click();
  await page.goto("/epk");
  await expect(page.locator("a[download]")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Zenekari logó letöltése" }),
  ).toHaveAttribute("href", "/images/brand/djentries-wordmark.svg");
  await page.goto("/shop");
  await expect(
    page.getByText("A webshop hamarosan megnyílik!", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Kosárba", exact: true }),
  ).toHaveCount(0);
  expect(external).toEqual([]);
});
test("mobile navigation closes and restores focus", async ({ page }, info) => {
  test.skip((page.viewportSize()?.width ?? 1440) >= 768, "Mobile menu only");
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Menü megnyitása" });
  await trigger.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page
    .getByRole("navigation", { name: "Mobil navigáció" })
    .getByRole("link", { name: "Zene", exact: true })
    .click();
  await expect(page).toHaveURL(/\/zene$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("Bandsintown fails clearly after activation without claiming no events", async ({
  page,
}) => {
  await page.route("https://widgetv3.bandsintown.com/**", (route) =>
    route.abort(),
  );
  await page.goto("/koncertek");
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "Koncertek betöltése" }).click();
  await expect(page.locator(".events-embed").getByRole("status")).toContainText(
    "Ez nem jelenti azt, hogy nincs közelgő koncert",
  );
  await expect(
    page.getByRole("link", { name: "Djentries a Bandsintownon" }),
  ).toHaveAttribute("href", /bandsintown/);
  await page.getByRole("button", { name: "Újrapróbálom" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});
test("Shopify script failure keeps a real-store fallback", async ({ page }) => {
  await page.route("**/app/content.ts*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        "shopify: null",
        'shopify: {domain: "https://djentries-test.myshopify.com", publicAccessToken: "", productHandles: ["test-shirt"], country: "HU", language: "HU", policies: []}',
      ),
    });
  });
  await page.route("https://cdn.shopify.com/storefront/**", (route) =>
    route.abort(),
  );
  await page.goto("/shop");
  await page.getByRole("button", { name: "Shop betöltése" }).click();
  await expect(page.getByRole("status")).toContainText("nem érhető el");
  await expect(
    page.getByRole("link", { name: "Shopify-áruház megnyitása" }),
  ).toHaveAttribute("href", "https://djentries-test.myshopify.com");
});
test("one Spotify iframe persists across internal page navigation", async ({
  page,
}, info) => {
  await page.route("https://open.spotify.com/embed/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Spotify test fixture</title>Player",
    }),
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "Hallgass minket!", exact: true })
    .click();
  if ((page.viewportSize()?.width ?? 1440) < 768)
    await page.getByRole("button", { name: "Menü megnyitása" }).click();
  await page.getByRole("link", { name: "Zene", exact: true }).click();
  await expect(page.getByTestId("spotify-player")).toHaveCount(1);
  await page.evaluate(
    () =>
      ((
        document.querySelector('[data-testid="spotify-player"]') as HTMLElement
      ).dataset.instance = "persistent"),
  );
  await page.getByRole("link", { name: "Djentries főoldal" }).click();
  await expect(page.getByTestId("spotify-player")).toHaveAttribute(
    "data-instance",
    "persistent",
  );
  await page.getByRole("button", { name: "Lejátszó összecsukása" }).click();
  await expect(page.getByTestId("spotify-player")).toHaveCount(1);
  await page.getByRole("button", { name: "Lejátszó kibontása" }).click();
  await page
    .getByRole("button", { name: "Lejátszó bezárása és zene leállítása" })
    .click();
  await expect(page.getByTestId("spotify-player")).toHaveCount(0);
});
test("campaign artwork and the band’s catalog use their supplied assets", async ({
  page,
}) => {
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Video fixture</title>Video",
    }),
  );
  await page.goto("/");
  const hero = page.locator(".hero");
  await expect(hero.getByRole("heading", { name: "Ébredj fel" })).toBeVisible();
  await expect(hero.locator(".hero-image")).toHaveAttribute(
    "src",
    "/images/brand/ebredj-fel.webp",
  );
  const expectedArt =
    (page.viewportSize()?.width ?? 1440) < 768
      ? "ebredj-fel-mobile.webp"
      : "ebredj-fel.webp";
  await expect
    .poll(() =>
      hero
        .locator(".hero-image")
        .evaluate((image: HTMLImageElement) =>
          image.currentSrc.split("/").pop(),
        ),
    )
    .toBe(expectedArt);
  await expect(page.locator(".wordmark img")).toHaveAttribute(
    "src",
    "/images/brand/djentries-wordmark.svg",
  );
  const intro = page.getByRole("region", { name: "DJENTRIES" });
  await expect(intro.locator("img")).toHaveCount(0);
  await expect(intro.locator("video")).toHaveAttribute(
    "poster",
    "/media/zenekar-montazs.webp",
  );
  await expect(intro.getByRole("heading", { name: "DJENTRIES" })).toHaveCSS(
    "text-align",
    "left",
  );
  await expect(page.locator(".release-copy h2 img")).toHaveAttribute(
    "alt",
    "Ébredj fel",
  );
  await expect(page.locator(".record-art img")).toHaveCSS("filter", "none");
  await expect(page.locator(".record-art img")).toHaveAttribute(
    "src",
    "/images/brand/ebredj-fel-cover.webp",
  );
  await expect(page.locator(".footer-mascot")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Végtelen az éj - dalszövegvideó megnyitása" })
    .click();
  await expect(page.getByRole("dialog")).toContainText("dalszövegvideó");
  await expect(page.getByRole("dialog").locator("iframe")).toHaveAttribute(
    "src",
    "https://www.youtube-nocookie.com/embed/oPYge6KiqLw?autoplay=0",
  );
  await page.getByRole("button", { name: "Bezárás", exact: true }).click();
  await page.goto("/shop");
  await expect(page.locator(".merch-art img")).toHaveAttribute(
    "src",
    /brand\/mascot-shirt.svg/,
  );
  await expect(page.getByText("Látványterv", { exact: true })).toBeVisible();
});

test("EPK shows approved lineup and a visually quiet accessible member link", async ({
  page,
}) => {
  await page.goto("/epk");
  const facts = page.locator(".facts");
  for (const text of [
    "Rezes Ádám - Rezi - Ének, gitár",
    "Kiss Dániel - Gitár, vokál",
    "Kálozi Bence - Dobok",
    "Szabó Imre - Basszusgitár",
    "Budapest",
    "45-80 perc, igény szerint",
  ]) {
    await expect(facts).toContainText(text);
  }
  const link = facts.getByRole("link", {
    name: "Rezes Ádám - Rezi",
    exact: true,
  });
  await expect(link).toHaveAttribute("href", "https://iamrezi.com");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect(link).toHaveCSS("text-decoration-line", "none");
  await link.focus();
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("outline-style", "solid");
  await expect(link).toHaveCSS("outline-width", "2px");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("booking displays and copies the public contact email", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          sessionStorage.setItem("copied-booking-email", text);
        },
      },
    });
  });
  const email = "djentriesband@gmail.com";
  await page.goto("/epk");
  await expect(
    page.getByRole("link", { name: email, exact: true }),
  ).toHaveAttribute("href", `mailto:${email}`);
  await page
    .getByRole("button", { name: "E-mail-cím másolása", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "E-mail-cím másolva", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("copied-booking-email")),
  ).toBe(email);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
