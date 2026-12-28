# DIGICARD — Your Identity. One Smart Link.

A static-first premium digital products marketplace built with HTML5, CSS3, vanilla JavaScript ES6+ and JSON. No framework, build step, package manager or server-side application is required.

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
│   ├── brand-mark.svg
│   ├── hero-devices.svg
│   ├── og-image.png
│   └── previews/                # Concept preview artwork
├── css/styles.css
├── js/
│   ├── config.js               # Owner configuration (edit this first)
│   ├── app.js                  # Store, filters, forms, payment UI
│   └── customer-page.js        # Reusable customer/event page renderer
├── data/
│   ├── products.json           # Product catalogue
│   └── pricing.json            # Pricing catalogue
├── templates/
│   ├── business-card.html
│   ├── professional-website.html
│   └── event-invitation.html
├── b/_template/                # Copy this folder for each business card
├── web/_template/              # Copy this folder for each professional website
├── e/_template/                # Copy this folder for each event website
├── demos/README.md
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
5. Enable hCaptcha for the matching form in the Web3Forms dashboard. The project includes the provider's hCaptcha widget/script, client-side token checks and a honeypot field. Test a valid submission and a rejected/invalid submission before launch.
6. The same email provider is used for payment-reference submissions and event RSVP forms. Configure those forms in Web3Forms as required by the provider dashboard.

Official setup references:
- [Web3Forms installation](https://docs.web3forms.com/getting-started/installation)
- [Web3Forms AJAX example](https://docs.web3forms.com/getting-started/examples/ajax-contact-form-using-javascript)
- [Web3Forms hCaptcha guide](https://docs.web3forms.com/getting-started/customizations/spam-protection/hcaptcha)

The frontend checks the provider's success response before displaying success. If the access key is blank, the form reports that setup is incomplete; it does not pretend to send an email. A failed submission can be retried. Do not remove the duplicate-submit guard or CAPTCHA checks without replacing them with equivalent protections.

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
3. Update the `data-config` path in `index.html` to `/e/your-event-slug/config.json`.
4. For the real event, omit or set `isTemplate` to `false` so the RSVP form is rendered. Configure Web3Forms and hCaptcha before accepting RSVPs.
5. Test the countdown, map link, share action, calendar `.ics` download and RSVP email.

The event template supports countdowns, event schedule, Google Maps search links (or a supplied map URL), image gallery, RSVP and calendar reminders. No event date, location, names or schedule are invented in the starter config.

## 9. Add a live demo

Create and test the actual demo first. Add its public HTTPS URL to the correct product's `demoUrl` field in `data/products.json` and set `previewStatus` to `live`. The website will show the Live Demo link only when the URL is present and valid. Otherwise, it displays Concept Preview. Do not describe a concept image as a completed customer website.

## 10. Hosting and domains

### Cloudflare Pages

1. Push this folder to a Git repository.
2. In Cloudflare, create a Pages project and connect the repository.
3. Use no framework preset, no build command and `/` as the output directory (the project is already static).
4. Deploy the site and test the `pages.dev` address.
5. Add a custom domain only after purchasing/configuring it separately.

Cloudflare Pages limits and plan terms can change. Check the current Cloudflare documentation and plan before promising bandwidth, requests, storage or a permanently free hosting tier. A `pages.dev` hostname is not an independent custom `.com` or `.in` domain.

### GitHub Pages

The project uses root-relative paths (`/css`, `/js`, `/data`, etc.). It works most simply from a repository published at the domain root or with a custom domain. For a project-site URL such as `username.github.io/repository/`, change root-relative paths to the repository base path or use a compatible custom domain. Enable Pages for the chosen branch/folder and test every nested route.

## 11. SEO and launch checklist

- Replace `https://example.com` in `index.html`, `js/config.js`, `sitemap.xml` and `robots.txt`.
- Replace page titles/descriptions, canonical URL and Open Graph URLs/images for your deployed domain.
- For each customer page, use unique `metaTitle`, `metaDescription` and `ogImage` values.
- Complete `privacy.html` with the real business identity, contact, retention, and applicable privacy terms. The starter text is not legal advice.
- Test keyboard navigation, mobile layouts, product filters/search/sorting, product details, forms, CAPTCHA, error states, payment-reference submission, copy UPI, all routes, favicon and social cards.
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
- Add another demo by duplicating a folder in `demos/`, editing its `index.html`, then adding a card in the Demo Gallery section of the root `index.html`.
- CAPTCHA widgets have been removed from both forms. The honeypot field remains; configure provider-side spam controls/rate limits where available.
- Product code, package and displayed price are selectable dropdowns in the enquiry form.
- The storefront uses a white, blush-pink and berry-rose visual theme.


## Final visual and mobile polish

The storefront now uses a blush background for the product finder and footer, clearer charcoal body text, higher-contrast labels and descriptions, and a single featured Business Plus plan. The hero, pricing and showcase CTAs use the updated conversion copy. On screens under 768px, hero buttons stack at full width, the heading is 32px, sections use 20px side gutters, and the product search controls stack without overflowing.


## Sixteen distinct category demos

The `demos/` directory contains 16 independently browsable, category-specific sample websites. Their page structures and visual treatments vary by industry (for example, a computer catalogue, restaurant menu, clinic appointment page, coaching programme, real-estate listings, photography portfolio and multiple event invitation styles). They are illustrative demos only. Names, dates, prices, property listings, services and event details are placeholders and must be replaced with owner-approved content before publishing. Demo forms are preview-only and do not transmit data. See `demos/README.md` for adding more categories.
