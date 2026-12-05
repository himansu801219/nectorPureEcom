import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env, features } from "./env";
import { formatINR, SHIPPING } from "./products";
import { isTestOrder, type FulfilmentStatus, type OrderRecord } from "./orders";
import type { ContactInput } from "./validation";
import { SITE_URL } from "./site";
import { company } from "@/content/site-copy";

/** Escapes text for safe insertion into HTML email bodies. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"'`=/]/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Strips CR/LF so user text can never inject extra email headers. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").slice(0, 150);

/** Generates a clean plain-text alternative from HTML body. */
function toPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|h1|h2|li)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

let cachedTransporter: { key: string; instance: Transporter } | null = null;

function getSmtpTransporter(): Transporter | null {
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) return null;
  const key = `${env.smtpHost}:${env.smtpPort}:${env.smtpSecure}:${env.smtpUser}:${env.smtpPass}`;
  if (!cachedTransporter || cachedTransporter.key !== key) {
    cachedTransporter = {
      key,
      instance: nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpSecure,
        auth: {
          user: env.smtpUser,
          pass: env.smtpPass,
        },
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 20_000,
      }),
    };
  }
  return cachedTransporter.instance;
}

async function send(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  if (!features.email || !to) {
    if (!env.isProd) console.info(`[email skipped — email not configured] ${subject} → ${to || "(no recipient)"}`);
    return false;
  }

  const cleanSubject = oneLine(subject);
  const from = env.emailFrom || `Nectar Pure <${env.smtpUser}>`;
  const smtp = getSmtpTransporter();

  if (smtp) {
    try {
      const info = await smtp.sendMail({
        from,
        to,
        subject: cleanSubject,
        html,
        text: toPlainText(html),
        ...(replyTo ? { replyTo: oneLine(replyTo) } : {}),
      });
      if (!env.isProd) {
        console.info(`[email] SMTP queued "${cleanSubject}" → ${to} (${info.messageId})`);
      }
      return (info.accepted?.length ?? 0) > 0;
    } catch (err) {
      console.error(`SMTP send failed for "${cleanSubject}":`, (err as Error).message);
      return false;
    }
  }

  // Fallback to Resend only when SMTP is not configured
  if (!env.resendKey) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: cleanSubject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(`Resend HTTP ${res.status} for "${cleanSubject}": ${errText}`);
    }
    return res.ok;
  } catch (err) {
    console.error("Resend request failed:", (err as Error).message);
    return false;
  }
}

const shell = (title: string, body: string) => `<!doctype html><html><body style="margin:0;background:#FAF7F2;font-family:Arial,Helvetica,sans-serif;color:#111111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:16px;overflow:hidden">
<tr><td style="background:#1E5631;color:#FFFFFF;padding:20px 24px;font-size:20px;font-weight:bold">Nectar Pure <span style="font-weight:normal;font-size:14px">· Taste of Purity</span></td></tr>
<tr><td style="padding:24px"><h1 style="font-size:20px;margin:0 0 12px">${escapeHtml(title)}</h1>${body}</td></tr>
<tr><td style="padding:16px 24px;background:#E8F3EA;font-size:12px;color:#123A20">Marketed &amp; packed by ${escapeHtml(company.legalName)}, ${escapeHtml(company.address)} · FSSAI Lic. No. ${escapeHtml(company.marketer.fssai)}<br>Manufactured by ${escapeHtml(company.manufacturer.name)} · FSSAI Lic. No. ${escapeHtml(company.manufacturer.fssai)}<br>GSTIN ${escapeHtml(company.gstin)} · ${escapeHtml(company.email)} · WhatsApp ${escapeHtml(company.whatsapp)}</td></tr>
</table></td></tr></table></body></html>`;

function itemsTable(o: OrderRecord): string {
  const rows = o.items
    .map((l) => `<tr><td style="padding:6px 0">${escapeHtml(l.name)} × ${l.qty}</td><td align="right">${formatINR(l.lineTotal)}</td></tr>`)
    .join("");
  const extra = [
    ["Subtotal", o.subtotal],
    ["Delivery", o.delivery_fee],
  ]
    .map(([k, v]) => `<tr><td style="padding:4px 0;color:#444">${k}</td><td align="right" style="color:#444">${v === 0 ? "Free" : formatINR(Number(v))}</td></tr>`)
    .join("");
  return `<table role="presentation" width="100%" style="border-top:1px solid #E8F3EA;margin:12px 0;font-size:14px">${rows}${extra}
<tr><td style="padding-top:8px;font-weight:bold">Total (incl. of all taxes)</td><td align="right" style="padding-top:8px;font-weight:bold">${formatINR(o.total)}</td></tr></table>`;
}

const addressBlock = (o: OrderRecord) =>
  escapeHtml(
    [o.customer_name, o.address.house, o.address.area, o.address.landmark, `${o.address.city}, ${o.address.state} – ${o.address.pincode}`, `+91 ${o.phone}`]
      .filter(Boolean)
      .join("\n"),
  ).replace(/\n/g, "<br>");

