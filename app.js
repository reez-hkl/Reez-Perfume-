/* ============================================================
   Perfume — Application Logic & State Management
   Zero external dependencies, localStorage-persisted cart & orders
   ============================================================ */

(function () {
  'use strict';

  const STORAGE_KEY_CART = 'perfume_app_cart_v1';
  const STORAGE_KEY_ORDERS = 'perfume_app_orders_v1';
  const STORAGE_KEY_PROMO = 'perfume_app_promo_v1';

  const state = {
    family: 'All',
    search: '',
    sort: 'featured',
    cart: loadJSON(STORAGE_KEY_CART, []),
    orders: loadJSON(STORAGE_KEY_ORDERS, []),
    promoCode: loadJSON(STORAGE_KEY_PROMO, null),

    // Active product modal selection
    activeProductId: null,
    selectedSizeMl: 50,
    selectedQty: 1,
    engravingText: '',

    // Checkout state
    checkoutStep: 1,
    shippingMethodId: 'standard',
    shippingData: null,
    paymentMethod: 'card',
    selectedBank: null,
    selectedWallet: null,
    latestOrder: null
  };

  // ---------- Helpers ----------
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }

  function formatMoney(amount) {
    return '$' + Number(amount).toFixed(2);
  }

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getProduct(id) {
    return PERFUME_CATALOG.find((p) => p.id === id);
  }

  function getSizeOption(product, ml) {
    return product.sizes.find((s) => s.ml === Number(ml)) || product.sizes[1] || product.sizes[0];
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  function syncBodyScroll() {
    const hasOverlay =
      !document.getElementById('productModalOverlay').hidden ||
      !document.getElementById('cartDrawerOverlay').hidden ||
      !document.getElementById('checkoutOverlay').hidden ||
      !document.getElementById('ordersDrawerOverlay').hidden;
    document.body.classList.toggle('no-scroll', hasOverlay);
  }

  // ---------- Cart Calculations ----------
  function getCartCount() {
    return state.cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function getCartTotals() {
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const promo = state.promoCode ? PROMO_CODES[state.promoCode] : null;
    const discount = promo ? subtotal * (promo.percent / 100) : 0;
    const afterDiscount = Math.max(0, subtotal - discount);

    const method = SHIPPING_METHODS.find((m) => m.id === state.shippingMethodId) || SHIPPING_METHODS[0];
    const shipping =
      subtotal === 0
        ? 0
        : afterDiscount >= method.freeThreshold
        ? 0
        : method.cost;

    const tax = afterDiscount * TAX_RATE;
    const total = afterDiscount + shipping + tax;

    return { subtotal, discount, afterDiscount, shipping, tax, total, method, promo };
  }

  // ---------- Catalog Rendering ----------
  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();

    let list = PERFUME_CATALOG.filter((p) => {
      const matchesFamily = state.family === 'All' || p.family === state.family;
      if (!matchesFamily) return false;
      if (!query) return true;
      const haystack = [
        p.name,
        p.number,
        p.family,
        p.concentration,
        p.description,
        ...p.notes.top,
        ...p.notes.heart,
        ...p.notes.base
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    if (state.sort === 'price-asc') {
      list = [...list].sort((a, b) => a.sizes[0].price - b.sizes[0].price);
    } else if (state.sort === 'price-desc') {
      list = [...list].sort((a, b) => b.sizes[0].price - a.sizes[0].price);
    } else if (state.sort === 'name-asc') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }

  function renderCatalog() {
    const grid = document.getElementById('productGrid');
    const emptyState = document.getElementById('emptyState');
    const countEl = document.getElementById('resultsCount');
    const products = getFilteredProducts();

    countEl.textContent = products.length === 1 ? '1 fragrance' : `${products.length} fragrances`;

    if (products.length === 0) {
      grid.innerHTML = '';
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    grid.innerHTML = products
      .map((p) => {
        const startPrice = p.sizes[0].price;
        const notesLine = [p.notes.top[0], p.notes.heart[0], p.notes.base[0]].join(' · ');
        return `
          <article class="product-card" data-id="${escapeHTML(p.id)}">
            <div class="product-media" data-action="view" data-id="${escapeHTML(p.id)}" role="button" tabindex="0" aria-label="View ${escapeHTML(p.name)}">
              <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)} perfume bottle" class="product-img" loading="lazy" />
              ${p.badge ? `<span class="product-tag">${escapeHTML(p.badge)}</span>` : ''}
              <div class="product-quick-actions">
                <button type="button" class="quick-btn" data-action="quick-add" data-id="${escapeHTML(p.id)}">
                  Quick Add · 50ml
                </button>
                <button type="button" class="quick-btn quick-btn-light" data-action="view" data-id="${escapeHTML(p.id)}">
                  View
                </button>
              </div>
            </div>
            <div class="product-meta">
              <span class="product-num">${escapeHTML(p.number)}</span>
              <span class="product-family">${escapeHTML(p.family)}</span>
            </div>
            <h3 class="product-title" data-action="view" data-id="${escapeHTML(p.id)}">${escapeHTML(p.name)}</h3>
            <p class="product-concentration">${escapeHTML(p.concentration)} · 30 / 50 / 100 ml</p>
            <p class="product-notes-line">${escapeHTML(notesLine)}</p>
            <div class="product-bottom">
              <div class="product-price">From ${formatMoney(startPrice)} <span>· 30ml</span></div>
              <button type="button" class="view-link" data-action="view" data-id="${escapeHTML(p.id)}">
                Select Item
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // ---------- Product Detail Modal ----------
  function openProductModal(productId, initialSizeMl = 50) {
    const product = getProduct(productId);
    if (!product) return;

    state.activeProductId = product.id;
    state.selectedSizeMl = initialSizeMl;
    state.selectedQty = 1;
    state.engravingText = '';

    renderProductModal();
    document.getElementById('productModalOverlay').hidden = false;
    syncBodyScroll();
  }

  function closeProductModal() {
    document.getElementById('productModalOverlay').hidden = true;
    syncBodyScroll();
  }

  function renderProductModal() {
    const product = getProduct(state.activeProductId);
    if (!product) return;
    const sizeObj = getSizeOption(product, state.selectedSizeMl);

    const body = document.getElementById('productModalBody');
    body.innerHTML = `
      <div class="detail-visual">
        <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)} flacon" />
      </div>
      <div class="detail-info">
        <p class="detail-kicker">${escapeHTML(product.number)} · ${escapeHTML(product.family)}</p>
        <h2 class="detail-title" id="modalProductName">${escapeHTML(product.name)}</h2>
        <p class="detail-subtitle">${escapeHTML(product.concentration)} · In stock (${product.stock} left)</p>
        <p class="detail-price" id="modalPriceDisplay">${formatMoney(sizeObj.price * state.selectedQty)}</p>
        <p class="detail-desc">${escapeHTML(product.description)}</p>

        <div class="pyramid-box">
          <div class="pyramid-row">
            <span class="pyramid-label">Top</span>
            <span>${escapeHTML(product.notes.top.join(', '))}</span>
          </div>
          <div class="pyramid-row">
            <span class="pyramid-label">Heart</span>
            <span>${escapeHTML(product.notes.heart.join(', '))}</span>
          </div>
          <div class="pyramid-row">
            <span class="pyramid-label">Base</span>
            <span>${escapeHTML(product.notes.base.join(', '))}</span>
          </div>
        </div>

        <div class="profile-bars">
          <div>
            <div class="profile-item-head"><span>Longevity</span><span>${product.longevity >= 90 ? 'Very Long' : product.longevity >= 78 ? 'Long' : 'Moderate'}</span></div>
            <div class="profile-track"><div class="profile-fill" style="width:${product.longevity}%"></div></div>
          </div>
          <div>
            <div class="profile-item-head"><span>Sillage</span><span>${product.sillage >= 80 ? 'Rich' : product.sillage >= 65 ? 'Moderate' : 'Soft'}</span></div>
            <div class="profile-track"><div class="profile-fill" style="width:${product.sillage}%"></div></div>
          </div>
        </div>

        <div class="selector-group">
          <div class="selector-label">
            <span>Select Volume</span>
            <span id="modalSkuLabel">SKU: ${escapeHTML(sizeObj.sku)}</span>
          </div>
          <div class="size-options" role="radiogroup" aria-label="Select bottle size">
            ${product.sizes
              .map(
                (s) => `
                <button type="button" class="size-option ${s.ml === state.selectedSizeMl ? 'is-active' : ''}" data-size="${s.ml}" role="radio" aria-checked="${s.ml === state.selectedSizeMl}">
                  <strong>${s.ml} ml</strong>
                  <span>${formatMoney(s.price)}</span>
                </button>
              `
              )
              .join('')}
          </div>
        </div>

        <div class="selector-group">
          <div class="selector-label">
            <label for="engravingInput">Complimentary Label Engraving</label>
            <span>Optional · Max 18 chars</span>
          </div>
          <input
            type="text"
            id="engravingInput"
            class="engraving-input"
            maxlength="18"
            placeholder="e.g. For Aria"
            value="${escapeHTML(state.engravingText)}"
          />
        </div>

        <div class="purchase-row">
          <div class="qty-stepper" aria-label="Quantity">
            <button type="button" class="qty-btn" id="modalQtyDec" aria-label="Decrease quantity">−</button>
            <span class="qty-val" id="modalQtyVal">${state.selectedQty}</span>
            <button type="button" class="qty-btn" id="modalQtyInc" aria-label="Increase quantity">+</button>
          </div>
          <button type="button" class="btn btn-primary" id="modalAddToBagBtn">
            Add to Bag
          </button>
        </div>
        <button type="button" class="btn btn-secondary btn-block buy-now-btn" id="modalBuyNowBtn">
          Buy Now · Checkout
        </button>
      </div>
    `;

    // Wire events inside modal
    body.querySelectorAll('.size-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedSizeMl = Number(btn.dataset.size);
        const sObj = getSizeOption(product, state.selectedSizeMl);
        body.querySelectorAll('.size-option').forEach((el) => {
          const active = Number(el.dataset.size) === state.selectedSizeMl;
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-checked', String(active));
        });
        document.getElementById('modalSkuLabel').textContent = `SKU: ${sObj.sku}`;
        document.getElementById('modalPriceDisplay').textContent = formatMoney(sObj.price * state.selectedQty);
      });
    });

    const engraveInput = document.getElementById('engravingInput');
    engraveInput.addEventListener('input', (e) => {
      state.engravingText = e.target.value;
    });

    document.getElementById('modalQtyDec').addEventListener('click', () => {
      if (state.selectedQty > 1) {
        state.selectedQty -= 1;
        updateModalQtyDisplay(product);
      }
    });

    document.getElementById('modalQtyInc').addEventListener('click', () => {
      if (state.selectedQty < 10) {
        state.selectedQty += 1;
        updateModalQtyDisplay(product);
      }
    });

    document.getElementById('modalAddToBagBtn').addEventListener('click', () => {
      addToCart(product.id, state.selectedSizeMl, state.selectedQty, state.engravingText.trim());
      closeProductModal();
      openCartDrawer();
    });

    document.getElementById('modalBuyNowBtn').addEventListener('click', () => {
      addToCart(product.id, state.selectedSizeMl, state.selectedQty, state.engravingText.trim());
      closeProductModal();
      openCheckout();
    });
  }

  function updateModalQtyDisplay(product) {
    const sObj = getSizeOption(product, state.selectedSizeMl);
    document.getElementById('modalQtyVal').textContent = state.selectedQty;
    document.getElementById('modalPriceDisplay').textContent = formatMoney(sObj.price * state.selectedQty);
  }

  // ---------- Cart Operations ----------
  function addToCart(productId, ml, qty = 1, engraving = '') {
    const product = getProduct(productId);
    if (!product) return;
    const sizeObj = getSizeOption(product, ml);
    const cleanEngraving = engraving.trim();
    const key = `${product.id}::${sizeObj.ml}::${cleanEngraving.toLowerCase()}`;

    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty = Math.min(20, existing.qty + qty);
    } else {
      state.cart.push({
        key,
        productId: product.id,
        name: product.name,
        image: product.image,
        concentration: product.concentration,
        ml: sizeObj.ml,
        sku: sizeObj.sku,
        price: sizeObj.price,
        qty,
        engraving: cleanEngraving
      });
    }

    saveJSON(STORAGE_KEY_CART, state.cart);
    renderHeaderBadges();
    renderCart();
    showToast(`Added ${product.name} (${sizeObj.ml} ml) to bag`);
  }

  function updateCartQty(key, delta) {
    const idx = state.cart.findIndex((i) => i.key === key);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveJSON(STORAGE_KEY_CART, state.cart);
    renderHeaderBadges();
    renderCart();
  }

  function removeCartItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    saveJSON(STORAGE_KEY_CART, state.cart);
    renderHeaderBadges();
    renderCart();
  }

  function renderHeaderBadges() {
    document.getElementById('cartCountBadge').textContent = getCartCount();
    const ordersBadge = document.getElementById('ordersCountBadge');
    ordersBadge.textContent = state.orders.length;
    ordersBadge.hidden = state.orders.length === 0;
  }

  function renderCart() {
    const container = document.getElementById('cartItemsContainer');
    const footer = document.getElementById('cartFooter');
    const countLabel = document.getElementById('cartDrawerCount');
    const meterText = document.getElementById('shippingMeterText');
    const meterFill = document.getElementById('shippingFill');

    const count = getCartCount();
    countLabel.textContent = count === 1 ? '1 item' : `${count} items`;

    const { subtotal, discount, afterDiscount, promo } = getCartTotals();
    const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount);
    const pct = Math.min(100, (afterDiscount / FREE_SHIPPING_THRESHOLD) * 100);
    meterFill.style.width = `${pct}%`;
    meterText.textContent =
      remaining === 0 && subtotal > 0
        ? 'Complimentary standard shipping unlocked.'
        : `Add ${formatMoney(remaining)} more for complimentary shipping.`;

    if (state.cart.length === 0) {
      container.innerHTML = `
        <div class="drawer-empty">
          <p>Your shopping bag is currently empty.</p>
          <button type="button" class="btn btn-secondary" id="emptyBagShopBtn">Explore Collection</button>
        </div>
      `;
      footer.hidden = true;
      document.getElementById('emptyBagShopBtn').addEventListener('click', () => {
        closeCartDrawer();
        document.getElementById('collection').scrollIntoView({ behavior: 'smooth' });
      });
      return;
    }

    footer.hidden = false;
    container.innerHTML = state.cart
      .map(
        (item) => `
        <div class="cart-item">
          <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" class="cart-item-img" />
          <div>
            <div class="cart-item-top">
              <h3 class="cart-item-name">${escapeHTML(item.name)}</h3>
              <span class="cart-item-price">${formatMoney(item.price * item.qty)}</span>
            </div>
            <p class="cart-item-meta">
              ${item.ml} ml · ${escapeHTML(item.concentration)}
              ${item.engraving ? `<br /><span class="cart-item-engrave">Engraved: "${escapeHTML(item.engraving)}"</span>` : ''}
            </p>
            <div class="cart-item-actions">
              <div class="qty-stepper qty-stepper-sm">
                <button type="button" class="qty-btn" data-cart-dec="${escapeHTML(item.key)}" aria-label="Decrease quantity">−</button>
                <span class="qty-val">${item.qty}</span>
                <button type="button" class="qty-btn" data-cart-inc="${escapeHTML(item.key)}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="text-link-btn" data-cart-remove="${escapeHTML(item.key)}">Remove</button>
            </div>
          </div>
        </div>
      `
      )
      .join('');

    container.querySelectorAll('[data-cart-dec]').forEach((btn) =>
      btn.addEventListener('click', () => updateCartQty(btn.dataset.cartDec, -1))
    );
    container.querySelectorAll('[data-cart-inc]').forEach((btn) =>
      btn.addEventListener('click', () => updateCartQty(btn.dataset.cartInc, 1))
    );
    container.querySelectorAll('[data-cart-remove]').forEach((btn) =>
      btn.addEventListener('click', () => removeCartItem(btn.dataset.cartRemove))
    );

    // Promo row
    const promoRow = document.getElementById('promoAppliedRow');
    if (promo) {
      promoRow.hidden = false;
      document.getElementById('promoAppliedText').textContent = `${state.promoCode} — ${promo.label}`;
    } else {
      promoRow.hidden = true;
    }

    const estShipping = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : 12;
    document.getElementById('cartSubtotal').textContent = formatMoney(subtotal);
    const discRow = document.getElementById('cartDiscountRow');
    discRow.hidden = discount <= 0;
    document.getElementById('cartDiscount').textContent = `-${formatMoney(discount)}`;
    document.getElementById('cartShipping').textContent = estShipping === 0 ? 'Free' : formatMoney(estShipping);
    document.getElementById('cartTotal').textContent = formatMoney(afterDiscount + estShipping);
  }

  function openCartDrawer() {
    renderCart();
    document.getElementById('cartDrawerOverlay').hidden = false;
    syncBodyScroll();
  }

  function closeCartDrawer() {
    document.getElementById('cartDrawerOverlay').hidden = true;
    syncBodyScroll();
  }

  // ---------- Checkout & Payment Flow ----------
  function openCheckout() {
    if (state.cart.length === 0) {
      showToast('Add a fragrance to your bag first.');
      return;
    }
    state.checkoutStep = 1;
    state.latestOrder = null;
    renderShippingMethods();
    renderPaymentOptions();
    renderCheckoutSummary();
    updateCheckoutStepView();
    document.getElementById('checkoutOverlay').hidden = false;
    syncBodyScroll();
  }

  function closeCheckout() {
    document.getElementById('checkoutOverlay').hidden = true;
    syncBodyScroll();
  }

  function updateCheckoutStepView() {
    const step = state.checkoutStep;
    document.getElementById('checkoutStep1').hidden = step !== 1;
    document.getElementById('checkoutStep2').hidden = step !== 2;
    document.getElementById('checkoutStep3').hidden = step !== 3;

    const sidebar = document.getElementById('checkoutSummarySidebar');
    const container = sidebar.parentElement;
    sidebar.hidden = step === 3;
    container.classList.toggle('is-receipt', step === 3);

    document.querySelectorAll('#checkoutStepsIndicator .step-pill').forEach((pill) => {
      const s = Number(pill.dataset.step);
      pill.classList.toggle('is-active', s === step);
      pill.classList.toggle('is-done', s < step);
    });

    if (step === 2) {
      const { total } = getCartTotals();
      document.getElementById('payNowAmount').textContent = formatMoney(total);
    }

    document.querySelector('.checkout-shell').scrollTop = 0;
  }

  function renderShippingMethods() {
    const list = document.getElementById('shippingMethodsList');
    const { afterDiscount } = getCartTotals();

    list.innerHTML = SHIPPING_METHODS.map((m) => {
      const isSelected = m.id === state.shippingMethodId;
      const effectiveCost = afterDiscount >= m.freeThreshold ? 0 : m.cost;
      return `
        <div class="option-card ${isSelected ? 'is-selected' : ''}" data-ship-method="${m.id}" role="radio" tabindex="0" aria-checked="${isSelected}">
          <div class="option-card-left">
            <span class="option-radio"></span>
            <div>
              <div class="option-title">${escapeHTML(m.title)}</div>
              <div class="option-desc">${escapeHTML(m.desc)}</div>
            </div>
          </div>
          <span class="option-price">${effectiveCost === 0 ? 'Free' : formatMoney(effectiveCost)}</span>
        </div>
      `;
    }).join('');

    list.querySelectorAll('.option-card').forEach((card) => {
      const select = () => {
        state.shippingMethodId = card.dataset.shipMethod;
        renderShippingMethods();
        renderCheckoutSummary();
      };
      card.addEventListener('click', select);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select();
        }
      });
    });
  }

  function renderPaymentOptions() {
    const bankGrid = document.getElementById('bankGrid');
    bankGrid.innerHTML = BANK_OPTIONS.map(
      (b) => `
      <button type="button" class="bank-tile ${state.selectedBank === b.id ? 'is-selected' : ''}" data-bank-id="${b.id}">
        <strong>${escapeHTML(b.name)}</strong>
        <span>${escapeHTML(b.desc)}</span>
      </button>
    `
    ).join('');

    bankGrid.querySelectorAll('.bank-tile').forEach((tile) => {
      tile.addEventListener('click', () => {
        state.selectedBank = tile.dataset.bankId;
        clearError('bankSelect');
        renderPaymentOptions();
      });
    });

    const walletList = document.getElementById('walletList');
    walletList.innerHTML = WALLET_OPTIONS.map(
      (w) => `
      <div class="option-card ${state.selectedWallet === w.id ? 'is-selected' : ''}" data-wallet-id="${w.id}" role="radio" tabindex="0" aria-checked="${state.selectedWallet === w.id}">
        <div class="option-card-left">
          <span class="option-radio"></span>
          <div>
            <div class="option-title">${escapeHTML(w.name)}</div>
            <div class="option-desc">${escapeHTML(w.desc)}</div>
          </div>
        </div>
      </div>
    `
    ).join('');

    walletList.querySelectorAll('.option-card').forEach((card) => {
      const select = () => {
        state.selectedWallet = card.dataset.walletId;
        clearError('walletSelect');
        renderPaymentOptions();
      };
      card.addEventListener('click', select);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select();
        }
      });
    });
  }

  function renderCheckoutSummary() {
    const itemsEl = document.getElementById('checkoutSummaryItems');
    itemsEl.innerHTML = state.cart
      .map(
        (item) => `
        <div class="summary-item">
          <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" />
          <div>
            <p class="summary-item-title">${escapeHTML(item.name)}</p>
            <p class="summary-item-meta">${item.ml} ml × ${item.qty}${item.engraving ? ` · "${escapeHTML(item.engraving)}"` : ''}</p>
          </div>
          <span class="summary-item-price">${formatMoney(item.price * item.qty)}</span>
        </div>
      `
      )
      .join('');

    const { subtotal, discount, shipping, tax, total } = getCartTotals();
    document.getElementById('sumSubtotal').textContent = formatMoney(subtotal);
    const discRow = document.getElementById('sumDiscountRow');
    discRow.hidden = discount <= 0;
    document.getElementById('sumDiscount').textContent = `-${formatMoney(discount)}`;
    document.getElementById('sumShipping').textContent = shipping === 0 ? 'Free' : formatMoney(shipping);
    document.getElementById('sumTax').textContent = formatMoney(tax);
    document.getElementById('sumTotal').textContent = formatMoney(total);
    document.getElementById('payNowAmount').textContent = formatMoney(total);
  }

  function setError(id, msg) {
    const errEl = document.querySelector(`[data-error="${id}"]`);
    if (errEl) errEl.textContent = msg;
    const input = document.getElementById(id);
    if (input) input.classList.add('is-invalid');
  }

  function clearError(id) {
    const errEl = document.querySelector(`[data-error="${id}"]`);
    if (errEl) errEl.textContent = '';
    const input = document.getElementById(id);
    if (input) input.classList.remove('is-invalid');
  }

  function handleShippingSubmit(e) {
    e.preventDefault();
    const fields = ['shipName', 'shipEmail', 'shipPhone', 'shipAddress', 'shipCity', 'shipPostal'];
    fields.forEach(clearError);

    const name = document.getElementById('shipName').value.trim();
    const email = document.getElementById('shipEmail').value.trim();
    const phone = document.getElementById('shipPhone').value.trim();
    const address = document.getElementById('shipAddress').value.trim();
    const city = document.getElementById('shipCity').value.trim();
    const postal = document.getElementById('shipPostal').value.trim();

    let valid = true;
    if (name.length < 2) {
      setError('shipName', 'Please enter your full name.');
      valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('shipEmail', 'Please enter a valid email address.');
      valid = false;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setError('shipPhone', 'Please enter a valid phone number.');
      valid = false;
    }
    if (address.length < 5) {
      setError('shipAddress', 'Please enter your delivery address.');
      valid = false;
    }
    if (city.length < 2) {
      setError('shipCity', 'Please enter your city.');
      valid = false;
    }
    if (postal.length < 3) {
      setError('shipPostal', 'Please enter a valid postal code.');
      valid = false;
    }

    if (!valid) return;

    state.shippingData = { name, email, phone, address, city, postal };
    state.checkoutStep = 2;
    updateCheckoutStepView();
  }

  function switchPaymentMethod(method) {
    state.paymentMethod = method;
    document.querySelectorAll('#paymentMethodTabs .payment-tab').forEach((tab) => {
      const active = tab.dataset.method === method;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    document.getElementById('panelCard').hidden = method !== 'card';
    document.getElementById('panelBanking').hidden = method !== 'banking';
    document.getElementById('panelWallet').hidden = method !== 'wallet';
    document.getElementById('panelCod').hidden = method !== 'cod';

    const { total } = getCartTotals();
    document.getElementById('payNowBtn').innerHTML =
      method === 'cod'
        ? `Place Order · <span id="payNowAmount">${formatMoney(total)}</span>`
        : `Pay <span id="payNowAmount">${formatMoney(total)}</span>`;
  }

  function detectCardBrand(numDigits) {
    if (numDigits.startsWith('4')) return 'VISA';
    if (/^5[1-5]/.test(numDigits) || /^2[2-7]/.test(numDigits)) return 'MASTERCARD';
    if (/^3[47]/.test(numDigits)) return 'AMEX';
    return 'CARD';
  }

  function wireCardFormatting() {
    const numInput = document.getElementById('cardNumber');
    const holderInput = document.getElementById('cardHolder');
    const expInput = document.getElementById('cardExpiry');

    numInput.addEventListener('input', (e) => {
      const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
      const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
      e.target.value = formatted;
      document.getElementById('cardPreviewNumber').textContent =
        formatted || '•••• •••• •••• ••••';
      document.getElementById('cardBrandLabel').textContent = detectCardBrand(digits);
      clearError('cardNumber');
    });

    holderInput.addEventListener('input', (e) => {
      document.getElementById('cardPreviewHolder').textContent =
        e.target.value.trim().toUpperCase() || 'YOUR NAME';
      clearError('cardHolder');
    });

    expInput.addEventListener('input', (e) => {
      let digits = e.target.value.replace(/\D/g, '').slice(0, 4);
      if (digits.length >= 3) {
        digits = digits.slice(0, 2) + '/' + digits.slice(2);
      }
      e.target.value = digits;
      document.getElementById('cardPreviewExpiry').textContent = digits || 'MM/YY';
      clearError('cardExpiry');
    });

    document.getElementById('cardCvv').addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
      clearError('cardCvv');
    });
  }

  function handlePaymentSubmit(e) {
    e.preventDefault();
    ['cardHolder', 'cardNumber', 'cardExpiry', 'cardCvv', 'bankSelect', 'walletSelect'].forEach(clearError);

    let paymentDetailLabel = '';

    if (state.paymentMethod === 'card') {
      const holder = document.getElementById('cardHolder').value.trim();
      const digits = document.getElementById('cardNumber').value.replace(/\D/g, '');
      const expiry = document.getElementById('cardExpiry').value.trim();
      const cvv = document.getElementById('cardCvv').value.trim();
      let valid = true;

      if (holder.length < 2) {
        setError('cardHolder', 'Enter the cardholder name.');
        valid = false;
      }
      if (digits.length < 13) {
        setError('cardNumber', 'Enter a valid card number (13–16 digits).');
        valid = false;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
        setError('cardExpiry', 'Use MM/YY format.');
        valid = false;
      }
      if (cvv.length < 3) {
        setError('cardCvv', 'Enter 3 or 4 digit CVV.');
        valid = false;
      }
      if (!valid) return;
      paymentDetailLabel = `${detectCardBrand(digits)} •••• ${digits.slice(-4)}`;
    } else if (state.paymentMethod === 'banking') {
      if (!state.selectedBank) {
        setError('bankSelect', 'Please choose a bank to continue.');
        return;
      }
      const bank = BANK_OPTIONS.find((b) => b.id === state.selectedBank);
      paymentDetailLabel = `Online Banking · ${bank.name}`;
    } else if (state.paymentMethod === 'wallet') {
      if (!state.selectedWallet) {
        setError('walletSelect', 'Please choose an e-wallet to continue.');
        return;
      }
      const wallet = WALLET_OPTIONS.find((w) => w.id === state.selectedWallet);
      paymentDetailLabel = `E-Wallet · ${wallet.name}`;
    } else {
      paymentDetailLabel = 'Cash on Delivery';
    }

    // Simulate payment processing delay
    const overlay = document.getElementById('processingOverlay');
    overlay.hidden = false;

    setTimeout(() => {
      overlay.hidden = true;
      completeOrder(paymentDetailLabel);
    }, 1500);
  }

  function generateOrderId() {
    const num = Math.floor(1000 + Math.random() * 9000);
    const year = new Date().getFullYear();
    return `PRF-${year}-${num}`;
  }

  function completeOrder(paymentLabel) {
    const totals = getCartTotals();
    const isCod = state.paymentMethod === 'cod';
    const order = {
      id: generateOrderId(),
      createdAt: new Date().toISOString(),
      status: isCod ? 'PENDING COD' : 'PAID',
      paymentLabel,
      promoCode: state.promoCode,
      shippingMethod: totals.method.title,
      shippingData: { ...state.shippingData },
      items: state.cart.map((item) => ({ ...item })),
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      tax: totals.tax,
      total: totals.total
    };

    state.orders.unshift(order);
    saveJSON(STORAGE_KEY_ORDERS, state.orders);

    // Clear cart & promo after purchase
    state.cart = [];
    state.promoCode = null;
    saveJSON(STORAGE_KEY_CART, state.cart);
    saveJSON(STORAGE_KEY_PROMO, null);
    renderHeaderBadges();
    renderCart();

    state.latestOrder = order;
    state.checkoutStep = 3;
    renderReceipt(order);
    updateCheckoutStepView();
    showToast(`Order ${order.id} confirmed`);
  }

  function renderReceipt(order) {
    const isPaid = order.status === 'PAID';
    const formattedDate = new Date(order.createdAt).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    const el = document.getElementById('receiptCard');
    el.innerHTML = `
      <div class="receipt-check" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </div>
      <div class="receipt-header">
        <h2>${isPaid ? 'Payment Successful' : 'Order Confirmed'}</h2>
        <p>Thank you, ${escapeHTML(order.shippingData.name)}. A confirmation copy is ready for your records.</p>
      </div>

      <div class="receipt-meta-grid">
        <div>
          <div class="receipt-meta-label">Order ID</div>
          <div class="receipt-meta-value">${escapeHTML(order.id)}</div>
        </div>
        <div>
          <div class="receipt-meta-label">Status</div>
          <div class="receipt-meta-value">
            <span class="status-pill ${isPaid ? 'status-paid' : 'status-cod'}">${escapeHTML(order.status)}</span>
          </div>
        </div>
        <div>
          <div class="receipt-meta-label">Date</div>
          <div class="receipt-meta-value">${escapeHTML(formattedDate)}</div>
        </div>
        <div>
          <div class="receipt-meta-label">Payment Method</div>
          <div class="receipt-meta-value">${escapeHTML(order.paymentLabel)}</div>
        </div>
        <div>
          <div class="receipt-meta-label">Delivery Method</div>
          <div class="receipt-meta-value">${escapeHTML(order.shippingMethod)}</div>
        </div>
        <div>
          <div class="receipt-meta-label">Ship To</div>
          <div class="receipt-meta-value">${escapeHTML(order.shippingData.address)}, ${escapeHTML(order.shippingData.city)}</div>
        </div>
      </div>

      <div class="receipt-items">
        <h3 class="subheading">Items Purchased</h3>
        ${order.items
          .map(
            (i) => `
          <div class="receipt-item-row">
            <div>
              <strong>${escapeHTML(i.name)}</strong> (${i.ml} ml × ${i.qty})
              ${i.engraving ? `<small>Engraving: "${escapeHTML(i.engraving)}"</small>` : ''}
            </div>
            <span>${formatMoney(i.price * i.qty)}</span>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="summary-lines">
        <div class="summary-line"><span>Subtotal</span><span>${formatMoney(order.subtotal)}</span></div>
        ${order.discount > 0 ? `<div class="summary-line discount-line"><span>Discount (${escapeHTML(order.promoCode || '')})</span><span>-${formatMoney(order.discount)}</span></div>` : ''}
        <div class="summary-line"><span>Shipping</span><span>${order.shipping === 0 ? 'Free' : formatMoney(order.shipping)}</span></div>
        <div class="summary-line"><span>Tax (6%)</span><span>${formatMoney(order.tax)}</span></div>
        <div class="summary-line summary-total"><span>Total ${isPaid ? 'Paid' : 'Due'}</span><span>${formatMoney(order.total)}</span></div>
      </div>

      <div class="receipt-actions">
        <button type="button" class="btn btn-secondary" id="printReceiptBtn">Print Receipt</button>
        <button type="button" class="btn btn-secondary" id="viewOrdersFromReceiptBtn">Order History</button>
        <button type="button" class="btn btn-primary" id="continueShoppingBtn">Continue Shopping</button>
      </div>
    `;

    document.getElementById('printReceiptBtn').addEventListener('click', () => window.print());
    document.getElementById('viewOrdersFromReceiptBtn').addEventListener('click', () => {
      closeCheckout();
      openOrdersDrawer();
    });
    document.getElementById('continueShoppingBtn').addEventListener('click', () => {
      closeCheckout();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ---------- Order History Drawer ----------
  function openOrdersDrawer() {
    renderOrders();
    document.getElementById('ordersDrawerOverlay').hidden = false;
    syncBodyScroll();
  }

  function closeOrdersDrawer() {
    document.getElementById('ordersDrawerOverlay').hidden = true;
    syncBodyScroll();
  }

  function renderOrders() {
    const container = document.getElementById('ordersListContainer');
    const countEl = document.getElementById('ordersDrawerCount');
    countEl.textContent = state.orders.length === 1 ? '1 order placed' : `${state.orders.length} orders placed`;

    if (state.orders.length === 0) {
      container.innerHTML = `
        <div class="drawer-empty">
          <p>You have not placed any orders yet.</p>
          <button type="button" class="btn btn-secondary" id="emptyOrdersShopBtn">Browse Collection</button>
        </div>
      `;
      document.getElementById('emptyOrdersShopBtn').addEventListener('click', () => {
        closeOrdersDrawer();
        document.getElementById('collection').scrollIntoView({ behavior: 'smooth' });
      });
      return;
    }

    container.innerHTML = state.orders
      .map((order) => {
        const isPaid = order.status === 'PAID';
        const dateStr = new Date(order.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' });
        const summaryNames = order.items.map((i) => `${i.name} (${i.ml}ml ×${i.qty})`).join(', ');
        return `
          <div class="order-card">
            <div class="order-card-head">
              <div>
                <div class="order-id">${escapeHTML(order.id)}</div>
                <div class="order-date">${escapeHTML(dateStr)} · ${escapeHTML(order.paymentLabel)}</div>
              </div>
              <span class="status-pill ${isPaid ? 'status-paid' : 'status-cod'}">${escapeHTML(order.status)}</span>
            </div>
            <p class="order-card-items">${escapeHTML(summaryNames)}</p>
            <div class="order-card-foot">
              <span class="order-total">${formatMoney(order.total)}</span>
              <div class="order-card-btns">
                <button type="button" class="text-link-btn" data-view-receipt="${escapeHTML(order.id)}">Receipt</button>
                <button type="button" class="text-link-btn" data-reorder="${escapeHTML(order.id)}">Reorder</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    container.querySelectorAll('[data-view-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const order = state.orders.find((o) => o.id === btn.dataset.viewReceipt);
        if (!order) return;
        closeOrdersDrawer();
        state.latestOrder = order;
        state.checkoutStep = 3;
        renderReceipt(order);
        updateCheckoutStepView();
        document.getElementById('checkoutOverlay').hidden = false;
        syncBodyScroll();
      });
    });

    container.querySelectorAll('[data-reorder]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const order = state.orders.find((o) => o.id === btn.dataset.reorder);
        if (!order) return;
        order.items.forEach((i) => addToCart(i.productId, i.ml, i.qty, i.engraving));
        closeOrdersDrawer();
        openCartDrawer();
      });
    });
  }

  // ---------- Event Binding ----------
  function initEvents() {
    // Scroll shadow
    window.addEventListener('scroll', () => {
      document.getElementById('siteHeader').classList.toggle('is-scrolled', window.scrollY > 12);
    });

    // Hero featured CTA
    document.getElementById('heroFeaturedBtn').addEventListener('click', () => {
      openProductModal('velours-noir', 50);
    });

    // Product grid delegation
    const grid = document.getElementById('productGrid');
    grid.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      const id = target.dataset.id;
      if (action === 'view') {
        openProductModal(id, 50);
      } else if (action === 'quick-add') {
        e.stopPropagation();
        addToCart(id, 50, 1);
        openCartDrawer();
      }
    });
    grid.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const target = e.target.closest('[data-action="view"]');
        if (target) {
          e.preventDefault();
          openProductModal(target.dataset.id, 50);
        }
      }
    });

    // Filters & sort
    document.getElementById('filterPills').addEventListener('click', (e) => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      state.family = pill.dataset.family;
      document.querySelectorAll('#filterPills .filter-pill').forEach((el) => {
        const active = el === pill;
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-selected', String(active));
      });
      renderCatalog();
    });

    document.getElementById('sortSelect').addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderCatalog();
    });

    document.getElementById('resetFiltersBtn').addEventListener('click', () => {
      state.family = 'All';
      state.search = '';
      state.sort = 'featured';
      document.getElementById('searchInput').value = '';
      document.getElementById('clearSearchBtn').hidden = true;
      document.getElementById('sortSelect').value = 'featured';
      document.querySelectorAll('#filterPills .filter-pill').forEach((el) => {
        const active = el.dataset.family === 'All';
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-selected', String(active));
      });
      renderCatalog();
    });

    // Search bar toggle
    const searchPanel = document.getElementById('searchBarPanel');
    const searchInput = document.getElementById('searchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    const toggleBtn = document.getElementById('toggleSearchBtn');

    toggleBtn.addEventListener('click', () => {
      const opening = searchPanel.hidden;
      searchPanel.hidden = !opening;
      toggleBtn.setAttribute('aria-expanded', String(opening));
      if (opening) searchInput.focus();
    });

    document.getElementById('closeSearchBtn').addEventListener('click', () => {
      searchPanel.hidden = true;
      toggleBtn.setAttribute('aria-expanded', 'false');
    });

    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      clearBtn.hidden = !state.search;
      renderCatalog();
    });

    clearBtn.addEventListener('click', () => {
      state.search = '';
      searchInput.value = '';
      clearBtn.hidden = true;
      searchInput.focus();
      renderCatalog();
    });

    // Modal & Drawer controls
    document.getElementById('closeProductModal').addEventListener('click', closeProductModal);
    document.getElementById('productModalOverlay').addEventListener('click', (e) => {
      if (e.target.id === 'productModalOverlay') closeProductModal();
    });

    document.getElementById('openCartBtn').addEventListener('click', openCartDrawer);
    document.getElementById('footerBagBtn').addEventListener('click', openCartDrawer);
    document.getElementById('closeCartDrawer').addEventListener('click', closeCartDrawer);
    document.getElementById('cartDrawerOverlay').addEventListener('click', (e) => {
      if (e.target.id === 'cartDrawerOverlay') closeCartDrawer();
    });

    document.getElementById('openOrdersBtn').addEventListener('click', openOrdersDrawer);
    document.getElementById('footerOrdersBtn').addEventListener('click', openOrdersDrawer);
    document.getElementById('closeOrdersDrawer').addEventListener('click', closeOrdersDrawer);
    document.getElementById('ordersDrawerOverlay').addEventListener('click', (e) => {
      if (e.target.id === 'ordersDrawerOverlay') closeOrdersDrawer();
    });

    // Promo code form
    document.getElementById('promoForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('promoInput');
      const code = input.value.trim().toUpperCase();
      if (!code) return;
      if (PROMO_CODES[code]) {
        state.promoCode = code;
        saveJSON(STORAGE_KEY_PROMO, code);
        input.value = '';
        renderCart();
        showToast(`Promo code ${code} applied`);
      } else {
        showToast('Invalid promo code. Try PERFUME10 or WELCOME15.');
      }
    });

    document.getElementById('removePromoBtn').addEventListener('click', () => {
      state.promoCode = null;
      saveJSON(STORAGE_KEY_PROMO, null);
      renderCart();
      showToast('Promo code removed');
    });

    // Checkout triggers
    document.getElementById('proceedCheckoutBtn').addEventListener('click', () => {
      closeCartDrawer();
      openCheckout();
    });
    document.getElementById('closeCheckoutBtn').addEventListener('click', closeCheckout);
    document.getElementById('backToBagBtn').addEventListener('click', () => {
      closeCheckout();
      openCartDrawer();
    });
    document.getElementById('backToShippingBtn').addEventListener('click', () => {
      state.checkoutStep = 1;
      updateCheckoutStepView();
    });

    document.getElementById('shippingForm').addEventListener('submit', handleShippingSubmit);
    document.getElementById('paymentForm').addEventListener('submit', handlePaymentSubmit);

    document.getElementById('paymentMethodTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.payment-tab');
      if (!tab) return;
      switchPaymentMethod(tab.dataset.method);
    });

    wireCardFormatting();

    // Clear shipping error on input
    ['shipName', 'shipEmail', 'shipPhone', 'shipAddress', 'shipCity', 'shipPostal'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => clearError(id));
    });

    // Escape key closes topmost overlay
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!document.getElementById('productModalOverlay').hidden) closeProductModal();
      else if (!document.getElementById('cartDrawerOverlay').hidden) closeCartDrawer();
      else if (!document.getElementById('ordersDrawerOverlay').hidden) closeOrdersDrawer();
      else if (!document.getElementById('checkoutOverlay').hidden && document.getElementById('processingOverlay').hidden) {
        closeCheckout();
      }
    });
  }

  // ---------- Init ----------
  renderCatalog();
  renderHeaderBadges();
  initEvents();
})();
