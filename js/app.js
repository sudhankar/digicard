(() => {
  'use strict';

  const CONFIG = window.DIGICARD_CONFIG || {};
  const BASE_URL = window.DIGICARD_BASE_URL || new URL('../', document.currentScript.src).href;
  const PRODUCTS_URL = new URL('data/products.json', BASE_URL).href;
  const PRICING_URL = new URL('data/pricing.json', BASE_URL).href;
  const DEMOS_URL = new URL('data/demos.json', BASE_URL).href;
  const assetUrl = path => new URL(String(path || '').replace(/^\/+/, ''), BASE_URL).href;
  const state = { products: [], pricing: [], demoCategories: [], demos: [], category: 'all', query: '', priceRange: 'all', sort: 'featured', galleryCategory: 'all', storeDemoCategory: 'all', selectedProduct: null, selectedPackage: null, selectedDemo: null, enquiryBusy: false, paymentBusy: false };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  function money(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return 'Price on request';
    try { return new Intl.NumberFormat(CONFIG.CURRENCY_LOCALE || 'en-IN', { style: 'currency', currency: CONFIG.CURRENCY || 'INR', maximumFractionDigits: 0 }).format(amount); }
    catch { return `₹${amount.toLocaleString('en-IN')}`; }
  }

  function safeDemoUrl(value) {
    if (!value || typeof value !== 'string') return '';
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }

  async function loadJSON(path) {
    // Browsers block fetch(file://...json) for local double-click previews.
    // The build step embeds the current JSON catalogue in index.html for this mode.
    if (window.location.protocol === 'file:') {
      const inlineNode = document.getElementById('digicard-local-preview-data');
      if (!inlineNode) throw new Error('Local preview data is missing. Run tools\\build-site.js or use START-LOCAL-PREVIEW.bat.');
      const bundle = JSON.parse(inlineNode.textContent || '{}');
      const pathname = String(path);
      if (pathname.includes('products.json')) return bundle.products || [];
      if (pathname.includes('pricing.json')) return bundle.pricing || [];
      if (pathname.includes('demo-categories.json')) return bundle.categories || [];
      if (pathname.includes('demos.json')) return { categories: bundle.categories || [], demos: bundle.demos || [] };
      throw new Error(`No embedded local preview data for ${pathname}`);
    }
    const response = await fetch(path, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Could not load ${path} (${response.status}).`);
    return response.json();
  }

  function initNavigation() {
    const toggle = $('.menu-toggle');
    const nav = $('#primary-nav');
    if (!toggle || !nav) return;
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('open', open);
    });
    $$('#primary-nav a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open navigation');
    }));
  }

  function initReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window)) { items.forEach(item => item.classList.add('is-visible')); return; }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.08, rootMargin: '0px 0px -35px 0px' });
    items.forEach(item => observer.observe(item));
  }

  function getDemoCategory(id) { return state.demoCategories.find(item => item.id === id); }

  function getDemo(id) { return state.demos.find(item => item.id === id); }

  function demosForCategory(categoryId) { return state.demos.filter(item => categoryId === 'all' || item.category === categoryId); }

  function fillDemoCategorySelect(select, selected = 'all', includeAll = true) {
    if (!select) return;
    const counts = state.demos.reduce((acc, item) => { acc[item.category] = (acc[item.category] || 0) + 1; return acc; }, {});
    const options = includeAll ? '<option value="all">All categories</option>' : '<option value="">Choose category</option>';
    select.innerHTML = options + state.demoCategories.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)} (${counts[item.id] || 0})</option>`).join('');
    if ([...select.options].some(option => option.value === selected)) select.value = selected;
  }

  function priceForDemo(demo) {
    const pkg = state.pricing.find(item => item.productCode === demo.productCode && item.availability === 'available');
    return pkg ? `${money(pkg.price)} / ${pkg.validity} · ${pkg.name}` : 'Price confirmed with package selection';
  }

  function renderDemoCard(demo, compact = false) {
    const category = getDemoCategory(demo.category) || demo;
    const preview = demo.previewImage ? assetUrl(demo.previewImage) : '';
    const isBusiness = demo.group === 'business' || category.group === 'business';
    const ogBadge = (demo.hasBusinessCardOG ?? category.hasBusinessCardOG) ? '<span class="demo-og-pill">Visiting-card OG preview</span>' : '<span class="demo-og-pill">Social preview included</span>';
    return `<article class="demo-gallery-card demo-registry-card reveal">
      <div class="demo-card-visual" aria-hidden="true"><span class="demo-visual-monogram">${escapeHTML((category.name || demo.name || 'D').slice(0,1).toUpperCase())}</span><span class="demo-visual-lines"><i></i><i></i><i></i></span><small>${isBusiness ? 'BUSINESS WEBSITE' : 'EVENT EXPERIENCE'}</small></div>
      <div class="demo-card-type">${escapeHTML(category.name || category.id)} · ${isBusiness ? 'Business' : 'Event'}</div>
      <strong>${escapeHTML(demo.name)}</strong><p>${escapeHTML(demo.description || category.description || '')}</p>
      <div class="demo-meta-row">${ogBadge}<span class="demo-price-hint">${escapeHTML(priceForDemo(demo))}</span></div>
      <div class="demo-card-actions"><a class="button button-secondary" href="${escapeHTML(assetUrl(demo.url))}" target="_blank" rel="noopener noreferrer">View Preview ↗</a><button class="button button-primary" type="button" data-request-demo="${escapeHTML(demo.id)}">Choose This Design</button></div>
    </article>`;
  }

  function renderDemoGrid(target, categoryId, countTarget) {
    if (!target) return;
    const list = demosForCategory(categoryId);
    target.innerHTML = list.length ? list.map(demo => renderDemoCard(demo)).join('') : '<div class="empty-state"><strong>No demos in this category yet.</strong><p>Add a demo folder and demo.json file, then regenerate the catalogue.</p></div>';
    if (countTarget) countTarget.textContent = `${list.length} ${list.length === 1 ? 'design' : 'designs'} available`;
    target.querySelectorAll('.reveal').forEach(item => item.classList.add('is-visible'));
  }

  function renderDemoBrowsers() {
    fillDemoCategorySelect($('#gallery-category-select'), state.galleryCategory);
    fillDemoCategorySelect($('#store-demo-category'), state.storeDemoCategory);
    renderDemoGrid($('#demo-gallery-grid'), state.galleryCategory, $('#gallery-results-count'));
    renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory);
  }

  function renderRelatedDemos(product) {
    const related = state.demos.filter(item => item.productCategory === product.category || item.productCode === product.id);
    if (!related.length) return '';
    return `<section class="related-demo-section"><div class="related-demo-heading"><h3>Explore ${escapeHTML(product.categoryLabel || 'related')} samples</h3><span>${related.length} ${related.length === 1 ? 'design' : 'designs'}</span></div><div class="related-demo-list">${related.map(item => `<a href="${escapeHTML(assetUrl(item.url))}" target="_blank" rel="noopener noreferrer">${escapeHTML(item.name)} <span>Preview ↗</span></a>`).join('')}</div></section>`;
  }

  function renderProductCard(product) {
    const preview = product.previewStatus === 'live' && safeDemoUrl(product.demoUrl) ? 'Live Demo' : 'Concept Preview';
    const image = product.previewImage || 'assets/previews/business-card.svg';
    const priceLabel = money(product.price);
    const availability = product.availability === 'available';
    return `<article class="product-card">
      <div class="product-preview">
        <span class="preview-badge">${escapeHTML(preview)}</span>
        ${availability ? '<span class="availability-dot" aria-label="Available"></span>' : ''}
        <img src="${escapeHTML(assetUrl(image))}" alt="${escapeHTML(product.name)} design preview" loading="lazy" width="360" height="230">
      </div>
      <div class="product-body">
        <div class="product-kicker"><span>${escapeHTML(product.categoryLabel || product.category)}</span><span class="product-code">${escapeHTML(product.id)}</span></div>
        <h3>${escapeHTML(product.name)}</h3>
        <p class="product-desc">${escapeHTML(product.description)}</p>
        <div class="product-price-line"><div class="product-price">${priceLabel}<small> / ${escapeHTML(product.billingPeriod || 'package')}</small></div><div class="product-validity">${availability ? 'Available to request' : 'Currently unavailable'}</div></div>
        <div class="product-actions">
          <button class="button button-quiet" type="button" data-view-product="${escapeHTML(product.id)}">View Preview <span>↗</span></button>
          <button class="button button-primary" type="button" data-request-product="${escapeHTML(product.id)}" ${availability ? '' : 'disabled'}>Request This Design <span>＋</span></button>
        </div>
        <div class="product-links">${safeDemoUrl(product.demoUrl) ? `<a class="text-link" href="${escapeHTML(safeDemoUrl(product.demoUrl))}" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>` : '<span class="concept-note">Concept Preview</span>'}<button class="text-link" type="button" data-view-product="${escapeHTML(product.id)}">View Details ↗</button></div>
      </div>
    </article>`;
  }

  function filteredProducts() {
    let list = [...state.products];
    if (state.category !== 'all') list = list.filter(product => product.category === state.category);
    if (state.query.trim()) {
      const query = state.query.toLowerCase().trim();
      list = list.filter(product => [product.name, product.id, product.description, product.categoryLabel, product.category, ...(product.features || [])].join(' ').toLowerCase().includes(query));
    }
    if (state.priceRange === 'under-1000') list = list.filter(product => Number(product.price) < 1000);
    if (state.priceRange === '1000-2000') list = list.filter(product => Number(product.price) >= 1000 && Number(product.price) <= 2000);
    if (state.priceRange === 'over-2000') list = list.filter(product => Number(product.price) > 2000);
    if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (state.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }

  function renderProducts() {
    const grid = $('#product-grid');
    if (!grid) return;
    const products = filteredProducts();
    grid.setAttribute('aria-busy', 'false');
    $('#all-count').textContent = String(state.products.length);
    if (!products.length) {
      grid.innerHTML = '<div class="empty-state"><strong>No matches just yet.</strong><p>Try another search term or clear the category and price filters to see the full collection.</p><button type="button" class="button button-secondary" data-clear-filters>Clear filters</button></div>';
    } else {
      grid.innerHTML = products.map(renderProductCard).join('');
    }
    $$('.filter-chip').forEach(chip => {
      const active = chip.dataset.filter === state.category;
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', String(active));
    });
    const productCounts = state.products.reduce((acc, product) => { if (product.availability === 'available') acc[product.category] = (acc[product.category] || 0) + 1; return acc; }, {});
    const counts = state.demos.length ? {
      'business-card': state.demos.filter(item => item.group === 'business' && item.hasBusinessCardOG).length,
      'mini-website': state.demos.filter(item => item.productCategory === 'mini-website').length,
      'event-invitation': state.demos.filter(item => item.productCategory === 'event-invitation').length
    } : productCounts;
    $$('[data-count]').forEach(node => { node.textContent = `${counts[node.dataset.count] || 0} DESIGNS`; });
  }

  function renderPricing() {
    const grid = $('#pricing-grid');
    if (!grid) return;
    if (!state.pricing.length) { grid.innerHTML = '<div class="empty-state">Pricing is not available right now.</div>'; return; }
    grid.innerHTML = state.pricing.map(item => `<article class="price-card ${item.highlight ? 'featured' : ''}">
      ${item.highlight ? '<span class="price-featured-label">Most Popular</span>' : ''}
      <div class="price-type">${escapeHTML(item.type)}</div><h3>${escapeHTML(item.name)}</h3>
      <p class="price-amount">${money(item.price)}</p><div class="price-validity">${escapeHTML(item.validity)} validity</div>
      <div class="price-divider"></div>${(() => { const product = getProduct(item.productCode); const cats = product ? state.demoCategories.filter(cat => cat.productCategory === product.category) : []; return cats.length ? `<div class="price-demo-categories">Suitable for ${cats.length} demo categories · <a href="#store">Browse samples ↗</a></div>` : ''; })()}<ul class="price-features">${(item.features || []).map(feature => `<li>${escapeHTML(feature)}</li>`).join('')}</ul>
      <p class="price-renewal">${escapeHTML(item.renewalTerms || 'Renewal terms to be confirmed.')}</p>
      <button class="button ${item.highlight ? 'button-primary' : 'button-quiet'}" type="button" data-pricing-request="${escapeHTML(item.id)}">${item.highlight ? 'Get Popular Plan' : 'Start Now'} <span>↗</span></button>
    </article>`).join('');
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    document.body.classList.add('modal-open');
  }
  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open');
    if (!$('dialog[open]')) document.body.classList.remove('modal-open');
  }
  function initDialogs() {
    $$('dialog').forEach(dialog => {
      $('.modal-close', dialog)?.addEventListener('click', () => closeDialog(dialog));
      dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(dialog); });
      dialog.addEventListener('close', () => { if (!$('dialog[open]')) document.body.classList.remove('modal-open'); });
    });
    $$('[data-open-enquiry]').forEach(button => button.addEventListener('click', () => openEnquiry(null, null)));
  }

  function getProduct(id) { return state.products.find(product => product.id === id); }
  function getPackage(id) { return state.pricing.find(item => item.id === id); }

  function renderProductDetails(product) {
    const previewStatus = product.previewStatus === 'live' && safeDemoUrl(product.demoUrl) ? 'Live Demo' : 'Concept Preview';
    const demoUrl = product.previewStatus === 'live' ? safeDemoUrl(product.demoUrl) : '';
    const previewImg = product.previewImage || 'assets/previews/business-card.svg';
    const renewal = product.renewalPrice != null ? money(product.renewalPrice) : 'Not set — confirm in writing before purchase.';
    return `<div class="modal-product-top">
      <div class="modal-product-art"><img src="${escapeHTML(assetUrl(previewImg))}" alt="${escapeHTML(product.name)} concept preview" width="420" height="280"></div>
      <div class="modal-product-info"><div class="product-kicker"><span>${escapeHTML(product.categoryLabel || product.category)}</span><span class="product-code">${escapeHTML(product.id)}</span></div><h2 id="product-modal-title">${escapeHTML(product.name)}</h2><p>${escapeHTML(product.description)}</p><div class="modal-price">${money(product.price)} <small>/ ${escapeHTML(product.billingPeriod || 'package')}</small></div><div class="modal-ctas"><button type="button" class="button button-primary" data-modal-request="${escapeHTML(product.id)}">Request this design <span>↗</span></button>${demoUrl ? `<a class="button button-quiet" href="${escapeHTML(demoUrl)}" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>` : `<span class="preview-badge">${previewStatus}</span>`}</div></div>
    </div>
    <div class="detail-columns"><section><h3>What’s included</h3><ul class="detail-list">${(product.features || []).map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul></section><section><h3>Customisation options</h3><ul class="detail-list">${(product.customization || []).map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul></section><p class="detail-note"><strong>Validity:</strong> ${escapeHTML(product.billingPeriod || 'To be confirmed')} &nbsp;·&nbsp; <strong>Renewal:</strong> ${escapeHTML(renewal)}<br><strong>Additional charges:</strong> ${escapeHTML(product.additionalCharges || 'Any extra scope is quoted separately.')}<br><strong>Included updates:</strong> ${escapeHTML(product.includedUpdates || 'To be confirmed before ordering.')}</p></div>
    <div class="modal-ctas" style="margin-top:20px"><button type="button" class="button button-quiet" data-payment-product="${escapeHTML(product.id)}">View payment instructions <span>↗</span></button><span class="customer-note">Payment is manual and remains pending until verified.</span></div>${renderRelatedDemos(product)}`;
  }

  function openProduct(id) {
    const product = getProduct(id);
    if (!product) return;
    state.selectedProduct = product;
    $('#product-modal-content').innerHTML = renderProductDetails(product);
    openDialog($('#product-modal'));
  }

  function populateEnquiryChoices(product, packageItem, demoItem = null) {
    state.selectedDemo = demoItem || null;
    const codeSelect = $('#enquiry-product-code');
    const packageSelect = $('#enquiry-package');
    const priceSelect = $('#enquiry-price');
    const demoCategorySelect = $('#enquiry-demo-category');
    const demoSelect = $('#enquiry-demo-design');
    fillDemoCategorySelect(demoCategorySelect, demoItem?.category || demoCategorySelect?.value || '', false);
    const activeDemoCategory = demoItem?.category || demoCategorySelect?.value || '';
    const matchingDemos = state.demos.filter(item => !activeDemoCategory || item.category === activeDemoCategory);
    if (demoSelect) demoSelect.innerHTML = '<option value="">Choose a demo design</option>' + matchingDemos.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)}</option>`).join('');
    if (demoItem && demoSelect) demoSelect.value = demoItem.id;
    const businessType = $('#enquiry-business-type');
    if (businessType && demoItem) businessType.value = (getDemoCategory(demoItem.category)?.name || demoItem.category);
    const productOptions = state.products.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.id)} — ${escapeHTML(item.name)}</option>`).join('');
    codeSelect.innerHTML = '<option value="">General enquiry / choose a product</option>' + productOptions;
    const chosenCode = product?.id || packageItem?.productCode || '';
    codeSelect.value = chosenCode;
    const relevantPackages = state.pricing.filter(item => !item.productCode || !chosenCode || item.productCode === chosenCode);
    packageSelect.innerHTML = '<option value="">Choose a package</option>' + relevantPackages.map(item => `<option value="${escapeHTML(item.name)} — ${escapeHTML(item.type)}" data-price="${Number(item.price)}" data-validity="${escapeHTML(item.validity || '')}">${escapeHTML(item.name)} — ${escapeHTML(item.type)}</option>`).join('');
    if (packageItem) packageSelect.value = `${packageItem.name} — ${packageItem.type}`;
    else if (product?.packageName) {
      const match = [...packageSelect.options].find(option => option.value.startsWith(product.packageName));
      if (match) packageSelect.value = match.value;
    }
    const currentProduct = getProduct(chosenCode);
    const priceOptions = [];
    if (currentProduct) priceOptions.push({ value: `${money(currentProduct.price)} / ${currentProduct.billingPeriod}`, label: `${money(currentProduct.price)} / ${currentProduct.billingPeriod}` });
    [...packageSelect.options].slice(1).forEach(option => { if (option.dataset.price) priceOptions.push({ value: `${money(option.dataset.price)} / ${option.dataset.validity}`, label: `${money(option.dataset.price)} / ${option.dataset.validity}` }); });
    priceSelect.innerHTML = '<option value="">Choose a displayed price</option>' + priceOptions.map(item => `<option value="${escapeHTML(item.value)}">${escapeHTML(item.label)}</option>`).join('');
    const desiredPrice = packageItem ? `${money(packageItem.price)} / ${packageItem.validity}` : currentProduct ? `${money(currentProduct.price)} / ${currentProduct.billingPeriod}` : '';
    if (desiredPrice) priceSelect.value = desiredPrice;
    codeSelect.onchange = () => { state.selectedProduct = getProduct(codeSelect.value) || null; state.selectedPackage = null; populateEnquiryChoices(state.selectedProduct, null); };
    packageSelect.onchange = () => {
      const option = packageSelect.selectedOptions[0];
      if (option?.dataset.price) { const candidate = `${money(option.dataset.price)} / ${option.dataset.validity}`; if ([...priceSelect.options].some(item => item.value === candidate)) priceSelect.value = candidate; }
    };
    if (demoCategorySelect) demoCategorySelect.onchange = () => {
      const selectedCategory = demoCategorySelect.value;
      const category = getDemoCategory(selectedCategory);
      if (businessType && category) businessType.value = category.name;
      const list = state.demos.filter(item => item.category === selectedCategory);
      if (demoSelect) demoSelect.innerHTML = '<option value="">Choose a demo design</option>' + list.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)}</option>`).join('');
      state.selectedDemo = null;
    };
    if (demoSelect) demoSelect.onchange = () => {
      const selected = getDemo(demoSelect.value) || null;
      state.selectedDemo = selected;
      if (selected) {
        const selectedProduct = getProduct(selected.productCode) || state.products.find(item => item.category === selected.productCategory) || product || null;
        const selectedPackage = selectedProduct ? state.pricing.find(item => item.productCode === selectedProduct.id && item.availability === 'available') || null : null;
        populateEnquiryChoices(selectedProduct, selectedPackage, selected);
        state.selectedProduct = selectedProduct;
        state.selectedPackage = selectedPackage;
      }
    };
  }

  function openEnquiry(product, packageItem, demoItem = null) {
    state.selectedProduct = product || null;
    state.selectedPackage = packageItem || null;
    state.selectedDemo = demoItem || null;
    const form = $('#enquiry-form');
    form.reset();
    populateEnquiryChoices(product, packageItem, demoItem);
    $('#enquiry-status').textContent = '';
    $('#enquiry-status').className = 'form-status';
    $('#enquiry-submit').disabled = false;
    $('#enquiry-submit').textContent = 'Send enquiry ↗';
    openDialog($('#enquiry-modal'));
    setTimeout(() => $('[name="customer_name"]', form)?.focus(), 30);
  }

  function displayPrice(item) { return item ? money(item.price) : 'To be confirmed'; }

  function renderPayment(product, packageItem) {
    const itemName = product?.name || packageItem?.name || 'Selected package';
    const code = product?.id || packageItem?.productCode || '';
    const amount = product?.price ?? packageItem?.price;
    const validity = product?.billingPeriod || packageItem?.validity || 'To be confirmed';
    $('#payment-summary').innerHTML = `<div><strong>${escapeHTML(itemName)}</strong><small>${escapeHTML(code)} · ${escapeHTML(validity)}</small></div><b>${escapeHTML(displayPrice({ price: amount }))}</b>`;
    const paymentUrl = String(packageItem?.paymentUrl || product?.paymentUrl || '').trim();
    let safePaymentUrl = '';
    try { const parsed = new URL(paymentUrl); if (parsed.protocol === 'https:') safePaymentUrl = parsed.href; } catch { safePaymentUrl = ''; }
    $('#payment-link-wrap').innerHTML = safePaymentUrl ? `<a class="button button-primary button-full" href="${escapeHTML(safePaymentUrl)}" target="_blank" rel="noopener noreferrer">Continue to verified payment link ↗</a><p class="customer-note">Payment confirmation is still subject to the provider/owner verification flow.</p>` : '';
    $('#payment-instructions').textContent = CONFIG.PAYMENT_INSTRUCTIONS || 'Please confirm the package and amount with DIGICARD before making a payment.';
    if (CONFIG.BANK_PAYMENT_DETAILS) $('#payment-instructions').textContent += `\n\n${CONFIG.BANK_PAYMENT_DETAILS}`;
    const qrWrap = $('#payment-qr-wrap');
    const qrUrl = typeof CONFIG.PAYMENT_QR_IMAGE === 'string' ? CONFIG.PAYMENT_QR_IMAGE.trim() : '';
    const upiId = typeof CONFIG.UPI_ID === 'string' ? CONFIG.UPI_ID.trim() : '';
    let safeQr = '';
    if (qrUrl) { try { const parsedQr = new URL(qrUrl, window.location.href); if (['http:', 'https:'].includes(parsedQr.protocol)) safeQr = parsedQr.href; } catch { safeQr = ''; } }
    qrWrap.querySelector('img')?.remove();
    qrWrap.querySelector('.qr-placeholder')?.remove();
    if (safeQr) {
      const img = document.createElement('img'); img.src = safeQr; img.alt = 'Configured UPI payment QR code'; img.loading = 'lazy'; qrWrap.prepend(img);
    } else {
      const placeholder = document.createElement('div'); placeholder.className = 'qr-placeholder'; placeholder.innerHTML = '<span>QR</span><small>QR code will appear<br>when configured</small>'; qrWrap.prepend(placeholder);
    }
    $('#upi-value').textContent = upiId || 'UPI ID not configured';
    $('#copy-upi').disabled = !upiId;
    $('#payment-product-code').value = code;
    $('#payment-amount').value = Number.isFinite(Number(amount)) ? String(amount) : '';
    $('#payment-reference-form').reset();
    $('#payment-product-code').value = code;
    $('#payment-amount').value = Number.isFinite(Number(amount)) ? String(amount) : '';
    $('#payment-status').textContent = '';
    $('#payment-status').className = 'form-status';
    $('#payment-submit').disabled = false;
  }

  function openPayment(product, packageItem) {
    renderPayment(product, packageItem);
    closeDialog($('#product-modal'));
    openDialog($('#payment-modal'));
  }

  function selectedMode(product) {
    const mode = product?.enquiryMode || CONFIG.ENQUIRY_MODE || 'email';
    return ['email', 'whatsapp', 'both'].includes(mode) ? mode : 'email';
  }

  function whatsappHref(data) {
    const number = String(CONFIG.WHATSAPP_NUMBER || '').replace(/\D/g, '');
    if (!number) return '';
    const message = [
      `DIGICARD enquiry — ${data.product_code || 'General enquiry'}`,
      `Name: ${data.customer_name || ''}`,
      `Phone: ${data.phone || ''}`,
      `Email: ${data.email || ''}`,
      `Business / Event: ${data.business_event_type || ''}`,
      `Package: ${data.selected_package || ''}`,
      `Displayed price: ${data.displayed_price || ''}`,
      `Message: ${data.customer_message || ''}`
    ].join('\n');
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }

  async function submitToWeb3Forms(data, subject) {
    const accessKey = String(CONFIG.WEB3FORMS_ACCESS_KEY || '').trim();
    if (!accessKey) throw new Error('Email enquiry is not configured yet. The site owner must add the Web3Forms access key in js/config.js before enquiries can be sent.');
    const payload = { access_key: accessKey, subject, from_name: CONFIG.BUSINESS_NAME || 'DIGICARD', ...data, botcheck: '' };
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload)
    });
    let result;
    try { result = await response.json(); } catch { throw new Error('The email service returned an unreadable response. Please retry.'); }
    if (!response.ok || result.success !== true) throw new Error(result.message || 'The enquiry could not be submitted. Please retry or contact the site owner.');
    return result;
  }

  function setFormStatus(node, message, type = '') {
    node.textContent = message;
    node.className = `form-status ${type}`.trim();
  }

  async function handleEnquirySubmit(event) {
    event.preventDefault();
    if (state.enquiryBusy) return;
    const form = event.currentTarget;
    const status = $('#enquiry-status');
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    if (String(formData.get('botcheck') || '').trim()) return;
    const data = Object.fromEntries(formData.entries());
    const submittedDemo = getDemo(data.selected_demo) || state.selectedDemo;
    if (submittedDemo) {
      data.selected_demo = submittedDemo.name;
      data.demo_category = getDemoCategory(submittedDemo.category)?.name || submittedDemo.category;
    }
    const product = state.selectedProduct;
    const mode = selectedMode(product);
    const waUrl = whatsappHref(data);
    if ((mode === 'whatsapp' || mode === 'both') && !waUrl) {
      setFormStatus(status, 'WhatsApp mode is selected, but the owner has not configured a WhatsApp number in js/config.js.', 'error');
      return;
    }
    if (mode === 'whatsapp') {
      window.location.href = waUrl;
      return;
    }
    state.enquiryBusy = true;
    const submit = $('#enquiry-submit');
    submit.disabled = true;
    submit.textContent = 'Sending securely…';
    setFormStatus(status, 'Submitting your enquiry…');
    const code = data.product_code || 'GENERAL';
    const name = String(data.customer_name || '').trim().replace(/[\r\n|]+/g, ' ');
    try {
      await submitToWeb3Forms(data, `DIGICARD NEW ENQUIRY | ${code} | ${name}`);
      setFormStatus(status, 'Your enquiry has been sent successfully. Thank you — the DIGICARD team can now follow up using the contact details you provided.', 'success');
      submit.textContent = 'Enquiry sent ✓';
      if (mode === 'both' && waUrl) {
        const link = document.createElement('a'); link.href = waUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.className = 'text-link'; link.textContent = 'Continue in WhatsApp ↗';
        status.append(document.createElement('br'), link);
      }
    } catch (error) {
      setFormStatus(status, error.message || 'Something went wrong. Please retry.', 'error');
      submit.disabled = false;
      submit.textContent = 'Retry enquiry ↗';
    } finally {
      state.enquiryBusy = false;
    }
  }

  async function handlePaymentSubmit(event) {
    event.preventDefault();
    if (state.paymentBusy) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    if (String(formData.get('botcheck') || '').trim()) return;
    const data = Object.fromEntries(formData.entries());
    data.payment_status = 'Pending Verification';
    const status = $('#payment-status');
    const submit = $('#payment-submit');
    state.paymentBusy = true;
    submit.disabled = true;
    submit.textContent = 'Submitting…';
    setFormStatus(status, 'Emailing the payment reference…');
    try {
      const code = String(data.product_code || 'UNKNOWN').trim();
      const name = String(data.customer_name || '').trim().replace(/[\r\n|]+/g, ' ');
      await submitToWeb3Forms(data, `DIGICARD PAYMENT REFERENCE | ${code} | ${name}`);
      setFormStatus(status, 'Payment reference submitted. Status remains Pending Verification until the owner checks the transaction.', 'success');
      submit.textContent = 'Reference submitted ✓';
    } catch (error) {
      setFormStatus(status, error.message || 'Could not submit the reference. Please retry.', 'error');
      submit.disabled = false;
      submit.textContent = 'Retry payment reference ↗';
    } finally {
      state.paymentBusy = false;
    }
  }

  function initStoreEvents() {
    $('#product-search')?.addEventListener('input', event => { state.query = event.target.value; renderProducts(); });
    $('#price-filter')?.addEventListener('change', event => { state.priceRange = event.target.value; renderProducts(); });
    $('#sort-products')?.addEventListener('change', event => { state.sort = event.target.value; renderProducts(); });
    $('#gallery-category-select')?.addEventListener('change', event => { state.galleryCategory = event.target.value; renderDemoGrid($('#demo-gallery-grid'), state.galleryCategory, $('#gallery-results-count')); });
    $('#store-demo-category')?.addEventListener('change', event => { state.storeDemoCategory = event.target.value; renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory); });
    ['#demo-gallery-grid', '#store-demo-preview-grid'].forEach(selector => $(selector)?.addEventListener('click', event => {
      const button = event.target.closest('[data-request-demo]');
      if (!button) return;
      const demo = getDemo(button.dataset.requestDemo);
      if (!demo) return;
      const product = getProduct(demo.productCode) || state.products.find(item => item.category === demo.productCategory) || null;
      const packageItem = state.pricing.find(item => product && item.productCode === product.id && item.availability === 'available') || null;
      openEnquiry(product, packageItem, demo);
    }));
    $$('.filter-chip').forEach(chip => chip.addEventListener('click', () => { state.category = chip.dataset.filter; renderProducts(); }));
    $$('[data-category-link]').forEach(link => link.addEventListener('click', () => { state.category = link.dataset.categoryLink; setTimeout(renderProducts, 0); }));
    $('#product-grid')?.addEventListener('pointermove', event => {
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
      const card = event.target.closest('.product-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty('--glow-x', `${Math.round(x * 100)}%`);
      card.style.setProperty('--glow-y', `${Math.round(y * 100)}%`);
      card.style.setProperty('--tilt-x', `${((x - .5) * 1.5).toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${((.5 - y) * 1.5).toFixed(2)}deg`);
    });
    $('#product-grid')?.addEventListener('pointerleave', event => {
      const card = event.target.closest('.product-card');
      if (card) { card.style.removeProperty('--tilt-x'); card.style.removeProperty('--tilt-y'); }
    }, true);
    $('#product-grid')?.addEventListener('click', event => {
      const view = event.target.closest('[data-view-product]');
      const request = event.target.closest('[data-request-product]');
      const clear = event.target.closest('[data-clear-filters]');
      if (view) openProduct(view.dataset.viewProduct);
      else if (request) openEnquiry(getProduct(request.dataset.requestProduct), null);
      else if (clear) { state.category = 'all'; state.query = ''; state.priceRange = 'all'; state.sort = 'featured'; $('#product-search').value = ''; $('#price-filter').value = 'all'; $('#sort-products').value = 'featured'; renderProducts(); }
    });
    $('#product-modal-content')?.addEventListener('click', event => {
      const request = event.target.closest('[data-modal-request]');
      const payment = event.target.closest('[data-payment-product]');
      if (request) openEnquiry(getProduct(request.dataset.modalRequest), null);
      if (payment) openPayment(getProduct(payment.dataset.paymentProduct), null);
    });
    $('#pricing-grid')?.addEventListener('click', event => {
      const button = event.target.closest('[data-pricing-request]');
      if (button) {
        const item = getPackage(button.dataset.pricingRequest);
        const product = item?.productCode ? getProduct(item.productCode) : null;
        openEnquiry(product, item);
      }
    });
    $('#enquiry-form')?.addEventListener('submit', handleEnquirySubmit);
    $('#payment-reference-form')?.addEventListener('submit', handlePaymentSubmit);
    $('#copy-upi')?.addEventListener('click', async () => {
      const upi = String(CONFIG.UPI_ID || '').trim();
      if (!upi) return;
      const button = $('#copy-upi');
      try {
        await navigator.clipboard.writeText(upi);
        button.textContent = 'Copied ✓';
        setTimeout(() => { button.innerHTML = 'Copy UPI ID <span>⧉</span>'; }, 1800);
      } catch { setFormStatus($('#payment-status'), 'Could not copy automatically. Please select the UPI ID and copy it manually.', 'error'); }
    });
    const shareUrl = () => window.location.href.split('#')[0];
    $('[data-share-copy]')?.addEventListener('click', async event => { const button = event.currentTarget; try { await navigator.clipboard.writeText(shareUrl()); button.textContent = 'Copied ✓'; } catch { button.textContent = 'Copy unavailable'; } });
    $('[data-share-native]')?.addEventListener('click', async event => { const button = event.currentTarget; const data = { title: document.title, text: 'Explore premium digital cards, business websites and event invitations from DIGICARD.', url: shareUrl() }; try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(shareUrl()); button.textContent = 'Copied ✓'; } } catch { /* A dismissed share sheet is not an error. */ } });
    const shareLink = encodeURIComponent(shareUrl());
    const whats = $('[data-share-whatsapp]'); if (whats) whats.href = `https://wa.me/?text=${encodeURIComponent('Explore DIGICARD: ' + shareUrl())}`;
    const facebook = $('[data-share-facebook]'); if (facebook) facebook.href = `https://www.facebook.com/sharer/sharer.php?u=${shareLink}`;
    const search = $('#product-search');
    document.addEventListener('keydown', event => {
      if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault(); search?.focus();
      }
    });
  }

  async function init() {
    initNavigation(); initDialogs(); initReveal(); initStoreEvents();
    $('#current-year').textContent = String(new Date().getFullYear());
    const [productsResult, pricingResult, demoResult, categoryResult] = await Promise.allSettled([loadJSON(PRODUCTS_URL), loadJSON(PRICING_URL), loadJSON(DEMOS_URL), loadJSON(new URL('data/demo-categories.json', BASE_URL).href)]);
    if (productsResult.status === 'fulfilled' && Array.isArray(productsResult.value)) {
      state.products = productsResult.value;
      renderProducts();
    } else {
      $('#product-grid').innerHTML = '<div class="empty-state"><strong>Collection unavailable.</strong><p>Please check the product JSON file and reload this page.</p></div>';
      $('#product-grid').setAttribute('aria-busy', 'false');
    }
    if (pricingResult.status === 'fulfilled' && Array.isArray(pricingResult.value)) {
      state.pricing = pricingResult.value;
    } else {
      $('#pricing-grid').innerHTML = '<div class="empty-state">Pricing could not be loaded. Please check data/pricing.json.</div>';
    }
    if (categoryResult.status === 'fulfilled' && Array.isArray(categoryResult.value)) state.demoCategories = categoryResult.value;
    if (demoResult.status === 'fulfilled' && Array.isArray(demoResult.value.demos)) {
      state.demos = demoResult.value.demos;
      if (Array.isArray(demoResult.value.categories)) state.demoCategories = demoResult.value.categories;
    }
    renderDemoBrowsers();
    renderProducts();
    renderPricing();
  }

  document.addEventListener('DOMContentLoaded', init, { once: true });
})();
