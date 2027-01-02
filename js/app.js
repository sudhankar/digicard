(() => {
  'use strict';

  const CONFIG = window.DIGICARD_CONFIG || {};
  const BASE_URL = window.DIGICARD_BASE_URL || new URL('../', document.currentScript.src).href;
  const PRODUCTS_URL = new URL('data/products.json', BASE_URL).href;
  const PRICING_URL = new URL('data/pricing.json', BASE_URL).href;
  const DEMOS_URL = new URL('data/demos.json', BASE_URL).href;
  const assetUrl = path => new URL(String(path || '').replace(/^\/+/, ''), BASE_URL).href;
  const state = { products: [], pricing: [], demoCategories: [], demos: [], category: 'all', query: '', priceRange: 'all', sort: 'featured', galleryCategory: 'all', storeDemoCategory: 'all', selectedProduct: null, selectedPackage: null, selectedDemo: null, enquiryOpenedAt: 0, enquiryBusy: false, paymentBusy: false };
  const REQUEST_BUSINESS_CATEGORIES = [
    { id: 'request-clothing-store', name: 'Clothing & Garments / Boutique' },
    { id: 'request-kirana-general-store', name: 'Kirana & General Store' },
    { id: 'request-grocery-supermarket', name: 'Grocery & Supermarket' },
    { id: 'request-mobile-electronics', name: 'Mobile & Electronics Shop' },
    { id: 'request-medical-pharmacy', name: 'Medical & Pharmacy Store' },
    { id: 'request-hardware-electrical', name: 'Hardware & Electrical Shop' },
    { id: 'request-jewellery', name: 'Jewellery & Accessories' },
    { id: 'request-gift-stationery', name: 'Gift & Stationery Shop' },
    { id: 'request-furniture-home', name: 'Furniture & Home Decor' },
    { id: 'request-bakery-sweets', name: 'Bakery & Sweets Shop' },
    { id: 'request-automobile-garage', name: 'Automobile, Garage & Service Centre' },
    { id: 'request-gym-fitness', name: 'Gym & Fitness Centre' },
    { id: 'request-travel-tours', name: 'Travel & Tours' },
    { id: 'request-other-business', name: 'Other — add your category', custom: true }
  ];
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

  function getRequestBusinessCategory(id) { return REQUEST_BUSINESS_CATEGORIES.find(item => item.id === id); }

  function getDemo(id) { return state.demos.find(item => item.id === id); }

  function demosForCategory(categoryId) { return state.demos.filter(item => categoryId === 'all' || item.category === categoryId); }

  function fillDemoCategorySelect(select, selected = 'all', includeAll = true) {
    if (!select) return;
    const counts = state.demos.reduce((acc, item) => { acc[item.category] = (acc[item.category] || 0) + 1; return acc; }, {});
    const options = includeAll ? '<option value="all">All categories</option>' : '<option value="">Choose category</option>';
    const demoOptions = state.demoCategories.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)}${includeAll ? ` (${counts[item.id] || 0})` : ''}</option>`).join('');
    const requestOptions = includeAll ? '' : `<optgroup label="More business categories">${REQUEST_BUSINESS_CATEGORIES.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)}</option>`).join('')}</optgroup>`;
    select.innerHTML = options + demoOptions + requestOptions;
    if ([...select.options].some(option => option.value === selected)) select.value = selected;
  }

  function demoPriceValue(demo) {
    if (demo && demo.priceOverride != null && Number.isFinite(Number(demo.priceOverride))) return Number(demo.priceOverride);
    const pkg = state.pricing.find(item => item.productCode === demo.productCode && item.availability === 'available');
    if (pkg) return Number(pkg.price);
    const product = getProduct(demo.productCode);
    return product ? Number(product.price) : NaN;
  }

  function demoPriceLabel(demo) {
    if (demo.priceOverride != null && Number.isFinite(Number(demo.priceOverride))) {
      return `${money(demo.priceOverride)} / ${demo.validityOverride || 'package'}${demo.packageNameOverride ? ` · ${demo.packageNameOverride}` : ''}`;
    }
    const pkg = state.pricing.find(item => item.productCode === demo.productCode && item.availability === 'available');
    if (pkg) return `${money(pkg.price)} / ${pkg.validity} · ${pkg.name}`;
    const product = getProduct(demo.productCode);
    return product ? `${money(product.price)} / ${product.billingPeriod}` : 'Price on request';
  }

  function filteredDemos(categoryId = 'all') {
    let list = demosForCategory(categoryId);
    if (state.category === 'business-card') list = list.filter(item => item.group === 'business' && item.hasBusinessCardOG);
    else if (state.category === 'mini-website') list = list.filter(item => item.productCategory === 'mini-website' && item.group !== 'event');
    else if (state.category === 'event-invitation') list = list.filter(item => item.productCategory === 'event-invitation' || item.group === 'event');
    const query = state.query.trim().toLowerCase();
    if (query) list = list.filter(item => {
      const category = getDemoCategory(item.category);
      return [item.name, item.demoCode, item.id, item.productCode, item.description, item.category, category?.name]
        .filter(Boolean).join(' ').toLowerCase().includes(query);
    });
    if (state.priceRange === 'under-1000') list = list.filter(item => demoPriceValue(item) < 1000);
    if (state.priceRange === '1000-2000') list = list.filter(item => demoPriceValue(item) >= 1000 && demoPriceValue(item) <= 2000);
    if (state.priceRange === 'over-2000') list = list.filter(item => demoPriceValue(item) > 2000);
    if (state.sort === 'price-asc') list.sort((a,b) => demoPriceValue(a) - demoPriceValue(b));
    else if (state.sort === 'price-desc') list.sort((a,b) => demoPriceValue(b) - demoPriceValue(a));
    else if (state.sort === 'name') list.sort((a,b) => a.name.localeCompare(b.name));
    return list;
  }

  function renderDemoCard(demo) {
    const category = getDemoCategory(demo.category) || demo;
    const isBusiness = demo.group === 'business' || category.group === 'business';
    const ogBadge = (demo.hasBusinessCardOG ?? category.hasBusinessCardOG) ? '<span class="demo-og-pill">Visiting-card OG preview</span>' : '<span class="demo-og-pill">Social preview included</span>';
    const designCode = demo.demoCode || 'Code generated at build';
    return `<article class="demo-gallery-card demo-registry-card reveal">
      <div class="demo-card-visual" aria-hidden="true"><span class="demo-visual-monogram">${escapeHTML((category.name || demo.name || 'D').slice(0,1).toUpperCase())}</span><span class="demo-visual-lines"><i></i><i></i><i></i></span><small>${isBusiness ? 'BUSINESS WEBSITE' : 'EVENT EXPERIENCE'}</small></div>
      <div class="demo-card-type">${escapeHTML(category.name || category.id)} · ${isBusiness ? 'Business' : 'Event'}</div>
      <div class="demo-design-code"><span>DESIGN CODE</span><strong>${escapeHTML(designCode)}</strong></div>
      <strong>${escapeHTML(demo.name)}</strong><p>${escapeHTML(demo.description || category.description || '')}</p>
      <div class="demo-meta-row">${ogBadge}<span class="demo-price-hint">${escapeHTML(demoPriceLabel(demo))}</span></div>
      <div class="demo-card-actions"><a class="button button-secondary" href="${escapeHTML(assetUrl(demo.url))}" target="_blank" rel="noopener noreferrer">View Preview ↗</a><button class="button button-primary" type="button" data-request-demo="${escapeHTML(demo.id)}">Choose This Design</button></div>
    </article>`;
  }

  function renderDemoGrid(target, categoryId, countTarget, applyFilters = false) {
    if (!target) return;
    const list = applyFilters ? filteredDemos(categoryId) : demosForCategory(categoryId);
    target.innerHTML = list.length ? list.map(demo => renderDemoCard(demo)).join('') : '<div class="empty-state"><strong>No designs match your selection.</strong><p>Try another search or budget, or reset the catalogue filters.</p><button type="button" class="button button-secondary" data-clear-demo-filters>Clear filters</button></div>';
    if (countTarget) countTarget.textContent = `${list.length} ${list.length === 1 ? 'design' : 'designs'} found`;
    target.querySelectorAll('.reveal').forEach(item => item.classList.add('is-visible'));
  }

  function renderDemoCategoryDirectory() {
    const target = $('#demo-category-directory');
    if (!target) return;
    const counts = state.demos.reduce((acc, item) => { acc[item.category] = (acc[item.category] || 0) + 1; return acc; }, {});
    target.innerHTML = state.demoCategories.map(category => `<button type="button" class="demo-category-tile" data-browse-category="${escapeHTML(category.id)}"><span>${escapeHTML(category.group === 'event' ? 'EVENT / OCCASION' : 'BUSINESS')}</span><strong>${escapeHTML(category.name)}</strong><small>${counts[category.id] || 0} ${(counts[category.id] || 0) === 1 ? 'design' : 'designs'}</small><b>Browse designs ↗</b></button>`).join('') + `<button type="button" class="demo-category-tile" data-request-custom-category><span>ANY BUSINESS / PROFESSION</span><strong>Your category not listed?</strong><small>Kirana, garments, general store or any other business</small><b>Request a custom category ↗</b></button>`;
  }

  function renderDemoBrowsers() {
    fillDemoCategorySelect($('#store-demo-category'), state.storeDemoCategory);
    renderDemoCategoryDirectory();
    renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory, $('#store-demo-results-count'), true);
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

  let modalScrollY = 0;

  function lockPageScroll() {
    if (document.body.classList.contains('modal-open')) return;
    modalScrollY = window.scrollY || window.pageYOffset || 0;
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
    document.body.style.setProperty('--modal-scroll-top', `${-modalScrollY}px`);
  }

  function unlockPageScroll() {
    if ($('dialog[open]')) return;
    document.documentElement.classList.remove('modal-open');
    document.body.classList.remove('modal-open');
    document.body.style.removeProperty('--modal-scroll-top');
    window.scrollTo(0, modalScrollY);
  }

  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    lockPageScroll();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    syncModalVisualViewport();
  }

  function closeDialog(dialog, keepPageLocked = false) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    if (!keepPageLocked) unlockPageScroll();
  }

  let modalViewportSyncFrame = 0;

  function syncModalVisualViewport() {
    // Pinch-zoom can fire visualViewport events many times per frame. The
    // main page does not need these measurements; only an open dialog does.
    if (!$('dialog[open]') || !window.visualViewport || modalViewportSyncFrame) return;

    modalViewportSyncFrame = window.requestAnimationFrame(() => {
      modalViewportSyncFrame = 0;
      const activeDialog = $('dialog[open]');
      const viewport = window.visualViewport;
      if (!activeDialog || !viewport) return;

      const root = document.documentElement;
      const measurements = [
        ['--modal-visual-left', viewport.offsetLeft],
        ['--modal-visual-top', viewport.offsetTop],
        ['--modal-visual-width', viewport.width],
        ['--modal-visual-height', viewport.height]
      ];

      // Avoid invalidating layout when a browser reports an unchanged value.
      measurements.forEach(([property, measurement]) => {
        const value = `${Math.round(measurement * 100) / 100}px`;
        if (root.style.getPropertyValue(property) !== value) {
          root.style.setProperty(property, value);
        }
      });
    });
  }

  function initDialogs() {
    window.visualViewport?.addEventListener('resize', syncModalVisualViewport, { passive: true });
    window.visualViewport?.addEventListener('scroll', syncModalVisualViewport, { passive: true });
    $$('dialog').forEach(dialog => {
      $('.modal-close', dialog)?.addEventListener('click', () => closeDialog(dialog));
      dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(dialog); });
      dialog.addEventListener('close', unlockPageScroll);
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
    const designCodeInput = $('#enquiry-demo-code');
    fillDemoCategorySelect(demoCategorySelect, demoItem?.category || demoCategorySelect?.value || '', false);
    const activeDemoCategory = demoItem?.category || demoCategorySelect?.value || '';
    const requestedCategory = getRequestBusinessCategory(activeDemoCategory);
    const matchingDemos = state.demos.filter(item => !activeDemoCategory || item.category === activeDemoCategory);
    if (demoSelect) {
      demoSelect.innerHTML = requestedCategory
        ? '<option value="">No ready-made demo yet — request a custom design</option>'
        : '<option value="">Choose a demo design</option>' + matchingDemos.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.demoCode || item.id)} — ${escapeHTML(item.name)}</option>`).join('');
      demoSelect.disabled = Boolean(requestedCategory);
    }
    if (demoItem && demoSelect) demoSelect.value = demoItem.id;
    if (designCodeInput) designCodeInput.value = demoItem?.demoCode || '';
    const businessType = $('#enquiry-business-type');
    const businessTypeLabel = $('#enquiry-business-type-label');
    if (businessType) {
      businessType.required = Boolean(requestedCategory?.custom);
      businessType.placeholder = requestedCategory?.custom ? 'Enter your category, e.g. Kirana, boutique, hardware shop' : 'e.g. Kirana, clothing store, general store';
      if (requestedCategory) businessType.value = requestedCategory.custom ? '' : requestedCategory.name;
      else if (demoItem) businessType.value = getDemoCategory(demoItem.category)?.name || demoItem.category;
    }
    if (businessTypeLabel) businessTypeLabel.textContent = requestedCategory?.custom ? 'Enter your business category *' : 'Business / shop category';

    const chosenCode = demoItem?.productCode || product?.id || packageItem?.productCode || '';
    const productOptions = state.products.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.id)} — ${escapeHTML(item.name)}</option>`).join('');
    codeSelect.innerHTML = '<option value="">Choose a product</option>' + productOptions;
    codeSelect.value = chosenCode;
    codeSelect.required = Boolean(demoItem || product || packageItem);
    packageSelect.required = Boolean(demoItem || product || packageItem);
    priceSelect.required = Boolean(demoItem || product || packageItem);

    const relevantPackages = state.pricing.filter(item => item.availability === 'available' && (!chosenCode || item.productCode === chosenCode));
    const customOption = demoItem && demoItem.priceOverride != null && Number.isFinite(Number(demoItem.priceOverride))
      ? `<option value="demo-custom:${escapeHTML(demoItem.id)}" data-price="${Number(demoItem.priceOverride)}" data-validity="${escapeHTML(demoItem.validityOverride || product?.billingPeriod || 'package')}">${escapeHTML(demoItem.packageNameOverride || 'Selected design price')} — ${escapeHTML(money(demoItem.priceOverride))}</option>` : '';
    packageSelect.innerHTML = '<option value="">Choose a package</option>' + customOption + relevantPackages.map(item => `<option value="${escapeHTML(item.id)}" data-product-code="${escapeHTML(item.productCode || '')}" data-price="${Number(item.price)}" data-validity="${escapeHTML(item.validity || '')}">${escapeHTML(item.name)} — ${escapeHTML(item.type)}</option>`).join('');

    let selectedPackageValue = '';
    if (demoItem?.priceOverride != null && Number.isFinite(Number(demoItem.priceOverride))) selectedPackageValue = `demo-custom:${demoItem.id}`;
    else if (packageItem) selectedPackageValue = packageItem.id;
    else if (product?.packageName) selectedPackageValue = relevantPackages.find(item => item.name === product.packageName)?.id || '';
    if (selectedPackageValue && [...packageSelect.options].some(option => option.value === selectedPackageValue)) packageSelect.value = selectedPackageValue;

    const priceOptions = [...packageSelect.options].slice(1).filter(option => option.dataset.price).map(option => ({ value: `${money(option.dataset.price)} / ${option.dataset.validity}`, label: `${money(option.dataset.price)} / ${option.dataset.validity}` }));
    if (!priceOptions.length && product) priceOptions.push({ value: `${money(product.price)} / ${product.billingPeriod}`, label: `${money(product.price)} / ${product.billingPeriod}` });
    priceSelect.innerHTML = '<option value="">Choose a displayed price</option>' + priceOptions.map(item => `<option value="${escapeHTML(item.value)}">${escapeHTML(item.label)}</option>`).join('');
    const selectedOption = packageSelect.selectedOptions[0];
    const desiredPrice = selectedOption?.dataset.price ? `${money(selectedOption.dataset.price)} / ${selectedOption.dataset.validity}` : (product ? `${money(product.price)} / ${product.billingPeriod}` : '');
    if (desiredPrice && [...priceSelect.options].some(option => option.value === desiredPrice)) priceSelect.value = desiredPrice;

    codeSelect.onchange = () => {
      state.selectedProduct = getProduct(codeSelect.value) || null;
      state.selectedPackage = null;
      const retainedDemo = state.selectedDemo && state.selectedDemo.productCode === codeSelect.value ? state.selectedDemo : null;
      populateEnquiryChoices(state.selectedProduct, null, retainedDemo);
    };
    packageSelect.onchange = () => {
      const option = packageSelect.selectedOptions[0];
      const candidate = option?.dataset.price ? `${money(option.dataset.price)} / ${option.dataset.validity}` : '';
      if (candidate && [...priceSelect.options].some(item => item.value === candidate)) priceSelect.value = candidate;
      if (option?.dataset.productCode) {
        codeSelect.value = option.dataset.productCode;
        state.selectedProduct = getProduct(option.dataset.productCode) || state.selectedProduct;
      }
      state.selectedPackage = option && !String(option.value).startsWith('demo-custom:') ? getPackage(option.value) : null;
    };
    if (demoCategorySelect) demoCategorySelect.onchange = () => {
      const selectedCategory = demoCategorySelect.value;
      const category = getDemoCategory(selectedCategory);
      const requestCategory = getRequestBusinessCategory(selectedCategory);
      if (requestCategory) {
        // A request-only category has no ready-made demo/package attached yet.
        // Clear any previously selected demo package to avoid mislabelling the enquiry.
        state.selectedDemo = null;
        state.selectedProduct = null;
        state.selectedPackage = null;
        if (codeSelect) { codeSelect.value = ''; codeSelect.required = false; }
        if (packageSelect) { packageSelect.innerHTML = '<option value="">Choose a package</option>'; packageSelect.required = false; }
        if (priceSelect) { priceSelect.innerHTML = '<option value="">Choose a displayed price</option>'; priceSelect.required = false; }
      }
      if (businessType) {
        businessType.required = Boolean(requestCategory?.custom);
        businessType.placeholder = requestCategory?.custom ? 'Enter your category, e.g. Kirana, boutique, hardware shop' : 'e.g. Kirana, clothing store, general store';
        if (requestCategory) businessType.value = requestCategory.custom ? '' : requestCategory.name;
        else if (category) businessType.value = category.name;
        else businessType.value = '';
      }
      if (businessTypeLabel) businessTypeLabel.textContent = requestCategory?.custom ? 'Enter your business category *' : 'Business / shop category';
      const list = state.demos.filter(item => item.category === selectedCategory);
      if (demoSelect) {
        demoSelect.disabled = Boolean(requestCategory);
        demoSelect.innerHTML = requestCategory
          ? '<option value="">No ready-made demo yet — request a custom design</option>'
          : '<option value="">Choose a demo design</option>' + list.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.demoCode || item.id)} — ${escapeHTML(item.name)}</option>`).join('');
      }
      if (designCodeInput) designCodeInput.value = '';
      state.selectedDemo = null;
    };
    if (demoSelect) demoSelect.onchange = () => {
      const selected = getDemo(demoSelect.value) || null;
      if (selected) {
        const selectedProduct = getProduct(selected.productCode) || null;
        const selectedPackage = selected.priceOverride == null ? (state.pricing.find(item => item.productCode === selected.productCode && item.availability === 'available') || null) : null;
        state.selectedProduct = selectedProduct;
        state.selectedPackage = selectedPackage;
        populateEnquiryChoices(selectedProduct, selectedPackage, selected);
      }
    };
  }

  function openEnquiry(product, packageItem, demoItem = null) {
    state.selectedProduct = product || null;
    state.selectedPackage = packageItem || null;
    state.selectedDemo = demoItem || null;
    state.enquiryOpenedAt = Date.now();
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
    closeDialog($('#product-modal'), true);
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
      `DIGICARD enquiry — ${data.demo_code || data.product_code || 'General enquiry'}`,
      `Design: ${data.selected_demo || 'Not selected'}`,
      `Design code: ${data.demo_code || 'Not selected'}`,
      `Product code: ${data.product_code || ''}`,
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
    if (String(formData.get('botcheck') || '').trim() || String(formData.get('company_website') || '').trim()) return;
    if (!state.enquiryOpenedAt || Date.now() - state.enquiryOpenedAt < 5000) {
      setFormStatus(status, 'Please review your selections and details for a few seconds before submitting.', 'error');
      return;
    }
    try {
      const lastSent = Number(localStorage.getItem('digicard_enquiry_last_sent') || 0);
      if (lastSent && Date.now() - lastSent < 60000) {
        setFormStatus(status, 'An enquiry was just submitted from this browser. Please wait one minute before sending another.', 'error');
        return;
      }
    } catch { /* Storage may be disabled; honeypot and timing checks still apply. */ }
    const data = Object.fromEntries(formData.entries());
    const packageSelect = $('#enquiry-package');
    const selectedPackageOption = packageSelect?.selectedOptions?.[0];
    if (selectedPackageOption?.value) {
      data.package_id = selectedPackageOption.value;
      data.selected_package = selectedPackageOption.textContent.trim();
    }
    const submittedDemo = getDemo(data.selected_demo) || state.selectedDemo;
    if (submittedDemo) {
      data.selected_demo = submittedDemo.name;
      data.demo_code = submittedDemo.demoCode || '';
      data.demo_category = getDemoCategory(submittedDemo.category)?.name || submittedDemo.category;
      data.product_code = submittedDemo.productCode || data.product_code;
    } else {
      const requestCategory = getRequestBusinessCategory(data.demo_category);
      const listedCategory = getDemoCategory(data.demo_category);
      if (requestCategory) {
        data.requested_category_option = requestCategory.name;
        if (requestCategory.custom) {
          const customCategoryName = String(data.business_event_type || '').trim();
          data.demo_category = customCategoryName;
          data.custom_business_category = customCategoryName;
          data.business_event_type = customCategoryName;
        } else {
          data.demo_category = requestCategory.name;
          if (!String(data.business_event_type || '').trim()) data.business_event_type = requestCategory.name;
        }
      } else if (listedCategory) {
        data.demo_category = listedCategory.name;
        if (!String(data.business_event_type || '').trim()) data.business_event_type = listedCategory.name;
      } else if (!data.demo_category && String(data.business_event_type || '').trim()) {
        data.demo_category = String(data.business_event_type).trim();
      }
    }
    const product = state.selectedProduct;
    const mode = selectedMode(product);
    const waUrl = whatsappHref(data);
    if ((mode === 'whatsapp' || mode === 'both') && !waUrl) {
      setFormStatus(status, 'WhatsApp mode is selected, but the owner has not configured a WhatsApp number in js/config.js.', 'error');
      return;
    }
    if (mode === 'whatsapp') {
      try { localStorage.setItem('digicard_enquiry_last_sent', String(Date.now())); } catch {}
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
      const designCode = data.demo_code || '';
      await submitToWeb3Forms(data, `DIGICARD NEW ENQUIRY | ${designCode || code} | ${name}`);
      try { localStorage.setItem('digicard_enquiry_last_sent', String(Date.now())); } catch {}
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
    $('#product-search')?.addEventListener('input', event => { state.query = event.target.value; renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory, $('#store-demo-results-count'), true); });
    $('#price-filter')?.addEventListener('change', event => { state.priceRange = event.target.value; renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory, $('#store-demo-results-count'), true); });
    $('#sort-products')?.addEventListener('change', event => { state.sort = event.target.value; renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory, $('#store-demo-results-count'), true); });
    $('#store-demo-category')?.addEventListener('change', event => { state.storeDemoCategory = event.target.value; state.category = 'all'; renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory, $('#store-demo-results-count'), true); });
    $('#demo-category-directory')?.addEventListener('click', event => {
      if (event.target.closest('[data-request-custom-category]')) {
        openEnquiry(null, null);
        const categorySelect = $('#enquiry-demo-category');
        if (categorySelect) {
          categorySelect.value = 'request-other-business';
          categorySelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
        window.setTimeout(() => $('#enquiry-business-type')?.focus(), 90);
        return;
      }
      const button = event.target.closest('[data-browse-category]');
      if (!button) return;
      state.storeDemoCategory = button.dataset.browseCategory;
      state.category = 'all';
      const select = $('#store-demo-category');
      if (select) select.value = state.storeDemoCategory;
      renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory, $('#store-demo-results-count'), true);
      $('#store').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#store-demo-preview-grid')?.addEventListener('click', event => {
      if (event.target.closest('[data-clear-demo-filters]')) {
        state.query = ''; state.priceRange = 'all'; state.sort = 'featured'; state.category = 'all'; state.storeDemoCategory = 'all';
        if ($('#product-search')) $('#product-search').value = '';
        if ($('#price-filter')) $('#price-filter').value = 'all';
        if ($('#sort-products')) $('#sort-products').value = 'featured';
        if ($('#store-demo-category')) $('#store-demo-category').value = 'all';
        renderDemoGrid($('#store-demo-preview-grid'), 'all', $('#store-demo-results-count'), true);
        return;
      }
      const button = event.target.closest('[data-request-demo]');
      if (!button) return;
      const demo = getDemo(button.dataset.requestDemo);
      if (!demo) return;
      const product = getProduct(demo.productCode) || null;
      const packageItem = demo.priceOverride != null ? null : (state.pricing.find(item => product && item.productCode === product.id && item.availability === 'available') || null);
      openEnquiry(product, packageItem, demo);
    });
    $$('.filter-chip').forEach(chip => chip.addEventListener('click', () => { state.category = chip.dataset.filter; renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory, $('#store-demo-results-count'), true); }));
    $$('[data-category-link]').forEach(link => link.addEventListener('click', () => { state.category = link.dataset.categoryLink; state.storeDemoCategory = 'all'; const select = $('#store-demo-category'); if (select) select.value = 'all'; renderDemoGrid($('#store-demo-preview-grid'), 'all', $('#store-demo-results-count'), true); }));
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
      else if (clear) { state.category = 'all'; state.query = ''; state.priceRange = 'all'; state.sort = 'featured'; $('#product-search').value = ''; $('#price-filter').value = 'all'; $('#sort-products').value = 'featured'; renderProducts(); renderDemoGrid($('#store-demo-preview-grid'), state.storeDemoCategory, $('#store-demo-results-count'), true); }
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
      const productGrid = $('#product-grid');
      if (productGrid) { productGrid.innerHTML = '<div class="empty-state"><strong>Collection unavailable.</strong><p>Please check the product JSON file and reload this page.</p></div>'; productGrid.setAttribute('aria-busy', 'false'); }
      console.error('DIGICARD product catalogue could not be loaded:', productsResult.reason);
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