export async function sendOrderEmails(o: OrderRecord, deliveryFailed = false): Promise<void> {
  const tasks: Promise<boolean>[] = [];
  const tag = isTestOrder(o) ? "[TEST] " : "";

  if (o.email) {
    tasks.push(
      send(
        o.email,
        `${tag}Your Nectar Pure order ${o.id} is confirmed`,
        shell(
          `Thank you, ${o.customer_name.split(" ")[0]}! Your order is confirmed.`,
          `<p style="margin:0 0 8px">Order ID: <strong>${escapeHtml(o.id)}</strong></p>
<p style="margin:0 0 8px">Paid online via Razorpay.</p>
<p style="margin:0 0 8px">Estimated delivery: ${escapeHtml(SHIPPING.deliveryEstimate)}.</p>
${itemsTable(o)}
<p style="font-size:14px;margin:12px 0 4px"><strong>Delivering to</strong></p><p style="font-size:14px;margin:0">${addressBlock(o)}</p>
<p style="margin:20px 0 0"><a href="${SITE_URL}/track" style="background:#1E5631;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none;display:inline-block">Track your order</a></p>`,
        ),
        company.email,
      ),
    );
  }

  if (env.ownerEmail) {
    const shipping = deliveryFailed
      ? `<p style="margin:0 0 8px;color:#B5121B"><strong>Delivery was not booked automatically. Please ship this order by hand.</strong></p>`
      : o.awb
        ? `<p style="margin:0 0 8px">Courier: ${escapeHtml(o.courier ?? "")} · AWB ${escapeHtml(o.awb)}</p>`
        : o.shipment_id
          ? `<p style="margin:0 0 8px">Booked with your delivery partner. Assign a courier in its panel.</p>`
          : `<p style="margin:0 0 8px">Please ship this order. Delivery partner is not connected yet.</p>`;
    tasks.push(
      send(
        env.ownerEmail,
        `${tag}New order ${o.id} · ${formatINR(o.total)} · PAID`,
        shell(
          `New order ${o.id}`,
          `${shipping}${itemsTable(o)}
<p style="font-size:14px;margin:12px 0 4px"><strong>Ship to</strong></p><p style="font-size:14px;margin:0">${addressBlock(o)}</p>
${o.email ? `<p style="font-size:14px">Email: ${escapeHtml(o.email)}</p>` : ""}
${o.razorpay_payment_id ? `<p style="font-size:12px;color:#444">Razorpay payment: ${escapeHtml(o.razorpay_payment_id)}</p>` : ""}`,
        ),
        o.email || undefined,
      ),
    );
  }

  await Promise.all(tasks);
}

export function sendLoginCode(email: string, code: string): Promise<boolean> {
  return send(
    email,
    "Your Nectar Pure sign-in code",
    shell(
      "Your sign-in code",
      `<p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:0 0 12px">${escapeHtml(code)}</p>
<p style="margin:0 0 8px">Enter this code on the website to sign in. It works once and expires in 10 minutes.</p>
<p style="font-size:14px;color:#444;margin:0">We'll never ask you for this code by phone or WhatsApp. If you didn't ask for it, you can ignore this email.</p>`,
    ),
    company.email,
  );
}

const STATUS_COPY: Partial<Record<FulfilmentStatus, { subject: string; heading: string; message: string }>> = {
  packed: {
    subject: "is packed",
    heading: "Your order is packed!",
    message: "We've packed your Nectar Pure All-in-1 Masala fresh from our facility and it's getting ready for dispatch.",
  },
  shipped: {
    subject: "has been shipped",
    heading: "Your order is on the way!",
    message: "Great news — your Nectar Pure order has been handed over to our courier partner.",
  },
  delivered: {
    subject: "has been delivered",
    heading: "Your order was delivered!",
    message: "Your Nectar Pure All-in-1 Masala has arrived. Enjoy cooking, and feel free to share your feedback on our website!",
  },
  cancelled: {
    subject: "has been cancelled",
    heading: "Your order has been cancelled",
    message: "Your order has been cancelled. If you paid online, any applicable refund will be processed to your original payment method.",
  },
};

export async function sendFulfilmentEmail(o: OrderRecord, status: FulfilmentStatus): Promise<boolean> {
  const copy = STATUS_COPY[status];
  if (!o.email || !copy) return false;

  const trackingDetails = [
    o.courier ? `<p style="margin:0 0 6px"><strong>Courier:</strong> ${escapeHtml(o.courier)}</p>` : "",
    o.awb ? `<p style="margin:0 0 6px"><strong>Tracking / AWB:</strong> ${escapeHtml(o.awb)}</p>` : "",
    o.tracking_url
      ? `<p style="margin:14px 0 0"><a href="${escapeHtml(o.tracking_url)}" style="background:#1E5631;color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none;display:inline-block">Track shipment</a></p>`
      : `<p style="margin:14px 0 0"><a href="${SITE_URL}/track" style="background:#1E5631;color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none;display:inline-block">Track your order</a></p>`,
  ]
    .filter(Boolean)
    .join("");

  return send(
    o.email,
    `Your Nectar Pure order ${o.id} ${copy.subject}`,
    shell(
      copy.heading,
      `<p style="margin:0 0 10px">Order ID: <strong>${escapeHtml(o.id)}</strong></p>
<p style="margin:0 0 12px">${escapeHtml(copy.message)}</p>
${status === "cancelled" ? "" : trackingDetails}`,
    ),
    company.email,
  );
}

export async function sendContactEmail(c: ContactInput): Promise<boolean> {
  if (!features.email || !env.ownerEmail) {
    if (!env.isProd) {
      console.info("[contact email skipped — email not configured]", { name: c.name, email: c.email });
      return true;
    }
    return false;
  }
  return send(
    env.ownerEmail,
    `Website message from ${c.name}`,
    shell(
      `Message from ${c.name}`,
      `<p style="font-size:14px;margin:0 0 4px">Email: ${escapeHtml(c.email)}</p>
${c.phone ? `<p style="font-size:14px;margin:0 0 4px">Mobile: ${escapeHtml(c.phone)}</p>` : ""}
<p style="font-size:14px;white-space:pre-wrap;border-left:3px solid #2E9E3F;padding-left:12px">${escapeHtml(c.message)}</p>`,
    ),
    c.email,
  );
}
