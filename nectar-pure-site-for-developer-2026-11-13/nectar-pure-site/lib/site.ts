// Public, browser-safe site settings.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://nectarpurelifestyle.com").replace(/\/+$/, "");

// Digits only, international format without "+", e.g. 919876543210.
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919334691830").replace(/\D/g, "");

export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
