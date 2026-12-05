// Policy pages, written for an Indian prepaid packaged-food seller. They reflect the
// Consumer Protection Act, 2019, Consumer Protection (E-Commerce) Rules, 2020, Legal
// Metrology (Packaged Commodities) Rules, 2011, FSSAI requirements and the Digital
// Personal Data Protection Act, 2023. Have a lawyer read them once before launch, and
// keep them true: if how you work changes, change these too.
import { company } from "./site-copy";
import { SHIPPING } from "@/lib/products";

type Policy = { title: string; intro: string; updated: string; sections: { h: string; p?: string[]; ul?: string[] }[] };

const UPDATED = "2 November 2026";
const officer = company.grievanceOfficer;
const contactLine = `Email ${company.email} or WhatsApp ${company.whatsapp}.`;

const grievance: Policy["sections"][number] = {
  h: "Grievance officer",
  p: [
    `${officer.name}, ${officer.designation}, ${company.legalName}, ${company.address}. Email: ${company.email}. WhatsApp: ${company.whatsapp}.`,
    "We acknowledge every complaint within 48 hours and resolve it within one month of receiving it.",
    "If you're not satisfied, you can contact the National Consumer Helpline on 1915 or file a complaint with the Consumer Commission through the Government of India's e-Jagriti portal.",
  ],
};

export const shippingPolicy: Policy = {
  title: "Shipping policy",
  intro: "How and when your Nectar Pure order reaches you.",
  updated: UPDATED,
  sections: [
    {
      h: "Where we deliver",
      p: ["We deliver across India to pincodes served by our courier partners. If we can't deliver to your address, we'll tell you and refund your payment in full."],
    },
    {
      h: "Delivery charges",
      ul: [
        `A single 250 g pack has a delivery charge of ₹${SHIPPING.deliveryFee}.`,
        `Delivery is free on ${SHIPPING.freeFromPouches} or more 250 g packs, and on the 500 g and 1 kg options.`,
        "The delivery charge is always shown before you pay. There are no other charges at checkout.",
      ],
    },
    {
      h: "Dispatch and delivery time",
      ul: [
        "Orders are packed and dispatched within 1–2 working days of payment.",
        `Delivery usually takes ${SHIPPING.deliveryEstimate} from the order date, depending on your location and courier.`,
        "Sundays and public holidays are not counted as working days.",
      ],
    },
    {
      h: "Shelf life on delivery",
      p: ["Every pack shows its date of packing and best-before period. We dispatch stock so that it reaches you with at least 30% of its shelf life, or 45 days, remaining."],
    },
    {
      h: "Payment",
      p: ["All orders are paid online through Razorpay when you order. We do not offer Cash on Delivery."],
    },
    {
      h: "Tracking",
      p: ["Once your order ships, you can follow it on our Track Order page with your order ID and mobile number. Where available, a courier tracking link appears there too."],
    },
    {
      h: "Delays and failed delivery",
      p: [
        "Courier delays can happen because of weather, strikes or other events outside our control, and we'll keep you informed. If a parcel comes back because the address was incomplete or nobody was available after repeated attempts, contact us to arrange re-delivery or a refund of the product price.",
      ],
    },
    {
      h: "If the parcel looks damaged",
      p: [`Please take a photo before opening it, and tell us within 48 hours of delivery. ${contactLine} Our refund policy explains what happens next.`],
    },
    grievance,
  ],
};

