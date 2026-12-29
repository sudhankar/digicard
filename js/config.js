/*
 * DIGICARD owner configuration.
 * Replace placeholders with genuine details before accepting enquiries/payments.
 * Never add secret payment API credentials to frontend JavaScript.
 */
// Resolve the deployed project root from this script URL. This supports GitHub
// project pages (/<repo>/) as well as root-domain hosting.
const digicardConfigScript = document.currentScript;
window.DIGICARD_BASE_URL = digicardConfigScript
  ? new URL('../', digicardConfigScript.src).href
  : new URL('./', window.location.href).href;

window.DIGICARD_CONFIG = {
  SITE_URL: "https://sudhankar.github.io/digicard", // Replace with the deployed canonical origin; no trailing slash.
  BUSINESS_NAME: "DIGICARD",
  BUSINESS_EMAIL: "", // For documentation/display only. Set the destination in your Web3Forms dashboard.
  WEB3FORMS_ACCESS_KEY: "", // Public Web3Forms access key from https://web3forms.com/; intentionally blank.
  HCAPTCHA_REQUIRED: false, // CAPTCHA widgets are disabled; honeypot and duplicate-submit guards remain.
  ENQUIRY_MODE: "email", // Supported: "email", "whatsapp", "both". Email is the initial mode.
  WHATSAPP_NUMBER: "", // International digits only; do not include +, spaces or punctuation. Disabled by default.
  UPI_ID: "", // Example format: name@bank — enter only a real verified ID.
  PAYMENT_QR_IMAGE: "", // Relative or absolute URL to the owner's genuine UPI QR image.
  BANK_PAYMENT_DETAILS: "", // Optional owner-provided bank instructions; never include passwords, PINs or OTPs.
  PAYMENT_INSTRUCTIONS: "Please confirm the package and amount with DIGICARD before making a payment.",
  CURRENCY: "INR",
  CURRENCY_LOCALE: "en-IN"
};
