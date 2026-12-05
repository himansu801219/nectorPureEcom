// Shared Zod schemas: the checkout form uses them in the browser and every API
// route re-validates with the same rules on the server.
import { z } from "zod";
import { LIMITS } from "./products";

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

/** Maps the spellings returned by the India Post pincode API to our list. */
export function normaliseState(raw: string): (typeof INDIAN_STATES)[number] | "" {
  const key = raw.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");
  const aliases: Record<string, string> = {
    chattisgarh: "Chhattisgarh",
    orissa: "Odisha",
    pondicherry: "Puducherry",
    nctofdelhi: "Delhi",
    newdelhi: "Delhi",
    dadraandnagarhaveli: "Dadra and Nagar Haveli and Daman and Diu",
    damananddiu: "Dadra and Nagar Haveli and Daman and Diu",
    uttaranchal: "Uttarakhand",
  };
  const hit = aliases[key] ?? INDIAN_STATES.find((s) => s.toLowerCase().replace(/[^a-z]/g, "") === key);
  return (hit as (typeof INDIAN_STATES)[number]) ?? "";
}

// Letters (any script), spaces and . ' - only — blocks markup and control characters.
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u;
// Free-text address lines: no angle brackets, braces or control characters.
const SAFE_TEXT_RE = /^[^<>{}\u0000-\u001F\u007F]*$/;
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/;

const safeText = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, min > 0 ? `Please enter your ${label}` : undefined)
    .max(max, `Keep ${label} under ${max} characters`)
    .regex(SAFE_TEXT_RE, `Remove special characters from ${label}`);

/** "+91 98765-43210", "098765 43210" and "9876543210" all become "9876543210". */
export function normalisePhone(v: string): string {
  let d = v.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
}

export const phoneSchema = z
  .string()
  .max(20)
  .transform(normalisePhone)
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number (starts with 6, 7, 8 or 9)"));

export const pincodeSchema = z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit pincode");

export const emailSchema = z
  .string()
  .trim()
  .max(120, "Email is too long")
  .refine((v) => v === "" || EMAIL_RE.test(v), "Enter a valid email address");

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80, "Name is too long").regex(NAME_RE, "Use letters only in your name"),
  phone: phoneSchema,
  email: emailSchema,
  pincode: pincodeSchema,
  house: safeText("house / flat", 2, 120),
  area: safeText("area / street", 2, 160),
  landmark: safeText("landmark", 0, 120),
  city: safeText("city", 2, 60),
  state: z.enum(INDIAN_STATES, { message: "Select your state" }),
});
export type CustomerInput = z.infer<typeof customerSchema>;

// Customer accounts. The email is the identity, so it isn't part of the editable profile.
export const profileSchema = customerSchema.omit({ email: true });
export type ProfileInput = z.infer<typeof profileSchema>;

const accountEmail = emailSchema.refine((v) => v !== "", "Please enter your email").transform((v) => v.toLowerCase());
export const loginEmailSchema = z.object({ email: accountEmail });
export const loginCodeSchema = z.object({ email: accountEmail, code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code") });

// Unknown keys (e.g. a "price" field added by a tampered client) are stripped.
export const orderRequestSchema = z.object({
  customer: customerSchema,
  // Number of 250 g pouches; the server works out the bundles and the price.
  pouches: z.number().int().min(1, "Cart is empty").max(LIMITS.maxPouches),
  // What the shopper saw. If it differs from the server's own total the order is rejected.
  clientTotal: z.number().int().nonnegative().max(1_000_000),
});
export type OrderRequest = z.infer<typeof orderRequestSchema>;

export const ORDER_ID_RE = /^NP-[2-9A-HJ-NP-Z]{6}$/;

export const orderIdSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(ORDER_ID_RE, "Order IDs look like NP-7KQ4MX");

export const trackSchema = z.object({ orderId: orderIdSchema, phone: phoneSchema });

export const verifySchema = z.object({
  orderId: orderIdSchema,
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]{6,40}$/),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]{6,40}$/),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
});

export const failSchema = z.object({
  orderId: orderIdSchema,
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]{6,40}$/),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80).regex(NAME_RE, "Use letters only in your name"),
  email: emailSchema.refine((v) => v !== "", "Please enter your email"),
  phone: z.string().trim().refine((v) => v === "" || /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit mobile number"),
  message: z.string().trim().min(10, "Please write at least 10 characters").max(2000, "Keep it under 2000 characters"),
  // Honeypot: real people never see or fill this field.
  website: z.string().max(0).optional().default(""),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const reviewSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80, "Name is too long").regex(NAME_RE, "Use letters only in your name"),
  city: z.string().trim().min(2, "Please enter your city").max(60, "City name is too long").regex(SAFE_TEXT_RE, "Remove special characters from city"),
  rating: z.coerce.number().int().min(1, "Please select at least 1 star").max(5, "Rating cannot exceed 5"),
  title: z.string().trim().max(120, "Title is too long").regex(SAFE_TEXT_RE, "Remove special characters from title").optional().default(""),
  text: z.string().trim().min(10, "Please write at least 10 characters about your experience").max(1000, "Review must be under 1000 characters").regex(SAFE_TEXT_RE, "Remove special characters"),
  orderId: z.string().trim().toUpperCase().refine((v) => v === "" || ORDER_ID_RE.test(v), "Order IDs look like NP-7KQ4MX").optional().default(""),
  email: z.string().trim().refine((v) => v === "" || EMAIL_RE.test(v), "Enter a valid email address").optional().default(""),
  website: z.string().max(0).optional().default(""), // Honeypot trap
});
export type ReviewInput = z.infer<typeof reviewSchema>;