export const refundPolicy: Policy = {
  title: "Refund & return policy",
  intro: "Masala is a food product, so opened packs can't be returned for taste preference. If something is wrong with your order, we'll make it right.",
  updated: UPDATED,
  sections: [
    {
      h: "When we replace or refund",
      ul: [
        "The pack arrives damaged, torn, leaking or tampered with.",
        "You received the wrong product or the wrong quantity.",
        "The product is past its best-before date on delivery, or is unfit to eat.",
        "The order was paid for but never delivered.",
      ],
    },
    {
      h: "How to raise a request",
      p: [
        `Contact us within 48 hours of delivery with your order ID and clear photos of the pack and the parcel. ${contactLine}`,
        "Once we've checked it, you choose a free replacement or a refund. We don't ask you to pay to send a faulty pack back.",
      ],
    },
    {
      h: "What we can't accept",
      ul: [
        "Packs that have been opened or used, unless the product itself is faulty.",
        "Returns because of personal taste or a change of mind after delivery, as this is a food product and can't be resold.",
      ],
      p: ["This policy doesn't take away any right you have under the Consumer Protection Act, 2019. If the product is defective, your rights under the law still apply even after the 48 hours."],
    },
    {
      h: "Refund time",
      ul: [
        "Refunds go back to your original payment method within 5–7 working days of approval. Your bank may take a little longer to show it.",
        "If money was taken for a payment that failed, it normally returns automatically within 5–7 working days. Tell us if it doesn't.",
        "Delivery charges are refunded when the mistake is ours.",
      ],
    },
    {
      h: "Cancellations",
      p: ["You can cancel free of charge any time before your order is dispatched, by contacting us with your order ID. You get a full refund, including the delivery charge. After dispatch an order can't be cancelled, but the conditions above still apply."],
    },
    grievance,
  ],
};

export const privacyPolicy: Policy = {
  title: "Privacy policy",
  intro: "What personal data we collect when you shop with Nectar Pure, why we need it, and the choices you have.",
  updated: UPDATED,
  sections: [
    {
      h: "Who is responsible for your data",
      p: [`This website is run by ${company.legalName}, ${company.address} ("we"). We decide how your personal data is used, and are the Data Fiduciary for it under India's Digital Personal Data Protection Act, 2023.`],
    },
    {
      h: "What we collect",
      ul: [
        "Order details you give us: name, mobile number, email (optional) and delivery address.",
        "If you create an account: your email address, the delivery details you save, and your order history. Delivery details you enter at checkout while signed in are saved to your account.",
        "A small security cookie that keeps you signed in for up to 30 days. It's essential for accounts, isn't used for advertising, and is removed when you sign out. Sign-in codes and this cookie's value are stored only in a scrambled (hashed) form.",
        "Messages you send through our contact form, email or WhatsApp.",
        "A payment reference and status from Razorpay. You enter your card, UPI or bank details directly with Razorpay, so we never see or store them.",
        "Your cart is saved in your own browser so it's there when you return. It isn't sent to us until you check out.",
        "If analytics are switched on, Google Analytics and the Meta Pixel record pages visited, device type and approximate location, using cookies.",
      ],
    },
    {
      h: "Why we use it",
      ul: [
        "To process, deliver and support your order, and send order confirmations and tracking.",
        "To answer your questions and handle complaints, returns and refunds.",
        "To meet legal, tax and accounting requirements, such as keeping invoices.",
        "To understand how the site is used so we can improve it.",
      ],
      p: ["We use your data only for these purposes. We don't sell it, and we don't send you marketing messages unless you've asked for them."],
    },
    {
      h: "Who we share it with",
      ul: [
        "Razorpay (payments), our courier partners (delivery), Supabase (order database), Resend (order emails), Vercel (website hosting), and Google and Meta (analytics, if switched on), each only as far as needed for their service. Some of these providers may store data outside India.",
        "Government authorities, when the law requires it.",
      ],
    },
    {
      h: "How long we keep it",
      p: ["We keep order records for as long as needed to fulfil your order and for the period that tax and accounting laws require, then delete them. Contact messages are deleted once they're no longer needed. Your account stays until you delete it, which you can do yourself at any time from the My account page. Past order records are then kept only for the legal period and are no longer linked to an account."],
    },
    {
      h: "Your rights",
      ul: [
        "Ask what personal data we hold about you and how it's used.",
        "Ask us to correct, complete or update it. If you have an account, you can change your details yourself on the My account page.",
        "Ask us to erase it, unless the law requires us to keep it. You can also withdraw any consent you've given, as easily as you gave it.",
        "Nominate someone to use these rights for you if you die or become unable to.",
        `Complain to us using the details below, and then to the Data Protection Board of India. To use any of these rights, write to ${company.email}.`,
      ],
    },
    {
      h: "Children",
      p: ["This website is meant for adults. If you're under 18, please ask a parent or guardian to place your order."],
    },
    {
      h: "Security",
      p: ["Data travels over encrypted HTTPS connections, payments are handled by a PCI-DSS compliant provider, and our order database can only be reached from our own server. If a breach affects your data, we'll tell you and the authorities as the law requires."],
    },
    grievance,
    { h: "Changes to this policy", p: ["If we change this policy we'll update the date at the top of this page."] },
  ],
};

