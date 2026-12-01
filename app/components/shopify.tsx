import { useEffect, useRef, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { band, type ShopifyConfig } from "../content";
import { safeExternalUrl } from "../lib/utils";

const escape = (text: string) => text.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
type CartElement = HTMLElement & { addLine: (event: Event) => CartElement; showModal: () => void };
export function validShop(config: ShopifyConfig) { return /^https:\/\/[a-z0-9][a-z0-9-]*\.myshopify\.com\/?$/.test(config.domain); }

const catalogQuery = `
  query ShopCatalog($after: String, $country: CountryCode!, $language: LanguageCode!)
  @inContext(country: $country, language: $language) {
    products(first: 100, after: $after) {
      nodes { handle }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

type CatalogPage = {
  nodes: { handle: string }[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
};

async function loadProductHandles(config: ShopifyConfig, signal: AbortSignal) {
  const handles = new Set<string>();
  const endpoint = new URL("/api/2026-10/graphql.json", config.domain);
  const headers = new Headers({ "Content-Type": "application/json" });
  if (config.publicAccessToken) {
    headers.set("X-Shopify-Storefront-Access-Token", config.publicAccessToken);
  }

  let after: string | null = null;
  do {
    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        query: catalogQuery,
        variables: { after, country: config.country, language: config.language },
      }),
      signal,
    });
    if (!response.ok) throw new Error("Shopify catalog request failed");
    const result: { data?: { products: CatalogPage }; errors?: unknown[] } = await response.json();
    if (result.errors?.length || !result.data?.products) {
      throw new Error("Shopify catalog response is missing product data");
    }
    const { nodes, pageInfo } = result.data.products;
    for (const { handle } of nodes) handles.add(handle);
    if (!pageInfo.hasNextPage) break;
    if (!pageInfo.endCursor || pageInfo.endCursor === after) {
      throw new Error("Shopify catalog did not advance to the next page");
    }
    after = pageInfo.endCursor;
  } while (after);

  return [...handles];
}

const addToCartButton = `
  <button type="button" class="button button-primary" data-cart-add
    shopify-attr--disabled="!product.selectedOrFirstAvailableVariant.availableForSale">
    <span shopify-attr--hidden="!product.selectedOrFirstAvailableVariant.availableForSale">Kosárba</span>
    <span shopify-attr--hidden="product.selectedOrFirstAvailableVariant.availableForSale">Elfogyott</span>
  </button>
`;

function productCard(handle: string, index: number) {
  const titleId = `shop-product-title-${index}`;
  const dialogId = `shop-product-details-${index}`;
  return `
    <shopify-context type="product" handle="${escape(handle)}">
      <template>
        <article class="shop-product">
          <div class="shop-product-image">
            <shopify-media query="product.selectedOrFirstAvailableVariant.image" width="600" height="600"></shopify-media>
          </div>
          <h2><shopify-data query="product.title"></shopify-data></h2>
          <div class="shop-product-meta">
            <shopify-money class="shop-product-price" query="product.selectedOrFirstAvailableVariant.price"></shopify-money>
            <shopify-data class="shop-product-variant" query="product.selectedOrFirstAvailableVariant.title"
              shopify-attr--data-variant-title="product.selectedOrFirstAvailableVariant.title"></shopify-data>
          </div>
          <div class="shop-product-actions">
            ${addToCartButton}
            <button type="button" class="button button-outline" data-details-open
              aria-haspopup="dialog" aria-controls="${dialogId}">Részletek</button>
          </div>
          <dialog id="${dialogId}" class="shop-product-details" aria-labelledby="${titleId}">
            <form method="dialog" class="shop-details-close">
              <button type="submit" class="button button-outline">Bezárás</button>
            </form>
            <div class="shop-details-layout">
              <div class="shop-product-image">
                <shopify-media query="product.selectedOrFirstAvailableVariant.image" width="800" height="800"></shopify-media>
              </div>
              <div class="shop-details-copy">
                <h2 id="${titleId}"><shopify-data query="product.title"></shopify-data></h2>
                <shopify-money class="shop-product-price" query="product.selectedOrFirstAvailableVariant.price"></shopify-money>
                <shopify-variant-selector></shopify-variant-selector>
                ${addToCartButton}
                <div class="shop-product-description"><shopify-data query="product.descriptionHtml"></shopify-data></div>
              </div>
            </div>
          </dialog>
        </article>
      </template>
      <div class="shop-product-skeleton" shopify-loading-placeholder aria-hidden="true">
        <div class="shop-product-image"></div><span></span><span></span>
      </div>
    </shopify-context>
  `;
}

function Store({ config }: { config: ShopifyConfig }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState("loading");
  useEffect(() => {
    const el = host.current!;
    if (!validShop(config)) { setState("error"); return; }
    const controller = new AbortController();
    let script: HTMLScriptElement | null = null;
    let productCount = 0;
    const timeout = setTimeout(() => {
      controller.abort();
      setState("error");
    }, 20000);

    function fail() {
      if (controller.signal.aborted) return;
      clearTimeout(timeout);
      setState("error");
    }

    async function render() {
      if (controller.signal.aborted) return;
      try {
        const handles = await loadProductHandles(config, controller.signal);
        if (controller.signal.aborted) return;
        productCount = handles.length;
        if (!productCount) {
          clearTimeout(timeout);
          setState("empty");
          return;
        }
        el.innerHTML = `
          <shopify-store
            store-domain="${escape(config.domain)}"
            public-access-token="${escape(config.publicAccessToken)}"
            country="${escape(config.country)}"
            language="${escape(config.language)}"
          ></shopify-store>
          <button type="button" class="button button-outline" data-cart-open>Kosár megnyitása</button>
          <div class="shop-products">${handles.map(productCard).join("")}</div>
          <shopify-cart id="djentries-cart">
            <span slot="header">Kosár</span>
            <span slot="checkout-button">Tovább a fizetéshez</span>
            <span slot="empty">A kosarad még üres.</span>
          </shopify-cart>
        `;
      } catch {
        fail();
      }
    }
    function dataLoaded(event: Event) {
      const { errors } = (event as CustomEvent).detail ?? {};
      if (errors) fail();
    }
    function rendered() {
      const products = el.querySelectorAll(".shop-product");
      if (productCount && products.length === productCount) { setState("ready"); clearTimeout(timeout); }
    }
    function click(event: Event) {
      const target = event.target as Element;
      if (target.closest("[data-details-open]")) {
        target.closest(".shop-product")?.querySelector("dialog")?.showModal();
        return;
      }
      const cart = el.querySelector<CartElement>("shopify-cart");
      if (!cart) return;
      try {
        if (target.closest("[data-cart-add]")) cart.addLine(event).showModal();
        if (target.closest("[data-cart-open]")) cart.showModal();
      } catch { setState("error"); }
    }
    el.addEventListener("shopify-render", rendered);
    el.addEventListener("data-loaded", dataLoaded, true);
    el.addEventListener("click", click);
    const observer = new MutationObserver(rendered);
    observer.observe(el, { subtree: true, childList: true });
    if (customElements.get("shopify-store")) render();
    else {
      script = document.createElement("script");
      script.src = "https://cdn.shopify.com/storefront/web-components.js";
      script.onload = render;
      script.onerror = fail;
      document.head.appendChild(script);
    }
    return () => { controller.abort(); clearTimeout(timeout); script?.remove(); observer.disconnect(); el.removeEventListener("shopify-render", rendered); el.removeEventListener("data-loaded", dataLoaded, true); el.removeEventListener("click", click); el.replaceChildren(); };
  }, [config]);
  return <><p className="small muted" role="status">{state === "loading" ? "Kínálat betöltése…" : state === "error" ? "A kínálat egy része nem érhető el. Próbáld újra később, vagy nyisd meg a Shopify-áruházat." : state === "empty" ? "Jelenleg nincs termék a webshopban." : "A készletet és az árakat a Shopify szolgáltatja."}</p><div ref={host} />{state === "error" && validShop(config) && <a className="text-link" href={config.domain} target="_blank" rel="noopener noreferrer">Shopify-áruház megnyitása ↗</a>}<p className="small muted mt-6">A fizetés a Shopify biztonságos pénztárában történik.</p><div className="social-links">{config.policies.filter(p => safeExternalUrl(p.url)).map(p => <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer">{p.label} ↗</a>)}</div></>;
}
export function Shopify() {
  if (!band.shopify) return <div className="shop-pending"><ShoppingBag size={23} /><div><h3>A webshop hamarosan megnyílik!</h3><p>A termékek a Shopify-áruház csatlakoztatása után lesznek rendelhetők.</p></div></div>;
  return <Store config={band.shopify} />;
}
