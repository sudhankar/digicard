# DIGICARD — Your Identity. One Smart Link.

A static-first premium digital products marketplace built with HTML5, CSS3, vanilla JavaScript ES6+ and JSON. No frontend framework or server-side application is required. A tiny Node.js catalogue script is included only to discover demo folders and regenerate the static JSON index before upload.

## 0. Preview on your computer (important)

The storefront needs JSON data for its demo catalogue and pricing. Older versions used `fetch()` for these JSON files, and browsers block that request when you double-click an `index.html` file (`file://`). This version embeds a local preview snapshot into the home page so the main page can also populate when opened directly. For a full same-origin test (including all nested demo assets and links), double-click `START-LOCAL-PREVIEW.bat`; it starts a small local server and opens `http://localhost:8000/`. Node.js or Python 3 must be installed for the local server.

When adding or editing demo folders, run `node tools/build-site.js` before a direct offline preview. It regenerates the demo catalogue, customer metadata and embedded local preview snapshot, then creates `dist/`. Hosted GitHub Pages builds run these steps automatically with the included GitHub Actions workflow.

## 0A. Main navigation behavior

The Business Cards, Mini Websites and Event Websites navigation items each select their matching product category (`business-card`, `mini-website`, `event-invitation`) and then scroll to the store. The destination section is the same marketplace, but the displayed products are filtered differently for each menu item. The Live Samples menu separately opens the demo gallery.


> **Launch status:** This is a configurable starter project. It intentionally contains no real business contact address, Web3Forms key, UPI ID, payment QR, customer data or live demo URLs. Set those up before inviting orders. Listings without a working demo URL are labelled **Concept Preview**.

## Project structure

```text
DIGICARD/
├── index.html                  # Main marketplace
├── privacy.html                # Privacy notice starter; owner must complete it
├── favicon.svg
├── robots.txt
├── sitemap.xml                 # Replace example.com with the deployed domain
├── _headers                    # Cloudflare Pages security headers
├── .nojekyll                   # GitHub Pages helper
├── assets/
│   ├── brand-mark.svg           # Gold-on-black DIGICARD identity
│   ├── hero-devices.svg         # Gold-accent hero device mockups
│   ├── og-image.png             # 1200×630 marketplace share card
│   ├── og-card-template.png     # Reusable client visiting-card OG fallback
│   ├── og-cards/                # Category-specific business/event share cards
│   └── previews/                # Product preview artwork
├── css/styles.css
├── js/
│   ├── config.js               # Owner configuration (edit this first)
│   ├── app.js                  # Store, filters, forms, payment UI
│   └── customer-page.js        # Reusable customer/event page renderer
├── data/
│   ├── demo-categories.json    # Industry and event categories
│   ├── demos.json              # Generated directory of all demo folders
│   ├── products.json           # Product catalogue
│   └── pricing.json            # Pricing catalogue
├── templates/
│   ├── business-card.html
│   ├── professional-website.html
│   └── event-invitation.html
├── b/_template/                # Copy this folder for each business card
├── web/_template/              # Copy this folder for each professional website
├── e/_template/                # Copy this folder for each event website
├── demos/                      # Category folders; each sample has demo.json
├── tools/
│   ├── build-demo-catalog.js  # Scans demo folders and regenerates data/demos.json
│   ├── build-customer-meta.js # Generates crawler-readable client OG tags
│   └── build-site.js          # Creates the ready-to-deploy dist/ directory
├── .github/workflows/
│   └── deploy-pages.yml      # Automatic build + deploy after each main push
└── payments/README.md
```

## 1. Configure the site

Open `js/config.js` and update:

