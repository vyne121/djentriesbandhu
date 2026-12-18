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

const cartIcon = `<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l3 4v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7z"/><path d="M3 7h18m-5 4a4 4 0 0 1-8 0"/></svg>`;
const detailsIcon = `<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/></svg>`;

const addToCartButton = `
  <button type="button" class="button button-primary" data-cart-add
    shopify-attr--disabled="!product.selectedOrFirstAvailableVariant.availableForSale">
    ${cartIcon}
    <span shopify-attr--hidden="!product.selectedOrFirstAvailableVariant.availableForSale">Kosárba</span>
    <span shopify-attr--hidden="product.selectedOrFirstAvailableVariant.availableForSale">Elfogyott</span>
  </button>
`;

const optionLabels: Record<string, string> = {
  size: "Méret",
  color: "Szín",
  colour: "Szín",
  "sport grey": "Sportszürke",
  sand: "Homokszín",
  natural: "Natúr",
  ash: "Hamvas szürke",
  white: "Fehér",
  "graphite heather": "Melírozott grafitszürke",
  burgundy: "Bordó",
  "light avio blue": "Világos acélkék",
  "mustard yellow": "Mustársárga",
  "light grey": "Világosszürke",
  "leaf green": "Levélzöld",
  "oxford navy": "Oxford tengerészkék",
  navy: "Tengerészkék",
  "dark heather": "Sötét melírozott szürke",
  royal: "Királykék",
  black: "Fekete",
};

function translateOption(text: string) {
  const availableText = text.replace(/\(Not available\)/gi, "(Nem elérhető)");
  return availableText.replace(/^([\s]*)([^:()]+?)(?=\s*(?::|\(|$))/, (match, spaces, name: string) => {
    const key = name.toLowerCase();
    return Object.hasOwn(optionLabels, key) ? spaces + optionLabels[key] : match;
  });
}

const sizeOption = ':is([name="option-Size" i], [name="option-Méret" i])';
const sizeRadio = `input[type="radio"]${sizeOption}`;

function updateSizeDropdown(root: ShadowRoot) {
  const dropdown = root.host.parentElement?.querySelector<HTMLSelectElement>("[data-size-dropdown]");
  const radios = Array.from(root.querySelectorAll<HTMLInputElement>(sizeRadio));
  const label = dropdown?.closest("label");
  if (!dropdown || !label) return;
  label.hidden = !radios.length;
  if (!radios.length) return;

  // Keep Shopify’s radios as the source of truth for variant selection.
  const group = radios[0].closest<HTMLElement>('[role="radiogroup"]')?.parentElement;
  if (group && group.style.display !== "none") group.style.display = "none";

  const small = radios.findIndex(radio => radio.value === "S");
  if (small > 0) radios.unshift(...radios.splice(small, 1));
  const options = radios.map(radio => {
    const unavailable = radio.labels?.[0]?.getAttribute("part")?.split(" ").includes("radio-disabled");
    return { value: radio.value, text: unavailable ? `${radio.value} (Nem elérhető)` : radio.value };
  });
  if (options.length !== dropdown.length || options.some(
    ({ value, text }, index) => dropdown.options[index].value !== value || dropdown.options[index].text !== text,
  )) {
    dropdown.replaceChildren(...options.map(({ value, text }) => new Option(text, value)));
  }
  dropdown.value = radios.find(radio => radio.checked)?.value ?? "";
}

function localizeVariantSelector(root: ShadowRoot) {
  const small = root.querySelector(`select${sizeOption} option[value="S"]`);
  if (small?.parentElement && small.parentElement.firstElementChild !== small) {
    small.parentElement.prepend(small);
  }
  updateSizeDropdown(root);

  // Shopify exposes styling parts but uses catalog text for the labels.
  for (const element of root.querySelectorAll('[part~="label"], [part~="radio"], [part~="color-swatch-label"], option')) {
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent) continue;
      const label = translateOption(node.textContent);
      if (label !== node.textContent) node.textContent = label;
    }
  }
  for (const element of root.querySelectorAll("[aria-label]")) {
    const original = element.getAttribute("aria-label")!;
    const label = translateOption(original);
    if (label !== original) element.setAttribute("aria-label", label);
  }
}

const variantControls = `
  <shopify-variant-selector></shopify-variant-selector>
  <label class="shop-size-field" hidden>
    <span>Méret</span>
    <select data-size-dropdown></select>
  </label>
`;

