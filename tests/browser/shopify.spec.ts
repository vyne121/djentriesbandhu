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
  for (const card of [tee, cap]) {
    await expect(card).toHaveCSS("background-color", "rgb(35, 35, 35)");
    await expect(card).toHaveCSS("border-top-width", "1px");
    await expect(card.getByRole("button", { name: "Kosárba", exact: true })).toBeVisible();
    const row = card.locator(".shop-product-button-row").first();
    await expect(row.locator('svg[aria-hidden="true"]')).toHaveCount(2);
    const layout = await row.evaluate(element => {
      const [cart, details] = element.querySelectorAll("button");
      return {
        sideBySide: cart.offsetTop === details.offsetTop && cart.offsetLeft < details.offsetLeft,
        labelsShown: [cart, details].every(button => {
          const label = button.querySelector("span:not([hidden])")!;
          return getComputedStyle(label).clipPath === "none" && label.getBoundingClientRect().width > 1;
        }),
        width: element.getBoundingClientRect().width,
        available: element.parentElement!.getBoundingClientRect().width,
      };
    });
    expect(layout.sideBySide).toBe(true);
    expect(layout.labelsShown).toBe(true);
    expect(layout.width).toBeCloseTo(layout.available);
  }
  await expect(cap.getByText("Helyi sapkaleírás")).toBeHidden();
  await page.getByRole("button", { name: "Kosár megnyitása", exact: true }).click();
  const cart = page.getByRole("dialog", { name: "Kosár", exact: true });
  await expect(page.locator("shopify-cart").getByText("A kosarad még üres.", { exact: true })).toBeVisible();
  await cart.getByRole("button", { name: "Bezárás", exact: true }).click();
  await expect(tee.getByText("Helyi pólóleírás")).toBeHidden();
  const sizes = tee.getByRole("combobox", { name: "Méret" });
  const colors = tee.getByRole("combobox", { name: "Szín" });
  await expect(colors.getByRole("option", { name: "Fehér" })).toHaveAttribute("value", "White");
  await expect(sizes.getByRole("option").first()).toHaveText("S");
  await sizes.selectOption("L");
  await colors.selectOption("Sand");
  await tee.getByRole("button", { name: "Részletek" }).click();
  const details = page.getByRole("dialog", { name: "Teszt póló" });
  const detailSizes = details.getByRole("combobox", { name: "Méret" });
  const detailColors = details.getByRole("combobox", { name: "Szín" });
  await expect(detailSizes.getByRole("option").first()).toHaveText("S");
  await expect(detailSizes).toHaveValue("L");
  await expect(detailColors).toHaveValue("Sand");
  await detailColors.selectOption("White");
  const description = details.locator(".shop-product-description");
  await expect(description.locator("p > strong")).toHaveText("Helyi pólóleírás");
  await expect(description.locator("p > br")).toHaveCount(1);
  await expect(description.getByRole("listitem")).toHaveText("Pamut");
  await expect(description.getByRole("list")).toHaveCSS("list-style-type", "disc");
  await expect(description.getByRole("link", { name: "Mérettáblázat" })).toHaveAttribute("href", "#meret");
  await detailSizes.selectOption("XL");
  await expect(details.getByRole("button", { name: "Elfogyott", exact: true })).toBeDisabled();
  await details.getByRole("button", { name: "Bezárás", exact: true }).click();
  await expect(colors).toHaveValue("White");
  await expect(sizes).toHaveValue("XL");
  await expect(tee.getByRole("button", { name: "Elfogyott", exact: true })).toBeDisabled();
  for (const size of ["L", "M"]) {
    await sizes.selectOption(size);
    await tee.getByRole("button", { name: "Kosárba", exact: true }).click();
    await expect(cart).toBeVisible();
    await expect(cart.getByRole("spinbutton", { name: `${size} mennyiség`, exact: true })).toHaveValue("1");
    await cart.getByRole("button", { name: "Bezárás", exact: true }).click();
  }
  await page.getByRole("button", { name: "Kosár megnyitása", exact: true }).click();
  await cart.getByRole("spinbutton", { name: "L mennyiség", exact: true }).fill("2");
  await cart.getByRole("spinbutton", { name: "L mennyiség", exact: true }).press("Tab");
  await cart.getByRole("button", { name: "Bezárás", exact: true }).click();
  await sizes.selectOption("L");
  await tee.getByRole("button", { name: "Részletek" }).click();
  await details.getByRole("button", { name: "Kosárba", exact: true }).click();
  await expect(details).toBeHidden();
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
