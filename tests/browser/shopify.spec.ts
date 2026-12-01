import { test, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";

// These tests check our integration wiring. Live Shopify checkout remains a launch check.
test("Shopify loads on the shop page and the cart uses the selected variant", async ({ page }) => {
  const external: string[] = [];
  const catalogCursors: (string | null)[] = [];
  await page.route(/^https:\/\//, async route => {
    external.push(route.request().url());
    if (route.request().url() === "https://cdn.shopify.com/storefront/web-components.js") {
      return route.fulfill({ path: fileURLToPath(new URL("./fixtures/shopify.js", import.meta.url)), contentType: "application/javascript" });
    }
    if (route.request().url() === "https://kz01mb-tv.myshopify.com/api/2026-10/graphql.json") {
      const { variables: { after } } = route.request().postDataJSON();
      catalogCursors.push(after);
      const products = after === null
        ? { nodes: [{ handle: "unisex-djen-tee" }], pageInfo: { hasNextPage: true, endCursor: "tee-page" } }
        : { nodes: [{ handle: "trucker-cap" }], pageInfo: { hasNextPage: false, endCursor: "cap-page" } };
      return route.fulfill({ json: { data: { products } } });
    }
    if (route.request().url() === "https://djentries-test.myshopify.com/checkouts/test") {
      return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Test checkout</title><h1>Test checkout intercepted - no payment</h1>" });
    }
    await route.abort();
  });
  await page.goto("/adatvedelem");
  expect(external).toEqual([]);
  await expect(page.locator("shopify-store")).toHaveCount(0);
  await page.goto("/shop");
  const tee = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Teszt póló", exact: true }) });
  const cap = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Teszt sapka", exact: true }) });
  await expect(tee).toBeVisible();
  await expect(cap).toBeVisible();
  await expect(page.getByRole("status")).toContainText("A készletet és az árakat");
  await expect(page.locator("shopify-store")).toHaveAttribute("store-domain", "https://kz01mb-tv.myshopify.com");
  await expect(page.locator("shopify-context")).toHaveCount(2);
  expect(catalogCursors).toEqual([null, "tee-page"]);
  await expect(page.locator("shopify-store")).toHaveAttribute("country", "HU");
  await expect(tee.getByRole("img", { name: "Termékfotó" })).toBeVisible();
  await expect(cap.getByRole("img", { name: "Termékfotó" })).toBeVisible();
  await expect(tee.getByText("Helyi pólóleírás")).toBeHidden();
  await cap.getByRole("button", { name: "Részletek" }).click();
  const capDetails = page.getByRole("dialog", { name: "Teszt sapka" });
  await expect(capDetails.getByText("Helyi sapkaleírás")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(capDetails).toBeHidden();
  await expect(cap.getByRole("button", { name: "Részletek" })).toBeFocused();
  await page.getByRole("button", { name: "Kosár megnyitása", exact: true }).click();
  const cart = page.getByRole("dialog", { name: "Kosár", exact: true });
  await expect(page.locator("shopify-cart").getByText("A kosarad még üres.", { exact: true })).toBeVisible();
  await cart.getByRole("button", { name: "Bezárás", exact: true }).click();
  await tee.getByRole("button", { name: "Részletek" }).click();
  const teeDetails = page.getByRole("dialog", { name: "Teszt póló" });
  const description = teeDetails.locator(".shop-product-description");
  await expect(description.locator("p > strong")).toHaveText("Helyi pólóleírás");
  await expect(description.locator("p > br")).toHaveCount(1);
  await expect(description.getByRole("listitem")).toHaveText("Pamut");
  await expect(description.getByRole("list")).toHaveCSS("list-style-type", "disc");
  await expect(description.getByRole("link", { name: "Mérettáblázat" })).toHaveAttribute("href", "#meret");
  const sizes = teeDetails.getByRole("combobox", { name: "Méret" });
  await sizes.selectOption("XL");
  await expect(teeDetails.getByRole("button", { name: "Elfogyott", exact: true })).toBeDisabled();
  for (const size of ["L", "M"]) {
    await sizes.selectOption(size);
    await teeDetails.getByRole("button", { name: "Kosárba", exact: true }).click();
    await expect(cart).toBeVisible();
    await expect(cart.getByRole("spinbutton", { name: `${size} mennyiség`, exact: true })).toHaveValue("1");
    await cart.getByRole("button", { name: "Bezárás", exact: true }).click();
  }
  await teeDetails.getByRole("button", { name: "Bezárás", exact: true }).click();
  await page.getByRole("button", { name: "Kosár megnyitása", exact: true }).click();
  await cart.getByRole("spinbutton", { name: "L mennyiség", exact: true }).fill("2");
  await cart.getByRole("spinbutton", { name: "L mennyiség", exact: true }).press("Tab");
  await cart.getByRole("button", { name: "Bezárás", exact: true }).click();
  await tee.getByRole("button", { name: "Részletek" }).click();
  await sizes.selectOption("L");
  await teeDetails.getByRole("button", { name: "Bezárás", exact: true }).click();
  await expect(tee.locator(".shop-product-variant")).toHaveText("L");
  await tee.getByRole("button", { name: "Kosárba", exact: true }).click();
  await expect(cart.getByRole("spinbutton", { name: "L mennyiség", exact: true })).toHaveValue("3");
  await expect(cart.getByRole("spinbutton")).toHaveCount(2);
  await cart.getByRole("button", { name: "Bezárás", exact: true }).click();
  await cap.getByRole("button", { name: "Kosárba", exact: true }).click();
  await expect(cart.getByRole("spinbutton", { name: "Egy méret mennyiség", exact: true })).toHaveValue("1");
  await expect(cart.getByRole("spinbutton")).toHaveCount(3);
  const checkout = cart.getByRole("link", { name: "Tovább a fizetéshez" });
  await expect(checkout).toHaveAttribute("href", "https://djentries-test.myshopify.com/checkouts/test");
  await checkout.click();
  await expect(page.getByRole("heading")).toHaveText("Test checkout intercepted - no payment");
});