function productCard(handle: string, index: number) {
  const detailsId = `shop-product-details-${index}`;
  return `
    <shopify-context type="product" handle="${escape(handle)}">
      <template>
        <article class="shop-product">
          <div class="shop-product-image">
            <shopify-media query="product.selectedOrFirstAvailableVariant.image" width="600" height="600"></shopify-media>
          </div>
          <h2><shopify-data query="product.title"></shopify-data></h2>
          <shopify-money class="shop-product-price" query="product.selectedOrFirstAvailableVariant.price"></shopify-money>
          <div class="shop-product-actions">
            ${variantControls}
            <div class="shop-product-button-row">
              ${addToCartButton}
              <button type="button" class="button button-outline" data-details-open
                aria-haspopup="dialog" aria-controls="${detailsId}">
                ${detailsIcon}
                <span>Részletek</span>
              </button>
            </div>
          </div>
          <dialog id="${detailsId}" class="shop-product-details" aria-labelledby="${detailsId}-title">
            <form method="dialog" class="shop-details-close">
              <button type="submit" class="button button-outline">Bezárás</button>
            </form>
            <div class="shop-details-layout">
              <div class="shop-product-image">
                <shopify-media query="product.selectedOrFirstAvailableVariant.image" width="800" height="800"></shopify-media>
              </div>
              <div class="shop-details-copy">
                <h2 id="${detailsId}-title"><shopify-data query="product.title"></shopify-data></h2>
                <shopify-money class="shop-product-price" query="product.selectedOrFirstAvailableVariant.price"></shopify-money>
                <div class="shop-product-actions">
                  ${variantControls}
                  <div class="shop-product-button-row shop-product-button-row-single">
                    ${addToCartButton}
                  </div>
                </div>
                <div class="shop-product-description">
                  <shopify-data query="product.descriptionHtml"></shopify-data>
                </div>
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
    const localizedRoots = new WeakSet<ShadowRoot>();
    const optionObserver = new MutationObserver(records => {
      const roots = new Set(records.map(record => record.target.getRootNode()));
      for (const root of roots) {
        if (root instanceof ShadowRoot) localizeVariantSelector(root);
      }
    });
    function rendered() {
      for (const selector of el.querySelectorAll("shopify-variant-selector")) {
        const root = selector.shadowRoot;
        if (!root || localizedRoots.has(root)) continue;
        localizedRoots.add(root);
        localizeVariantSelector(root);
        optionObserver.observe(root, {
          subtree: true, childList: true, characterData: true,
          attributes: true, attributeFilter: ["aria-label", "checked", "part", "style"],
        });
      }
      const products = el.querySelectorAll(".shop-product");
      if (productCount && products.length === productCount) { setState("ready"); clearTimeout(timeout); }
    }
    function changeSize(event: Event) {
      const dropdown = event.target;
      if (!(dropdown instanceof HTMLSelectElement) || !dropdown.hasAttribute("data-size-dropdown")) return;
      const root = dropdown.closest(".shop-product-actions")?.querySelector("shopify-variant-selector")?.shadowRoot;
      const chosen = Array.from(root?.querySelectorAll<HTMLInputElement>(sizeRadio) ?? [])
        .find(radio => radio.value === dropdown.value);
      chosen?.click();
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
        if (target.closest("[data-cart-add]")) {
          cart.addLine(event);
          target.closest<HTMLDialogElement>("dialog.shop-product-details")?.close();
          cart.showModal();
        }
        if (target.closest("[data-cart-open]")) cart.showModal();
      } catch { setState("error"); }
    }
    el.addEventListener("shopify-render", rendered);
    el.addEventListener("data-loaded", dataLoaded, true);
    el.addEventListener("click", click);
    el.addEventListener("change", changeSize);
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
    return () => { controller.abort(); clearTimeout(timeout); script?.remove(); observer.disconnect(); optionObserver.disconnect(); el.removeEventListener("shopify-render", rendered); el.removeEventListener("data-loaded", dataLoaded, true); el.removeEventListener("click", click); el.removeEventListener("change", changeSize); el.replaceChildren(); };
  }, [config]);
  return <><p className="small muted" role="status">{state === "loading" ? "Kínálat betöltése…" : state === "error" ? "A kínálat egy része nem érhető el. Próbáld újra később, vagy nyisd meg a Shopify-áruházat." : state === "empty" ? "Jelenleg nincs termék a webshopban." : "A készletet és az árakat a Shopify szolgáltatja."}</p><div ref={host} />{state === "error" && validShop(config) && <a className="text-link" href={config.domain} target="_blank" rel="noopener noreferrer">Shopify-áruház megnyitása ↗</a>}<p className="small muted mt-6">A fizetés a Shopify biztonságos pénztárában történik.</p><div className="social-links">{config.policies.filter(p => safeExternalUrl(p.url)).map(p => <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer">{p.label} ↗</a>)}</div></>;
}
export function Shopify() {
  if (!band.shopify) return <div className="shop-pending"><ShoppingBag size={23} /><div><h3>A webshop hamarosan megnyílik!</h3><p>A termékek a Shopify-áruház csatlakoztatása után lesznek rendelhetők.</p></div></div>;
  return <Store config={band.shopify} />;
}
