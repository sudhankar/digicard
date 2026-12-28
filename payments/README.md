# Payment configuration

Manual UPI settings are intentionally blank in `../js/config.js`. Add only the verified UPI ID, genuine payment QR image, and owner-approved instructions. The payment UI disables Copy UPI ID while the value is empty. Submitted UTR/reference details are emailed for review but always remain **Pending Verification** until the owner independently verifies the transaction. Never ask for a UPI PIN, OTP or banking password.

Future payment links should be configured per package and verified server-side through a trusted provider integration/webhook. Keep secret API credentials out of all frontend files.
