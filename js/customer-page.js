(() => {
  'use strict';
  const script = document.currentScript;
  const configPath = script?.dataset.config;
  const templateType = script?.dataset.template || 'business-card';
  const CONFIG = window.DIGICARD_CONFIG || {};
  const BASE_URL = window.DIGICARD_BASE_URL || (script ? new URL('../', script.src).href : new URL('./', location.href).href);
  const root = document.getElementById('customer-root');
  if (!root || !configPath) return;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (value, protocols = ['https:', 'http:']) => {
    if (!value || typeof value !== 'string') return '';
    try { const parsed = new URL(value, location.href); return protocols.includes(parsed.protocol) ? parsed.href : ''; }
    catch { return ''; }
  };
  const compact = value => String(value || '').trim();

  function updateMeta(data, title) {
    document.title = title || data.metaTitle || data.businessName || data.eventTitle || 'DIGICARD';
    const description = data.metaDescription || data.description || 'A digital experience by DIGICARD.';
    const setMeta = (selector, attr, value) => {
      let node = document.head.querySelector(selector);
      if (!node) { node = document.createElement('meta'); document.head.append(node); }
      node.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', document.title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:type"]', 'content', 'website');
    setMeta('meta[property="og:url"]', 'content', location.href);
    setMeta('meta[name="twitter:card"]', 'content', 'summary_large_image');
    let image = new URL('assets/og-card-template.png', BASE_URL).href;
    if (compact(data.ogImage)) { try { const candidate = new URL(compact(data.ogImage), BASE_URL); if (['https:', 'http:'].includes(candidate.protocol)) image = candidate.href; } catch { /* Keep the branded template fallback. */ } }
    if (image) {
      setMeta('meta[property="og:image"]', 'content', image);
      setMeta('meta[name="twitter:image"]', 'content', image);
      setMeta('meta[property="og:image:width"]', 'content', '1200');
      setMeta('meta[property="og:image:height"]', 'content', '630');
    }
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
    canonical.href = location.href.split('#')[0];
  }

  function templateNotice() {
    return `<div class="container" style="padding-top:14px"><p class="customer-note" style="padding:10px 13px;border:1px dashed rgba(130,181,245,.28);border-radius:10px;background:rgba(91,139,211,.07)"><strong>Starter template:</strong> Replace the placeholder text and add only verified customer/event details in this folder’s <code>config.json</code> before publishing. This page is not a real customer website.</p></div>`;
  }

  function contactActions(data) {
    const actions = [];
    const phone = compact(data.phone).replace(/[^\d+]/g, '');
    const email = compact(data.email);
    const website = safeUrl(data.website);
    const map = safeUrl(data.mapUrl) || (compact(data.address) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.address)}` : '');
    const mode = data.enquiryMode || CONFIG.ENQUIRY_MODE || 'email';
    if (phone) actions.push(`<a class="button button-primary" href="tel:${esc(phone)}">Call now ↗</a>`);
    if ((mode === 'email' || mode === 'both') && email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) actions.push(`<a class="button button-quiet" href="mailto:${esc(email)}">Email ↗</a>`);
    if (website) actions.push(`<a class="button button-quiet" href="${esc(website)}" target="_blank" rel="noopener noreferrer">Website ↗</a>`);
    if (map) actions.push(`<a class="button button-quiet" href="${esc(map)}" target="_blank" rel="noopener noreferrer">Get directions ↗</a>`);
    const number = String(CONFIG.WHATSAPP_NUMBER || '').replace(/\D/g, '');
    if ((mode === 'whatsapp' || mode === 'both') && number) {
      const msg = encodeURIComponent(`Hello, I found ${data.businessName || 'your business'} through this digital page. Please share more information.`);
      actions.push(`<a class="button button-primary" href="https://wa.me/${number}?text=${msg}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>`);
    }
    return actions.join('');
  }

  function listItems(values, className) {
    if (!Array.isArray(values) || !values.length) return `<div class="customer-note">Add verified ${className === 'customer-service' ? 'services' : 'gallery images'} in config.json to display this section.</div>`;
    return values.map(item => {
      if (className === 'customer-service') {
        const title = typeof item === 'string' ? item : item?.name || item?.title || '';
        const description = typeof item === 'object' ? item.description || '' : '';
        return `<article class="${className}"><strong>${esc(title)}</strong>${description ? `<p class="customer-note">${esc(description)}</p>` : ''}</article>`;
      }
      const src = typeof item === 'string' ? item : item?.url || item?.src || '';
      const alt = typeof item === 'object' ? item.alt || 'Gallery image' : 'Gallery image';
      const url = safeUrl(src, ['https:', 'http:']);
      return url ? `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy">` : '';
    }).join('');
  }

  function socials(data) {
    if (!Array.isArray(data.socialLinks) || !data.socialLinks.length) return '';
    const links = data.socialLinks.map(item => {
      const url = safeUrl(item.url);
      if (!url) return '';
      return `<a class="text-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(item.label || item.platform || 'Social link')} ↗</a>`;
    }).filter(Boolean);
    return links.length ? `<section class="customer-section"><div class="container"><h2>Find us online</h2><div style="display:flex;flex-wrap:wrap;gap:18px">${links.join('')}</div></div></section>` : '';
  }

  function customerShareBar(name, data) {
    const title = data.eventTitle || data.businessName || name || 'Digital profile';
    const url = encodeURIComponent(location.href.split('#')[0]);
    const message = encodeURIComponent(`${title} — view this digital page: ${location.href.split('#')[0]}`);
    return `<section class="customer-share-section"><div class="container customer-share"><strong>Share this ${data.eventTitle ? 'invitation' : 'profile'}</strong><button type="button" class="button button-quiet" id="share-customer-page">Share link ↗</button><a href="https://wa.me/?text=${message}" target="_blank" rel="noopener noreferrer">WhatsApp</a><a href="https://www.facebook.com/sharer/sharer.php?u=${url}" target="_blank" rel="noopener noreferrer">Facebook</a></div></section>`;
  }

  function customerHeader(name, sections) {
    return `<header class="customer-header"><div class="container customer-nav"><a class="customer-brand" href="#top"><span class="customer-brand-mark">✦</span><span>${esc(name)}</span></a><nav class="customer-nav-links" aria-label="Page navigation">${sections.map(section => `<a href="#${esc(section.id)}">${esc(section.label)}</a>`).join('')}</nav></div></header>`;
  }

  function footer(name, data) {
    const address = compact(data.address);
    return `<footer class="customer-footer"><div class="container">${address ? `${esc(address)} · ` : ''}${esc(name)} · Digital experience by DIGICARD</div></footer>`;
  }

  function renderBusiness(data, isWebsite) {
    const name = data.businessName || 'Your Business Name';
    const headline = data.headline || 'A better way to introduce your business.';
    const desc = data.description || 'Add a short introduction supplied by the business owner.';
    const sections = isWebsite ? [{ id: 'about', label: 'About' }, ...(Array.isArray(data.services) && data.services.length ? [{ id: 'services', label: 'Services' }] : []), ...(Array.isArray(data.gallery) && data.gallery.length ? [{ id: 'gallery', label: 'Gallery' }] : []), { id: 'contact', label: 'Contact' }] : [{ id: 'contact', label: 'Contact' }];
    const owner = compact(data.ownerName);
    const logoUrl = safeUrl(data.logo);
    const avatar = logoUrl ? `<img src="${esc(logoUrl)}" alt="${esc(name)} logo" style="width:100%;height:100%;object-fit:contain;border-radius:inherit">` : esc((name.trim()[0] || 'D').toUpperCase());
    const infoCards = [
      ['Phone', data.phone], ['Email', data.email], ['Location', data.address]
    ].filter(item => compact(item[1]));
    const contactCards = infoCards.length ? infoCards.map(([label, value]) => `<div class="customer-info-card"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('') : '<p class="customer-note">Add verified phone, email or address details to show contact information here.</p>';
    const services = Array.isArray(data.services) && data.services.length ? `<section class="customer-section" id="services"><div class="container"><h2>Services</h2><div class="customer-services">${listItems(data.services, 'customer-service')}</div></div></section>` : '';
    const gallery = Array.isArray(data.gallery) && data.gallery.length ? `<section class="customer-section" id="gallery"><div class="container"><h2>Gallery</h2><div class="customer-gallery">${listItems(data.gallery, 'customer-gallery')}</div></div></section>` : '';
    const about = isWebsite ? `<section class="customer-section" id="about"><div class="container"><h2>About ${esc(name)}</h2><p style="max-width:760px;color:#9aabc6;font-size:12px;line-height:1.9">${esc(desc)}</p>${owner ? `<p class="customer-note">Contact person: ${esc(owner)}</p>` : ''}</div></section>` : '';
    const isTemplate = data.isTemplate === true;
    return `${isTemplate ? templateNotice() : ''}${customerHeader(name, sections)}<main id="customer-main">
      <section class="customer-hero" id="top"><div class="container"><div class="customer-avatar">${avatar}</div><div class="customer-eyebrow">${isWebsite ? 'BUSINESS WEBSITE' : 'DIGITAL BUSINESS CARD'}</div><h1>${esc(name)}</h1><p>${esc(headline)}</p><div class="customer-actions">${contactActions(data)}</div>${owner ? `<p class="customer-note" style="margin-top:15px">${esc(owner)}</p>` : ''}</div></section>
      ${isWebsite ? about : ''}
      <section class="customer-section" id="contact"><div class="container"><h2>Get in touch</h2><div class="customer-info-grid">${contactCards}</div><div class="customer-actions" style="margin-top:20px">${contactActions(data)}</div></div></section>
      ${services}${gallery}${socials(data)}${customerShareBar(name, data)}
    </main>${footer(name, data)}`;
  }

  function eventCountdown(eventDateTime) {
    const date = new Date(eventDateTime);
    if (!eventDateTime || Number.isNaN(date.getTime()) || date.getTime() < Date.now()) return '';
    const parts = [
      ['days', Math.floor((date - Date.now()) / 86400000)],
      ['hours', Math.floor(((date - Date.now()) % 86400000) / 3600000)],
      ['minutes', Math.floor(((date - Date.now()) % 3600000) / 60000)],
      ['seconds', Math.floor(((date - Date.now()) % 60000) / 1000)]
    ];
    return `<div class="event-countdown" id="event-countdown" aria-label="Countdown to event">${parts.map(([label, value]) => `<div class="countdown-unit"><strong data-countdown="${label}">${String(value).padStart(2, '0')}</strong><span>${label}</span></div>`).join('')}</div>`;
  }

  function scheduleItems(schedule) {
    if (!Array.isArray(schedule) || !schedule.length) return '<p class="customer-note">Add the confirmed event schedule to config.json to show timings here.</p>';
    return schedule.map(item => `<article class="customer-info-card"><span>${esc(item.time || 'Schedule')}</span><strong>${esc(item.title || item.name || '')}</strong>${item.description ? `<p class="customer-note">${esc(item.description)}</p>` : ''}</article>`).join('');
  }

  function eventCalendar(data) {
    const date = new Date(data.eventDateTime);
    if (!data.eventDateTime || Number.isNaN(date.getTime())) return '';
    const toICSDate = value => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const safe = value => String(value || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const end = data.endDateTime && !Number.isNaN(new Date(data.endDateTime).getTime()) ? new Date(data.endDateTime) : new Date(date.getTime() + 2 * 60 * 60 * 1000);
    const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DIGICARD//Event//EN', 'BEGIN:VEVENT', `UID:digicard-${Date.now()}@digicard`, `DTSTAMP:${toICSDate(new Date())}`, `DTSTART:${toICSDate(date)}`, `DTEND:${toICSDate(end)}`, `SUMMARY:${safe(data.eventTitle || 'Event')}`, `DESCRIPTION:${safe(data.description || '')}`, `LOCATION:${safe(data.address || data.venue || '')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return `<button class="button button-quiet" type="button" id="add-calendar" data-ics="${esc(encodeURIComponent(content))}">Add to calendar ↗</button>`;
  }

  function mapLink(data) {
    return safeUrl(data.mapUrl) || (compact(data.address) || compact(data.venue) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([data.venue, data.address].filter(Boolean).join(', '))}` : '');
  }

  function renderEvent(data) {
    const title = data.eventTitle || 'Your Event';
    const host = compact(data.hostNames);
    const eventDate = data.eventDateTime ? new Date(data.eventDateTime) : null;
    const dateLabel = eventDate && !Number.isNaN(eventDate.getTime()) ? eventDate.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' }) : '';
    const location = [data.venue, data.address].filter(Boolean).join(', ');
    const map = mapLink(data);
    const isTemplate = data.isTemplate === true;
    const eventInfo = [dateLabel, location].filter(Boolean);
    const gallery = `<section class="customer-section"><div class="container"><h2>Moments to remember</h2><div class="customer-gallery">${listItems(data.gallery, 'customer-gallery')}</div></div></section>`;
    const rsvp = !isTemplate ? `<section class="customer-section" id="rsvp"><div class="container"><h2>RSVP</h2><p class="customer-note" style="margin-bottom:15px">Please share your response with the hosts.</p><form id="event-rsvp-form" class="form-grid" style="max-width:650px"><label class="field"><span>Your name *</span><input name="guest_name" required maxlength="100" autocomplete="name"></label><label class="field"><span>Email address *</span><input name="guest_email" type="email" required maxlength="150" autocomplete="email"></label><label class="field"><span>Number of guests</span><input name="guest_count" type="number" min="1" max="20" value="1"></label><label class="field field-wide"><span>Message to the hosts</span><textarea name="guest_message" rows="3" maxlength="1000"></textarea></label><label class="honeypot">Leave this field empty<input name="botcheck" tabindex="-1" autocomplete="off"></label><div class="form-status field-wide" id="rsvp-status" role="status" aria-live="polite"></div><button type="submit" class="button button-primary field-wide" id="rsvp-submit">Send RSVP ↗</button></form></div></section>` : '<section class="customer-section"><div class="container"><p class="customer-note">RSVP can be enabled after the event details and enquiry service are configured.</p></div></section>';
    return `${isTemplate ? templateNotice() : ''}${customerHeader(title, [{ id: 'details', label: 'Details' }, { id: 'schedule', label: 'Schedule' }, ...(!isTemplate ? [{ id: 'rsvp', label: 'RSVP' }] : [])])}<main id="customer-main">
      <section class="customer-hero" id="top"><div class="container"><div class="customer-avatar">✿</div><div class="customer-eyebrow">YOU ARE CORDIALLY INVITED</div><h1>${esc(title)}</h1><p>${esc(data.headline || 'A special day, shared with special people.')}</p>${host ? `<p style="margin-top:14px;color:#e6bdcf">${esc(host)}</p>` : ''}<div class="customer-actions">${map ? `<a class="button button-primary" href="${esc(map)}" target="_blank" rel="noopener noreferrer">View venue ↗</a>` : ''}${!isTemplate ? '<a class="button button-quiet" href="#rsvp">RSVP ↗</a>' : ''}${eventCalendar(data)}</div>${eventCountdown(data.eventDateTime)}</div></section>
      <section class="customer-section" id="details"><div class="container"><h2>Event details</h2><div class="customer-info-grid">${eventInfo.length ? eventInfo.map((value, i) => `<div class="customer-info-card"><span>${i === 0 ? 'Date & time' : 'Venue'}</span><strong>${esc(value)}</strong></div>`).join('') : '<p class="customer-note">Add the confirmed date, time and venue in config.json. No event details are assumed by this template.</p>'}</div><p style="max-width:740px;margin-top:20px;color:#bba7b4;font-size:12px;line-height:1.9">${esc(data.description || 'Add the invitation message supplied by the hosts.')}</p></div></section>
      <section class="customer-section" id="schedule"><div class="container"><h2>Celebration schedule</h2><div class="customer-info-grid">${scheduleItems(data.schedule)}</div></div></section>
      ${gallery}${rsvp}${socials(data)}${customerShareBar(title, data)}
    </main>${footer(title, data)}`;
  }

  function setStatus(node, message, type = '') { if (node) { node.textContent = message; node.className = `form-status ${type}`.trim(); } }

  function initCountdown(data) {
    const node = document.getElementById('event-countdown');
    if (!node || !data.eventDateTime) return;
    const target = new Date(data.eventDateTime).getTime();
    if (!Number.isFinite(target)) return;
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const values = {
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000)
      };
      Object.entries(values).forEach(([key, value]) => { const el = node.querySelector(`[data-countdown="${key}"]`); if (el) el.textContent = String(value).padStart(2, '0'); });
    };
    tick();
    window.setInterval(tick, 1000);
  }

  function initCalendar() {
    const button = document.getElementById('add-calendar');
    if (!button) return;
    button.addEventListener('click', () => {
      const blob = new Blob([decodeURIComponent(button.dataset.ics || '')], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'digicard-event.ics'; document.body.append(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  function initShare(data) {
    const button = document.getElementById('share-customer-page') || document.getElementById('share-invitation');
    if (!button) return;
    button.addEventListener('click', async () => {
      const shareData = { title: data.eventTitle || data.businessName || 'DIGICARD', text: data.description || data.headline || 'View this digital business card.', url: location.href };
      try {
        if (navigator.share) await navigator.share(shareData);
        else { await navigator.clipboard.writeText(location.href); button.textContent = 'Link copied ✓'; }
      } catch { /* A dismissed share sheet is not an error to announce. */ }
    });
  }

  function initRSVP(data) {
    const form = document.getElementById('event-rsvp-form');
    if (!form) return;
    let busy = false;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (busy || !form.reportValidity()) return;
      const values = Object.fromEntries(new FormData(form).entries());
      if (String(values.botcheck || '').trim()) return;
      const accessKey = String(CONFIG.WEB3FORMS_ACCESS_KEY || '').trim();
      const status = document.getElementById('rsvp-status');
      const submit = document.getElementById('rsvp-submit');
      const mode = data.enquiryMode || CONFIG.ENQUIRY_MODE || 'email';
      const number = String(CONFIG.WHATSAPP_NUMBER || '').replace(/\D/g, '');
      const whatsappMessage = encodeURIComponent(`RSVP — ${data.eventTitle || 'Event'}\nName: ${values.guest_name || ''}\nEmail: ${values.guest_email || ''}\nGuests: ${values.guest_count || '1'}\nMessage: ${values.guest_message || ''}`);
      const whatsappUrl = number ? `https://wa.me/${number}?text=${whatsappMessage}` : '';
      if ((mode === 'whatsapp' || mode === 'both') && !whatsappUrl) { setStatus(status, 'WhatsApp mode is selected but a real WhatsApp number has not been configured.', 'error'); return; }
      if (mode === 'whatsapp') { window.location.href = whatsappUrl; return; }
      if (!accessKey) { setStatus(status, 'RSVP email is not configured yet. Please contact the page owner.', 'error'); return; }
      const subjectName = String(values.guest_name || '').trim().replace(/[\r\n|]+/g, ' ');
      busy = true; submit.disabled = true; submit.textContent = 'Sending…';
      setStatus(status, 'Submitting your RSVP…');
      try {
        const response = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: accessKey, subject: `DIGICARD RSVP | ${data.eventTitle || 'Event'} | ${subjectName}`, from_name: CONFIG.BUSINESS_NAME || 'DIGICARD', event_title: data.eventTitle || '', ...values, botcheck: '' }) });
        const result = await response.json();
        if (!response.ok || result.success !== true) throw new Error(result.message || 'RSVP could not be sent. Please retry.');
        setStatus(status, 'Your RSVP has been sent. Thank you for responding!', 'success'); submit.textContent = 'RSVP sent ✓';
        if (mode === 'both' && whatsappUrl) { const link = document.createElement('a'); link.href = whatsappUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.className = 'text-link'; link.textContent = 'Continue in WhatsApp ↗'; status.append(document.createElement('br'), link); }
      } catch (error) {
        setStatus(status, error.message || 'Something went wrong. Please retry.', 'error'); submit.disabled = false; submit.textContent = 'Retry RSVP ↗';
      } finally { busy = false; }
    });
  }

  async function init() {
    try {
      const response = await fetch(configPath, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Customer config unavailable (${response.status}).`);
      const data = await response.json();
      updateMeta(data, data.metaTitle);
      const html = templateType === 'event-invitation' ? renderEvent(data) : renderBusiness(data, templateType === 'professional-website');
      root.innerHTML = html;
      initCountdown(data); initCalendar(); initShare(data); initRSVP(data);
      if (data.isTemplate) document.body.classList.add('template-preview');
    } catch (error) {
      root.innerHTML = `<main class="container customer-hero"><h1>Page setup needed</h1><p>${esc(error.message || 'The page configuration could not be loaded.')}</p><p class="customer-note">Check this route's config.json path and reload.</p></main>`;
    }
  }

  document.addEventListener('DOMContentLoaded', init, { once: true });
})();
