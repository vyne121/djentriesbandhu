// Test double for the Web Components boundary, not Shopify inventory or payment verification.
class TestStore extends HTMLElement {}
class TestContext extends HTMLElement {
  connectedCallback() {
    queueMicrotask(() => {
      const template = this.querySelector('template');
      if (!template) return;
      const handle = this.getAttribute('handle');
      if (this.getAttribute('type') !== 'product' || !['unisex-djen-tee', 'trucker-cap'].includes(handle)) throw new Error('Unexpected product context');
      const isCap = handle === 'trucker-cap';
      this.append(template.content.cloneNode(true));
      this.querySelector('[shopify-loading-placeholder]')?.remove();
      for (const title of this.querySelectorAll('shopify-data[query="product.title"]')) {
        title.textContent = isCap ? 'Teszt sapka' : 'Teszt póló';
      }
      this.querySelector('shopify-data[query="product.descriptionHtml"]').innerHTML = isCap
        ? '<p>Helyi sapkaleírás</p>'
        : '<p><strong>Helyi pólóleírás</strong><br>Második sor.</p><ul><li>Pamut</li></ul><p><a href="#meret">Mérettáblázat</a></p>';
      for (const money of this.querySelectorAll('shopify-money')) money.textContent = '6 000 Ft';
      for (const media of this.querySelectorAll('shopify-media')) {
        media.innerHTML = '<img src="/favicon.svg" alt="Termékfotó">';
      }
      this.selected = isCap ? 'Egy méret' : 'M';
      this.color = "White";
      for (const selector of this.querySelectorAll('shopify-variant-selector')) {
        const root = selector.attachShadow({ mode: "open" });
        if (isCap) continue;
        root.innerHTML = `
          <div>
            <span part="label">Size</span>
            <div role="radiogroup" aria-label="Size">
              ${["M", "L", "XL", "S"].map(size => `
                <input type="radio" name="option-Size" id="size-${size}" value="${size}">
                <label for="size-${size}" part="radio ${size === "XL" ? "radio-disabled" : ""}">${size}</label>
              `).join("")}
            </div>
          </div>
          <span part="label">Color: <span part="color-swatch-label">White</span></span>
          <select aria-label="Color" name="color">
            <option value="White">White</option><option value="Sand">Sand</option>
          </select>`;
        root.addEventListener("change", event => {
          if (event.target.name === "option-Size") this.selected = event.target.value;
          if (event.target.name === "color") this.color = event.target.value;
          this.update();
        });
      }
      this.update();
      this.dispatchEvent(new CustomEvent('data-loaded', { detail: { data: {} } }));
      this.dispatchEvent(new CustomEvent('shopify-render', { bubbles: true, composed: true }));
    });
  }
  update() {
    const available = this.selected !== 'XL';
    for (const selector of this.querySelectorAll("shopify-variant-selector")) {
      const color = selector.shadowRoot.querySelector('[name="color"]');
      for (const size of selector.shadowRoot.querySelectorAll('[name="option-Size"]')) {
        size.toggleAttribute("checked", size.value === this.selected);
        size.checked = size.value === this.selected;
      }
      if (color) {
        color.value = this.color;
        selector.shadowRoot.querySelector('[part="color-swatch-label"]').textContent = this.color;
      }
    }
    for (const node of this.querySelectorAll('[shopify-attr--disabled]')) {
      if (node.getAttribute('shopify-attr--disabled') !== '!product.selectedOrFirstAvailableVariant.availableForSale') throw new Error('Unexpected availability binding');
      node.disabled = !available;
    }
    for (const node of this.querySelectorAll('[shopify-attr--hidden]')) {
      const query = node.getAttribute('shopify-attr--hidden');
      if (!['product.selectedOrFirstAvailableVariant.availableForSale', '!product.selectedOrFirstAvailableVariant.availableForSale'].includes(query)) throw new Error('Unexpected visibility binding');
      node.hidden = query.startsWith('!') ? !available : available;
    }
  }
}
class TestCart extends HTMLElement {
  connectedCallback() {
    this.lines = new Map();
    this.attachShadow({ mode: 'open' }).innerHTML = '<dialog aria-label="Kosár"><h2><slot name="header"></slot></h2><div id="lines"></div><p id="empty"><slot name="empty"></slot></p><a href="https://djentries-test.myshopify.com/checkouts/test"><slot name="checkout-button"></slot></a><button id="close">Bezárás</button></dialog>';
    this.shadowRoot.querySelector('#close').onclick = () => this.shadowRoot.querySelector('dialog').close();
  }
  addLine(event) {
    const context = event.target.closest('shopify-context');
    if (!context || context.selected === 'XL') throw new Error('Unavailable variant');
    const size = context.selected;
    this.lines.set(size, (this.lines.get(size) || 0) + 1);
    this.renderLines();
    return this;
  }
  renderLines() {
    this.shadowRoot.querySelector('#empty').hidden = this.lines.size > 0;
    const list = this.shadowRoot.querySelector('#lines');
    list.replaceChildren();
    for (const [size, quantity] of this.lines) {
      const row = document.createElement('label');
      row.textContent = `${size === 'Egy méret' ? 'Teszt sapka' : 'Teszt póló'} / ${size}`;
      const input = document.createElement('input');
      input.type = 'number'; input.min = '1'; input.value = quantity;
      input.setAttribute('aria-label', `${size} mennyiség`);
      input.onchange = () => { this.lines.set(size, Number(input.value)); };
      row.append(input); list.append(row);
    }
  }
  showModal() { this.shadowRoot.querySelector('dialog').showModal(); return this; }
}
customElements.define('shopify-store', TestStore);
customElements.define('shopify-context', TestContext);
customElements.define('shopify-cart', TestCart);
