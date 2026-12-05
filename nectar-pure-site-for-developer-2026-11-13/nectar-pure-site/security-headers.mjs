// One list of security headers for the whole site. Used by next.config.ts (pages and
// API answers made by the server) and by scripts/write-headers.mjs, which writes the
// same rules into public/_headers for files Cloudflare serves directly (images, fonts, JS).
//
// Third parties allowed (and nothing else):
//   Razorpay checkout      checkout.razorpay.com, *.razorpay.com
//   Cloudflare Turnstile   challenges.cloudflare.com
//   Google Analytics 4     www.googletagmanager.com, *.google-analytics.com  (only loads if its ID is set)
//   Meta Pixel             connect.facebook.net, www.facebook.com            (only loads if its ID is set)
//   WhatsApp               links only (wa.me opens in a new tab), so it needs no CSP entry

/** @param {boolean} isDev */
export function contentSecurityPolicy(isDev = false) {
  return [
    "default-src 'self'",
    // 'unsafe-inline' is needed by Next.js' inline start-up scripts on static pages (a nonce
    // would force every page to be rendered on demand). Everything else stays locked down.
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com https://*.razorpay.com https://challenges.cloudflare.com https://www.googletagmanager.com https://connect.facebook.net`,
    "style-src 'self' 'unsafe-inline' https://*.razorpay.com",
    "img-src 'self' data: blob: https://*.razorpay.com https://*.google-analytics.com https://www.googletagmanager.com https://www.facebook.com",
    "font-src 'self' data: https://*.razorpay.com",
    `connect-src 'self' https://*.razorpay.com https://challenges.cloudflare.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net${isDev ? " ws: wss:" : ""}`,
    "frame-src https://*.razorpay.com https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
    "media-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(isDev ? [] : ["frame-ancestors 'none'"]),
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

/** @param {boolean} isDev @returns {{ key: string, value: string }[]} */
export function securityHeaders(isDev = false) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(isDev) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    ...(isDev ? [] : [{ key: "X-Frame-Options", value: "DENY" }]),
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // Razorpay opens bank / UPI pages in popups that must be able to message back.
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    {
      key: "Permissions-Policy",
      value:
        'camera=(), microphone=(), geolocation=(), usb=(), accelerometer=(self "https://checkout.razorpay.com" "https://api.razorpay.com"), gyroscope=(self "https://checkout.razorpay.com" "https://api.razorpay.com"), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com")',
    },
    // Browsers remember for 2 years to only use HTTPS here and on subdomains. "preload" is left
    // out on purpose: add it only once you are sure every subdomain will always have HTTPS.
    ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
  ];
}