- `SITE_URL`: the deployed origin, without a trailing slash.
- `BUSINESS_NAME`: the owner/agency name.
- `BUSINESS_EMAIL`: an informational contact value if the owner wishes to display it; the actual recipient is configured in the Web3Forms dashboard.
- `WEB3FORMS_ACCESS_KEY`: the public access key created for this website at [Web3Forms](https://web3forms.com/). Do not invent a key.
- `ENQUIRY_MODE`: `email` (default), `whatsapp` or `both`.
- `WHATSAPP_NUMBER`: international digits only, no plus sign, spaces or punctuation. Leave blank until WhatsApp is intentionally enabled.
- `UPI_ID`, `PAYMENT_QR_IMAGE`, `BANK_PAYMENT_DETAILS` and `PAYMENT_INSTRUCTIONS`: enter only verified owner payment information. The initial empty values are deliberate.

The access key is designed for client-side use by Web3Forms. Never put secret payment gateway credentials or API secrets in `config.js`.

## 2. Add or edit a product

Edit `data/products.json`. Add one object per product with these fields:

```json
{
  "id": "DC-BIZ-003",
  "name": "New Digital Card",
  "category": "business-card",
  "categoryLabel": "Business Digital Card",
  "description": "An accurate description of the product.",
  "price": 1799,
  "billingPeriod": "12 Months",
  "renewalPrice": null,
  "renewalTerms": "Renewal price to be confirmed in writing.",
  "features": ["Feature one", "Feature two"],
  "customization": ["Brand colours", "Contact links"],
  "previewImage": "assets/previews/business-card.svg",
  "demoUrl": "",
  "previewStatus": "concept",
  "enquiryMode": "",
  "availability": "available",
  "packageName": "Custom",
  "setupPrice": 1799,
  "additionalCharges": "Any extras are quoted separately.",
  "includedUpdates": "Confirm included updates before ordering."
}
```

Allowed categories: `business-card`, `mini-website`, `event-invitation`.

Use a unique product code. Keep `demoUrl` empty and `previewStatus` as `concept` until a working demo has been built and tested. To publish a real live demo, set the tested HTTPS URL and `previewStatus` to `live`. The interface only presents a Live Demo action when both are valid. Set `enquiryMode` to an empty string to inherit the global mode, or to `email`, `whatsapp` or `both` to override it for that product.

Add preview artwork under `assets/` and use a root-relative path in `previewImage`, e.g. `assets/previews/new-design.svg`.

## 3. Change prices and package terms

Edit `data/pricing.json` for the cards in the Pricing section. The catalogue product price is in `data/products.json`; keep both files aligned when changing a product price. Prices from the brief are the starter values: ₹999, ₹1,499, ₹2,499, ₹499 and ₹999. No renewal prices were supplied, so they are represented as `null` and the UI says they must be confirmed in writing. Do not enter a made-up renewal price.

Each package supports a setup price, validity, renewal terms, features, availability and product-code link. Additional charges and included updates are shown in the product details.

## 4. Set up Web3Forms email enquiries

1. Create a form/access key at [Web3Forms](https://web3forms.com/).
2. In the Web3Forms dashboard, set the actual destination email for this form.
3. Copy the access key into `WEB3FORMS_ACCESS_KEY` in `js/config.js`.
4. Keep the subject format configured in the code: `DIGICARD NEW ENQUIRY | PRODUCT CODE | CUSTOMER NAME`.
5. CAPTCHA widgets are intentionally omitted in this build, as requested. Honeypot fields and duplicate-submit guards remain; also use Web3Forms dashboard spam controls/rate limits where available.
6. The same email provider is used for payment-reference submissions and event RSVP forms. Configure those forms in Web3Forms as required by the provider dashboard.

Official setup references:
- [Web3Forms installation](https://docs.web3forms.com/getting-started/installation)
- [Web3Forms AJAX example](https://docs.web3forms.com/getting-started/examples/ajax-contact-form-using-javascript)

The frontend checks the provider's success response before displaying success. If the access key is blank, the form reports that setup is incomplete; it does not pretend to send an email. A failed submission can be retried. Do not remove the duplicate-submit guard or honeypot without replacing them with equivalent protections.

## 5. Switch Email to WhatsApp or Both

In `js/config.js`:

```js
ENQUIRY_MODE: "email", // email | whatsapp | both
WHATSAPP_NUMBER: "919876543210" // example format only; replace with the actual number
```

Keep `ENQUIRY_MODE` as `email` until the actual number is configured and the WhatsApp enquiry journey is tested. In `both` mode, the email is submitted first and the customer is then offered a WhatsApp follow-up link. A product may override the global setting using its `enquiryMode` field. The same pattern is supported on customer pages through their `enquiryMode` config field.

## 6. Configure manual UPI payment

Edit the payment values in `js/config.js`:

- `UPI_ID`: the real, verified UPI ID.
- `PAYMENT_QR_IMAGE`: a path/URL to the real QR image.
- `BANK_PAYMENT_DETAILS`: optional verified bank instructions.
- `PAYMENT_INSTRUCTIONS`: concise instructions to customers.

Until these values are entered, the payment view shows placeholders and disables the Copy UPI ID action. An optional payment-reference form asks for customer name, product code, amount, UTR/reference and transaction date. It emails those details and always shows **Pending Verification**. A submitted form or screenshot must never be treated as verified payment.

Future Razorpay or other payment-link integration should use verified provider URLs and a server-side verification/webhook layer. Never expose secret gateway keys in frontend JavaScript. Never request a UPI PIN, OTP or banking password.

## 7. Add a customer business card or website

1. Copy `b/_template/` to `b/your-business-slug/` for a digital business card, or copy `web/_template/` to `web/your-company-slug/` for a professional website.
2. Edit that folder's `config.json` using real details approved by the customer.
3. In the copied `index.html`, update the `data-config` path in the `customer-page.js` script tag to the new folder, e.g. `/b/your-business-slug/config.json`.
4. Update `metaTitle`, `metaDescription`, `ogImage`, brand/logo, phone, email, address, services, gallery, social links, map URL and enquiry mode as applicable.
5. Test the full URL and social preview before sharing it.

Example customer config fields include `slug`, `businessName`, `ownerName`, `phone`, `email`, `address`, `theme`, `template`, `enquiryMode`, `services`, `gallery`, `socialLinks` and `ogImage`. Missing contact fields are not fabricated or displayed. The `_template` examples are clearly labelled starter shells, not real customer pages.

## 8. Add an event invitation website

1. Copy `e/_template/` to `e/your-event-slug/`.
2. Edit `config.json` with host names, event title, date/time, venue/address, map URL, schedule, gallery and SEO fields supplied by the hosts.
3. Keep the `data-config` path relative to the customer folder as `./config.json`.
4. For the real event, omit or set `isTemplate` to `false` so the RSVP form is rendered. Configure Web3Forms and the real owner contact details before accepting RSVPs.
5. Test the countdown, map link, share action, calendar `.ics` download and RSVP email.

The event template supports countdowns, event schedule, Google Maps search links (or a supplied map URL), image gallery, RSVP and calendar reminders. No event date, location, names or schedule are invented in the starter config.

## 9. Add a live demo

Create and test the actual demo first. Add its public HTTPS URL to the correct product's `demoUrl` field in `data/products.json` and set `previewStatus` to `live`. The website will show the Live Demo link only when the URL is present and valid. Otherwise, it displays Concept Preview. Do not describe a concept image as a completed customer website.

## 10. Hosting and domains

### Cloudflare Pages

1. Push this folder to a Git repository.
2. In Cloudflare, create a Pages project and connect the repository.
3. Use no framework preset, set the build command to `node tools/build-site.js`, and set the build output directory to `dist`. This build scans newly added demo folders, regenerates the JSON catalogue and client OG tags, then creates the deployable static site.
4. Deploy the site and test the `pages.dev` address.
5. Add a custom domain only after purchasing/configuring it separately.

Cloudflare Pages limits and plan terms can change. Check the current Cloudflare documentation and plan before promising bandwidth, requests, storage or a permanently free hosting tier. A `pages.dev` hostname is not an independent custom `.com` or `.in` domain.

### GitHub Pages

The project resolves its base URL from `js/config.js` and supports repository project paths such as `https://USERNAME.github.io/REPOSITORY/`. For automatic discovery of added demo folders and generation of static client OG tags, enable **Settings → Pages → Build and deployment → Source → GitHub Actions**. The included `.github/workflows/deploy-pages.yml` builds `dist/` and deploys it on every push to `main`. If you prefer **Deploy from a branch**, manually run `node tools/build-demo-catalog.js` and `node tools/build-customer-meta.js` before committing generated changes, then deploy the repository root.

## 11. SEO and launch checklist

- Update canonical URLs in `index.html`, `js/config.js`, `sitemap.xml` and `robots.txt` when changing from the supplied `sudhankar.github.io/digicard` deployment address.
- Replace page titles/descriptions, canonical URL and Open Graph URLs/images for your deployed domain.
- For each customer page, use unique `metaTitle`, `metaDescription` and `ogImage` values.
- Complete `privacy.html` with the real business identity, contact, retention, and applicable privacy terms. The starter text is not legal advice.
- Test keyboard navigation, mobile layouts, product filters/search/sorting, product details, forms, honeypot behaviour, error states, payment-reference submission, copy UPI, all routes, favicon and social cards.
- Confirm all external demo, map, QR and social URLs work.
- Confirm no access keys, contact details, QR codes or customer details remain placeholders.
- Confirm all payment information is real, and payment remains Pending Verification until checked independently.

## 12. Admin and future architecture

The initial site is a static marketplace and has no secure admin login, customer dashboard, order database or payment verification backend. Product/pricing/customer management is performed by editing JSON files and redeploying. Do not present the static JSON editor as an authenticated admin panel. A future backend can add owner authentication, audit logs, order persistence, server-side payment verification and webhook processing without replacing the catalogue's current data model.

## GitHub Pages deployment (project repository)

This project supports GitHub Pages project URLs such as `https://USERNAME.github.io/REPOSITORY/`.
The shared base path is derived from the loaded `js/config.js` URL, and internal CSS, JavaScript, JSON and image paths are resolved beneath that base. Upload the **contents** of this project folder to the repository root (so `index.html`, `css/`, `js/`, `assets/` and `data/` are directly at the top level), then choose **Settings → Pages → Deploy from a branch → main → /(root)**.

For a different GitHub username/repository or a custom domain, update `SITE_URL` in `js/config.js`, the canonical/Open Graph URLs in `index.html`, and the URLs in `sitemap.xml` and `robots.txt`. The project contains a `.nojekyll` file at its root.


## Demo gallery and form updates
- Individual category sample websites are available in `demos/` (computer shop, restaurant, clinic, salon, coaching, real estate, photography, repair, wedding, engagement, birthday, anniversary, housewarming, grand opening, corporate and religious function).
- Add another demo by creating a category subfolder with `index.html` and `demo.json`, then run `node tools/build-demo-catalog.js`. Do not hard-code demo cards into `index.html`.
- CAPTCHA widgets have been removed from enquiry and customer RSVP forms. Honeypot fields remain; configure provider-side spam controls/rate limits where available.
- Product code, package, displayed price, demo category and demo design are selectable in the enquiry form.
- The storefront now uses a high-contrast black-and-gold luxury theme with raised 3D-style gold buttons and white typography.


## Final visual and mobile polish

The storefront now uses a high-contrast black-and-gold theme, a gold DIGICARD logo, white typography, raised 3D-style buttons, category-specific OG social cards, and a single featured Business Plus plan. The hero, pricing and showcase CTAs use the updated conversion copy. On screens under 768px, hero buttons stack at full width, the heading is 32px, sections use 20px side gutters, and the product search controls stack without overflowing.


## Starter demo collection

The `demos/` directory currently contains 17 independently browsable sample websites across 16 categories (Computer Shop currently has two different designs). Their page structures and visual treatments vary by industry (for example, a computer catalogue, restaurant menu, clinic appointment page, coaching programme, real-estate listings, photography portfolio and multiple event invitation styles). They are illustrative demos only. Names, dates, prices, property listings, services and event details are placeholders and must be replaced with owner-approved content before publishing. Demo forms are preview-only and do not transmit data. See `demos/README.md` for adding more categories.


## 10. Add unlimited demos by category

The demo gallery and the “Find your perfect fit” preview browser are loaded from `data/demos.json`. The categories are defined once in `data/demo-categories.json`. Each demo is discovered from its own `demo.json` file. This design works on both GitHub Pages and Cloudflare Pages without directory-listing APIs.

### Add a second computer-shop design

1. Create a uniquely named folder under the category, for example `demos/computer-shop/modern/`.
2. Add the independent website as `demos/computer-shop/modern/index.html`. Use `../../assets/sample.css` and `../../assets/sample.js` when linking shared files from this nested folder.
3. Add `demos/computer-shop/modern/demo.json`:

```json
{
  "id": "computer-shop-modern-02",
  "name": "Nexbyte — Modern Storefront",
  "category": "computer-shop",
  "description": "A second, distinct computer-shop website concept.",
  "productCategory": "mini-website",
  "productCode": "DC-WEB-001",
  "previewImage": "assets/previews/mini-website.svg",
  "hasBusinessCardOG": true,
  "ogImage": "assets/og-cards/computer-shop.png"
}
```

4. Commit/push the new folder. With the included GitHub Actions workflow enabled, it runs `node tools/build-site.js`, scans all `demos/**/demo.json` files, validates category and demo IDs, confirms each `index.html` exists, and regenerates `data/demos.json` automatically.
5. After deployment, the new sample appears under Computer Shop in both category browsers, with matching demo pricing and request-form selection. If you use branch-based Pages deployment instead of GitHub Actions, run `node tools/build-demo-catalog.js` locally and commit the updated `data/demos.json` as well.

To add a completely new category, first add its metadata to `data/demo-categories.json`, then add one or more matching demo folders and run the catalogue builder. Keep the `productCategory` and `productCode` aligned with `data/products.json` and `data/pricing.json`. GitHub Pages cannot enumerate arbitrary folders in a browser at runtime; the generated JSON catalogue is the static-host-compatible index, so rerunning this script after adding folders is required.

### WhatsApp / Open Graph preview for every demo

Every demo page must contain static Open Graph and Twitter metadata in its initial HTML. The catalogue builder now generates these tags for all nested `demos/**/demo.json` entries whenever `node tools/build-demo-catalog.js` or `node tools/build-site.js` runs. It resolves each `ogImage` from the project root, checks that the local image exists, and writes absolute HTTPS `og:image`, `og:image:secure_url`, MIME type, dimensions, alt text, canonical URL and Twitter large-card tags.

Use a publicly accessible 1200×630 JPG/PNG/WebP for each demo. Prefer JPG for compact social images. Example in `demos/doctor-clinic/demo.json`:

```json
{
  "id": "doctor-clinic-01",
  "name": "Aurelia Care — Clinic Website",
  "category": "doctor-clinic",
  "ogTitle": "Aurelia Care — Clinic Website",
  "ogDescription": "A clinic website with doctor profile, specialties and appointment enquiry.",
  "ogImage": "assets/og-cards/doctor-clinic-share-v2.jpg",
  "ogImageAlt": "Aurelia Care clinic website preview"
}
```

After deploying, open the `og:image` URL directly in a browser first. If the image opens publicly, test the exact page URL in [Meta Sharing Debugger](https://developers.facebook.com/tools/debug/) and use **Scrape Again** to refresh Meta's cached copy. Meta documents that the debugger shows scraped tags and can trigger a fresh scrape; it also notes that images are cached by URL, so use a new image filename when replacing an image. WhatsApp may retain its own preview cache, so after deployment share the page again; for a quick cache-bypass test, add a harmless query such as `?share=2` to the shared page URL.

For the Doctor & Clinic demo, the new image path is `assets/og-cards/doctor-clinic-share-v2.jpg`. Do not use a relative `og:image` URL in HTML; the generated tag must be an absolute `https://` URL. If using branch-based GitHub Pages instead of the included Actions workflow, run `node tools/build-demo-catalog.js` locally after adding a demo and commit the generated HTML plus `data/demos.json`.

### Visiting-card Open Graph image for business websites

Every business sample has Open Graph and Twitter `summary_large_image` metadata pointing to a 1200×630 share image in `assets/og-cards/`. For an actual client business-card or business website, set that customer's `ogImage` in the route's `config.json` to an absolute HTTPS image URL or a project-root-relative image path (for example `assets/clients/sgk-computers-card.png`). Run `node tools/build-customer-meta.js` after adding/updating client routes. It writes static OG tags into each client `index.html`, because many social crawlers read the initial HTML and do not reliably execute JavaScript. Use a real visiting-card graphic with permission from the customer. The reusable customer renderer falls back to `assets/og-card-template.png` if no customer image has been configured.

The main DIGICARD brand share image is `assets/og-image.png`, which includes a digital visiting-card preview. Change the canonical site URL and social metadata in `index.html` and `js/config.js` when deploying to a different domain. Share controls include native share, WhatsApp, Facebook and copy-link actions on the marketplace, all demo pages and customer pages.


## 11. Automatic publishing when you add demos

The project includes a GitHub Actions workflow at `.github/workflows/deploy-pages.yml`. To enable it once, open **Repository → Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. After that, every push/commit to `main` runs the demo-folder scanner, generates the catalogue and client OG tags, builds `dist/`, and publishes the site. You can then add a folder such as `demos/computer-shop/modern/` with its `index.html` and `demo.json`, commit it, and it appears in the category selectors after deployment without manually editing the main page.

For local testing, run `node tools/build-site.js`; the ready-to-deploy site is written to `dist/`. For Cloudflare Pages use build command `node tools/build-site.js` and build output directory `dist`. If you continue using GitHub Pages “Deploy from a branch” instead of the workflow, run `node tools/build-demo-catalog.js` (and `node tools/build-customer-meta.js` for client pages) locally before uploading/committing the changed folders and generated JSON.