export const terms: Policy = {
  title: "Terms & conditions",
  intro: "The terms that apply when you use this website and buy from Nectar Pure.",
  updated: UPDATED,
  sections: [
    {
      h: "Who we are",
      ul: [
        `Seller, marketer and packer: ${company.marketer.name}, ${company.address}. FSSAI Lic. No. ${company.marketer.fssai}. GSTIN ${company.gstin}.`,
        `Manufacturer: ${company.manufacturer.name}. FSSAI Lic. No. ${company.manufacturer.fssai}.`,
        `Contact: ${company.email}, WhatsApp ${company.whatsapp}.`,
      ],
    },
    {
      h: "Orders and contract",
      ul: [
        "You must be 18 or older, or have a parent or guardian's permission, to place an order.",
        "Your order is confirmed when your payment succeeds and you receive an order ID.",
        "We may cancel an order, with a full refund, if the product is out of stock, the price shown was an obvious error, or we can't deliver to your address.",
      ],
    },
    {
      h: "Prices and payment",
      ul: [
        "Prices are in Indian Rupees and include all taxes. We never charge above the MRP printed on the pack.",
        "Any delivery charge is shown before you pay. There are no hidden charges.",
        "All orders are paid online through Razorpay. We do not offer Cash on Delivery.",
        "A GST invoice is issued for every order.",
      ],
    },
    {
      h: "Delivery, returns and refunds",
      p: ["Delivery is covered by our Shipping Policy, and returns and refunds by our Refund Policy. Both form part of these terms."],
    },
    {
      h: "Product information",
      p: [
        "We show product details as accurately as we can. Pack colours may look slightly different on your screen, and any illustrations of dishes or our process are for explanation only. The ingredients, nutrition information and best-before date printed on the pack you receive are the authoritative information.",
        "This product contains spices. If you have an allergy or dietary restriction, please read the ingredient list before use. Usage suggestions on this website are general guidance.",
      ],
    },
    {
      h: "Reviews",
      p: ["Reviews on this website come from real customers, published with their permission. We don't publish fake reviews, and we don't remove genuine reviews for being negative, unless they're abusive or unlawful."],
    },
    {
      h: "Use of this website",
      p: ["Please don't misuse the website, interfere with its security or place fraudulent orders. The website's content, and the Nectar Pure name and logo, belong to us and may not be used without our written permission."],
    },
    {
      h: "Liability",
      p: ["Nothing in these terms limits your rights under the Consumer Protection Act, 2019 or any other law that protects you. Apart from those rights, our liability for an order is limited to the amount you paid for it, and we aren't responsible for delays caused by events outside our reasonable control."],
    },
    {
      h: "Governing law and disputes",
      p: ["These terms are governed by the laws of India. Please contact us first so we can try to resolve any problem. Otherwise courts at Purnea, Bihar have jurisdiction, but this doesn't affect your right to file a consumer complaint where you live or work."],
    },
    grievance,
  ],
};
