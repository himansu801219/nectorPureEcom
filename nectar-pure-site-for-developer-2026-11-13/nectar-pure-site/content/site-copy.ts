// All website wording lives here so it can be edited without touching components.
// Facts taken from the printed pack (ingredients, claims, shelf life, address)
// are marked "from pack".

export const company = {
  brand: "Nectar Pure",
  tagline: "Taste of Purity",
  taglineHindi: "शुद्धता का स्वाद", // from pack
  legalName: "Nectar Pure Lifestyle LLP",
  address: "Chandpur Bhangha, Purnea, Bihar, India – 854202", // from pack (office address)
  email: "support@nectarpurelifestyle.com", // from pack
  whatsapp: "+91 93346 91830", // shown on the site; the link number is in lib/site.ts
  gstin: "10AAXFN7132K1ZZ",
  manufacturer: { name: "Himanshu Kumar", fssai: "20425343000029" },
  marketer: { name: "Nectar Pure Lifestyle LLP", fssai: "20426342000015" },
  // Required by the Consumer Protection (E-Commerce) Rules, 2020. Change if someone else handles complaints.
  grievanceOfficer: { name: "Himanshu Kumar", designation: "Grievance Officer" },
  domain: "nectarpurelifestyle.com",
  // Add full https:// links to show the icons in the footer.
  social: {
    instagram: "",
    youtube: "",
    facebook: "",
  },
} as const;

export const product = {
  name: "All-in-1 Masala",
  fullName: "Nectar Pure All-in-1 Masala",
  // from pack, exactly as printed
  ingredients:
    "Turmeric, Coriander, Chilli, Dry Mango, Salt, Black Pepper, Cumin, Black Cardamom, Bay Leaf, Dry Ginger, Nutmeg, Clove, Cinnamon & Javitri.",
  claims: "No artificial colour and preservatives added.", // from pack
  shelfLife: "Best before 9 months from the date of packing.", // from pack
  storage: "Keep in a cool, hygienic and dry place. Once opened, keep in an airtight container.", // from pack
  // from pack, per 100 g (sodium left out: the printed value is a known mistake)
  nutrition: [
    ["Energy", "303.57 kcal"],
    ["Protein", "9.86 g"],
    ["Fat", "12.62 g"],
    ["Trans fat", "0 g"],
    ["Carbohydrates", "56.50 g"],
    ["Fibre", "26.50 g"],
  ] as const,
  seoDescription:
    "Nectar Pure All-in-1 Masala — one all purpose masala for dal, sabzi, paneer, chicken and rice. 14 ingredients, no artificial colour or preservatives added. Pay securely online with free delivery on 2 or more packs.",
} as const;

export const nav = {
  links: [
    { href: "/#inside", label: "What's inside" },
    { href: "/#dishes", label: "Recipes" },
    { href: "/#process", label: "Our process" },
    { href: "/#faq", label: "FAQ" },
    { href: "/track", label: "Track order" },
  ],
  buy: "Buy now",
  cartLabel: "Open cart",
  accountLabel: "My account",
  skip: "Skip to content",
};

export const preloader = { brand: "Nectar", badge: "PURE", tagline: "Taste of Purity" };

export const hero = {
  eyebrow: "All-in-1 Masala",
  headline: ["One masala.", "Every dish."],
  subline: ["Dal, sabzi, paneer, chicken, rice –", "one pack does it all."],
  primaryCta: "Buy now", // price is appended automatically
  secondaryCta: "See what's inside",
  scrollHint: "Scroll",
  posterAlt: "Nectar Pure All-in-1 Masala pouch — dark green pack with a cast-iron pan of Indian dishes",
  canvasLabel:
    "Interactive 3D view of the Nectar Pure All-in-1 Masala pouch, a glossy dark green pack showing a pan of dal, paneer, chicken and sabzi.",
};

export const problem = {
  eyebrow: "The problem",
  title: "Ten dabbas to one pack",
  counterFrom: "10 masalas",
  counterTo: "1 pack",
  body: "Stop juggling ten jars. Get the perfect balance in one.",
  jars: [
    { slug: "dhaniya", name: "Dhaniya", english: "Coriander powder" },
    { slug: "mirch", name: "Mirch", english: "Chilli powder" },
    { slug: "mutton-masala", name: "Mutton masala", english: "For mutton curry" },
    { slug: "egg-masala", name: "Egg masala", english: "For egg curry" },
    { slug: "fish-curry-masala", name: "Fish curry masala", english: "For fish curry" },
    { slug: "garam-masala", name: "Garam masala", english: "Aromatic blend" },
    { slug: "haldi", name: "Haldi", english: "Turmeric powder" },
    { slug: "chole-masala", name: "Chole masala", english: "For chole" },
    { slug: "sabji-masala", name: "Sabji masala", english: "For mixed veg" },
    { slug: "chicken-masala", name: "Chicken masala", english: "For chicken curry" },
  ],
};

export const solution = {
  eyebrow: "The solution",
  title: "Every spice. One pack.",
  intro: "All 14 ingredients from the label, brought together in a single blend.",
  hint: "Keep scrolling",
  // Names as printed on the pack. Each key matches a spice model and an image in /public/spices.
  spices: [
    { key: "cinnamon", name: "Cinnamon" },
    { key: "turmeric", name: "Turmeric" },
    { key: "clove", name: "Clove" },
    { key: "chilli", name: "Chilli" },
    { key: "bay", name: "Bay Leaf" },
    { key: "pepper", name: "Black Pepper" },
    { key: "cardamom", name: "Black Cardamom" },
    { key: "mace", name: "Javitri" },
    { key: "coriander", name: "Coriander" },
    { key: "ginger", name: "Dry Ginger" },
    { key: "nutmeg", name: "Nutmeg" },
    { key: "mango", name: "Dry Mango" },
    { key: "cumin", name: "Cumin" },
    { key: "salt", name: "Salt" },
  ],
  words: ["Collide", "Blend", "Pack"],
  endTitle: "14 ingredients. 1 pouch.",
  endBody: "The All-in-1 Masala, ready for every dish.",
  cta: "Get the All-in-1 Masala",
};

export const inside = {
  eyebrow: "Inside the pack",
  title: "14 ingredients. One balanced blend.",
  intro: "Every spoon carries the whole spice box — measured so you don't have to.",
  groups: [
    { name: "Turmeric & Coriander", line: "The golden, earthy base every curry starts with.", color: "turmeric" },
    { name: "Chilli & Black Pepper", line: "Balanced heat with a warm, peppery finish.", color: "chilli" },
    { name: "Cumin & Dry Ginger", line: "Toasty depth with a gentle zing.", color: "cumin" },
    { name: "Dry Mango & Salt", line: "A soft tang and seasoning that lifts every bite.", color: "coriander" },
    { name: "Black Cardamom, Bay Leaf & Clove", line: "Smoky whole-spice warmth, like a slow-cooked tadka.", color: "cumin" },
    { name: "Cinnamon, Nutmeg & Javitri", line: "Sweet, fragrant notes that round off the blend.", color: "chilli" },
  ],
  fullListLabel: "Full ingredient list (as printed on the pack)",
};

export const dishes = {
  eyebrow: "One masala, every dish",
  title: "From weekday veg to Sunday chicken",
  intro: "The same pack, every meal. Scroll through a few favourites.",
  usageHint: "Add to taste: start with a little, then add more",
  items: [
    { slug: "chicken-curry", name: "Chicken curry", image: "/dishes/bowls/chicken-curry.webp" },
    { slug: "mutton-curry", name: "Mutton curry", image: "/dishes/bowls/mutton-curry.webp" },
    { slug: "paneer-masala", name: "Paneer masala", image: "/dishes/bowls/paneer-masala.webp" },
    { slug: "chana-masala", name: "Chana masala", image: "/dishes/bowls/chana-masala.webp" },
    { slug: "mixed-veg", name: "Mixed veg", image: "/dishes/bowls/mixed-veg.webp" },
    { slug: "fish-curry", name: "Fish curry", image: "/dishes/bowls/fish-curry.webp" },
    { slug: "egg-curry", name: "Egg curry", image: "/dishes/bowls/egg-curry.webp" },
  ],
};

export const processCopy = {
  eyebrow: "How we keep it pure",
  title: "Five careful steps from farm to pouch",
  steps: [
    {
      title: "Sourcing from farms",
      body: "We source our whole spices from farms, so every pack starts with the real crop.",
      alt: "Animation of a farmer picking red chillies from plants in a sunny field and dropping them into a basket",
    },
    {
      title: "Cleaning and hand-picking",
      body: "Every batch is cleaned and picked by hand, so only good whole spices move ahead.",
      alt: "Animation of a worker in an apron and cap picking spices by hand from a tray into a clean bowl",
    },
    {
      title: "Drying in a dryer machine",
      body: "The cleaned spices are dried in a dryer machine, ready for an even grind.",
      alt: "Animation of a steel dryer cabinet with trays of spices inside, warm air flowing and its fan spinning",
    },
    {
      title: "Cold grinding in a hammer mill",
      body: "Our hammer mill grinds the spices while keeping them cold, so their taste and aroma stay as they are.",
      alt: "Animation of a hammer mill with whole spices falling in, hammers spinning, cold air flowing in and powder falling out",
    },
    {
      title: "Hygienic packing",
      body: "The masala is sealed into laminated pouches by an automatic machine to lock in its aroma.",
      alt: "Animation of an automatic packing machine filling and sealing Nectar Pure pouches on a moving conveyor",
    },
  ],
};

// Only claims that are printed on the pack or are plain facts about the product.
export const why = {
  eyebrow: "Why Nectar Pure",
  title: "Honest masala, nothing to hide",
  cards: [
    { scene: "blend", title: "14 ingredients, one blend", body: "Turmeric, coriander, chilli, cumin, whole spices and more, already balanced.", alt: "Animation of whole spices falling into one bowl of masala" },
    { scene: "colour", title: "No artificial colour added", body: "The colour in your curry comes from the spices themselves.", alt: "Animation of a bottle of artificial colour crossed out beside natural turmeric and chilli" },
    { scene: "preservative", title: "No preservatives added", body: "Just spices and salt. Store it dry and airtight and it keeps for 9 months.", alt: "Animation of a bubbling chemical flask crossed out beside a green shield with a tick" },
    { scene: "veg", title: "100% vegetarian", body: "Marked with the green veg symbol, as printed on every pack.", alt: "Animation of a growing green plant beside the green vegetarian symbol" },
    { scene: "fssai", title: "FSSAI licensed", body: `Manufacturer Lic. No. ${company.manufacturer.fssai}. Marketer Lic. No. ${company.marketer.fssai}.`, alt: "Animation of two food licence certificates being stamped approved" },
    { scene: "jars", title: "Replaces a shelf of jars", body: "One pouch instead of ten dabbas — less clutter, less guesswork.", alt: "Animation of spice jars flying into one Nectar Pure pouch" },
  ],
};

export type Review = {
  name: string;
  city: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  date: string; // YYYY-MM-DD
  photo?: string; // e.g. "/reviews/priya.webp" (the customer's own photo, used with their permission)
};

// REAL customer reviews only, with the customer's permission to use their name and photo.
// Fake or invented reviews are illegal in India (an unfair trade practice under the Consumer
// Protection Act, 2019). The section shows the "first customers" panel until this list has reviews.
export const reviews: Review[] = [];

// Layout preview only: appears when running on your own computer, never on the live website.
export const sampleReviews: Review[] = [
  { name: "Sample customer 1", city: "City", rating: 5, date: "2026-01-01", text: "This is sample text. A real customer's review appears here, in their own words." },
  { name: "Sample customer 2", city: "City", rating: 5, date: "2026-01-01", text: "This is sample text. Hovering over the block zooms the photo and shows the full review." },
  { name: "Sample customer 3", city: "City", rating: 4, date: "2026-01-01", text: "This is sample text. Add real reviews and photos in content/site-copy.ts to replace these." },
];

export const reviewsCopy = {
  eyebrow: "Reviews",
  title: "What home cooks say",
  sampleNote: "Sample layout. Shown only on your computer, never on the live website.",
  emptyTitle: "Be among our first customers",
  emptyBody:
    "We're new, and we'd rather show you no reviews than fake ones. Try a pack and tell us honestly what you think — your feedback shapes the next batch.",
  emptyCta: "Share feedback on WhatsApp",
  whatsappFeedback: "Hi Nectar Pure! Here's my feedback on the All-in-1 Masala: ",
};

export const buy = {
  eyebrow: "Order now",
  gallery: {
    label: "Product images",
    show: "Show",
    hintHover: "Move your cursor across the image to see every side",
    hintSwipe: "Swipe the image to see every side",
    slides: [
      { key: "spin", label: "360° view", image: "/product/pack-front.webp", alt: "Nectar Pure All-in-1 Masala pouch turning in 3D" },
      { key: "front", label: "Front", image: "/product/pack-front.webp", alt: "Front of the Nectar Pure All-in-1 Masala pouch" },
      { key: "back", label: "Back", image: "/product/pack-back-cut.webp", alt: "Back of the pouch with ingredients, nutrition values and FSSAI licence number" },
      { key: "both", label: "Both sides", image: "/product/pack-both.webp", alt: "Front and back of the Nectar Pure All-in-1 Masala pouch together" },
    ],
  },
  title: "Bring home the All-in-1 Masala",
  packLabel: "Choose pack size",
  qtyLabel: "Quantity (250 g packs)",
  addToCart: "Add to cart",
  buyNow: "Buy now",
  whatsapp: "Order on WhatsApp",
  whatsappMessage: (weight: string, packs: number) =>
    `Hi Nectar Pure! I'd like to order All-in-1 Masala — ${weight} (${packs} × 250 g). Please share the details.`,
  youAreBuying: (weight: string, packs: number) => `You're buying ${weight}${packs > 1 ? ` (${packs} × 250 g)` : ""}`,
  freeDelivery: "Free delivery",
  deliveryCharge: (fee: string) => `${fee} delivery charge`,
  addOneMore: "Add 1 more pack for free delivery",
  sellingPrice: "Selling price, incl. of all taxes",
  trust: [
    { icon: "fssai", label: "FSSAI licensed" },
    { icon: "lock", label: "Secure payment via Razorpay" },
    { icon: "truck", label: "Free delivery on 2 or more packs" },
    { icon: "pin", label: "Delivered in 3–7 working days" },
  ],
  compliance: {
    mrpLabel: "MRP (incl. of all taxes)",
    netWeightLabel: "Net quantity",
    unitPriceLabel: "Unit sale price",
    bestBeforeLabel: "Best before",
    bestBefore: "9 months from the date of packing (see pack)",
    originLabel: "Country of origin",
    origin: "India",
    manufacturedBy: "Manufactured by",
    marketedBy: "Marketed & packed by",
    fssaiLabel: "FSSAI Lic. No.",
    gstinLabel: "GSTIN",
    careLabel: "Customer care",
    nutritionTitle: "Nutrition value (per 100 g)",
  },
};

export const faq = {
  eyebrow: "FAQ",
  title: "Questions, answered",
  items: [
    { q: "What is the shelf life?", a: "Best before 9 months from the date of packing. Keep it in a cool, dry place and, once opened, in an airtight container." },
    { q: "How much masala should I use?", a: "Start with a little, taste, and add more. Every dish and every kitchen likes a different strength." },
    { q: "Is it very spicy?", a: "It contains chilli and black pepper, so it has some heat. For a milder dish, simply use less masala." },
    { q: "Where do you deliver and how long does it take?", a: "We deliver across India to every pincode our courier partners serve. Orders usually arrive in 3–7 working days. You'll get your order ID right after checkout and can follow it on the Track Order page." },
    { q: "How much is delivery?", a: "Delivery is free on 2 or more 250 g packs, and on the 500 g and 1 kg options. A single 250 g pack has a ₹40 delivery charge, shown clearly before you pay." },
    { q: "Do I need an account to order?", a: "No. You can check out without one. With an account you sign in using a code sent to your email, your details are filled in for you, and you can see all your orders in one place." },
    { q: "How can I pay?", a: "Pay securely online with UPI, cards, netbanking or wallets through Razorpay. We don't offer Cash on Delivery." },
    { q: "Can I return or replace an order?", a: "Because this is a food product, opened packs can't be returned for taste preference. If your pack arrives damaged, leaking, wrong or past its best-before date, message us within 48 hours with a photo and we'll replace it or refund you. See our refund policy for details." },
  ],
};

export const footer = {
  blurb: "One all-in-one masala for every Indian kitchen.",
  quickLinks: [
    { href: "/#inside", label: "What's inside" },
    { href: "/#buy", label: "Buy now" },
    { href: "/track", label: "Track order" },
    { href: "/account", label: "My account" },
    { href: "/about", label: "About us" },
    { href: "/contact", label: "Contact" },
  ],
  policyLinks: [
    { href: "/shipping-policy", label: "Shipping policy" },
    { href: "/refund-policy", label: "Refund policy" },
    { href: "/privacy-policy", label: "Privacy policy" },
    { href: "/terms", label: "Terms & conditions" },
  ],
  copyright: "Nectar Pure Lifestyle LLP",
};

export const stickyBar = { cta: "Buy now" };

export const cart = {
  title: "Your cart",
  empty: "Your cart is empty.",
  emptyCta: "Shop All-in-1 Masala",
  subtotal: "Subtotal",
  delivery: "Delivery",
  free: "Free",
  total: "Total",
  checkout: "Checkout",
  remove: "Remove",
  packsLabel: "Quantity (250 g packs)",
  freeDeliveryNudge: "Add 1 more pack for free delivery",
  freeDeliveryUnlocked: "You've unlocked free delivery",
  added: "Added to cart",
};

export const checkout = {
  title: "Checkout",
  subtitle: "No account needed. Takes under a minute.",
  contactTitle: "Contact",
  addressTitle: "Delivery address",
  paymentTitle: "Payment",
  summaryTitle: "Order summary",
  online: "Pay online (UPI, cards, netbanking, wallets)",
  onlineHint: "Instant confirmation through Razorpay. No extra fee.",
  onlineUnavailable: "Online payment is being set up. Please order on WhatsApp for now.",
  placeOrder: (amount: string) => `Pay securely · ${amount}`,
  agree: "By paying you agree to our",
  and: "and",
  terms: "Terms & Conditions",
  privacy: "Privacy Policy",
  processing: "Placing your order…",
  emptyCart: "Your cart is empty — add a pack to check out.",
  fields: {
    name: "Full name",
    phone: "Mobile number",
    email: "Email (optional, for your receipt)",
    pincode: "Pincode",
    house: "House / flat / building",
    area: "Area / street",
    landmark: "Landmark (optional)",
    city: "City",
    state: "State",
  },
  pincodeLooking: "Finding your city…",
  pincodeFound: "City and state filled from your pincode",
  pincodeFail: "Couldn't look up this pincode — please type your city and state.",
  paymentCancelled: "Payment was cancelled. Your order is saved — you can try again.",
  genericError: "Something went wrong. Please try again, or order on WhatsApp.",
  secureNote: "Payments are processed securely by Razorpay. We never see your card or UPI PIN.",
};

export const account = {
  title: "My account",
  intro: "See your orders and keep your delivery details ready for next time.",
  unavailable: "Accounts are being set up. You can still order without one.",
  emailLabel: "Email address",
  emailHint: "New here? This creates your account. There's no password to remember.",
  // Privacy notice under the sign-in form (Digital Personal Data Protection Act, 2023).
  privacyNotice: "We use your email only to sign you in and show your orders. You can delete your account any time. Details in our",
  privacyLink: "Privacy Policy",
  sendCode: "Send me a code",
  sending: "Sending…",
  codeLabel: "6-digit code",
  codeSent: (email: string) => `We've sent a code to ${email}. It works once and expires in 10 minutes.`,
  devCode: (code: string) => `Local test mode (email delivery fallback): here is your code: ${code}`,
  verify: "Sign in",
  verifying: "Signing in…",
  resend: "Send a new code",
  changeEmail: "Use a different email",
  hello: (name: string | null) => (name ? `Hello, ${name.split(" ")[0]}` : "Hello"),
  signOut: "Sign out",
  ordersTitle: "Your orders",
  noOrders: "No orders yet. Orders you place while signed in appear here.",
  shop: "Shop All-in-1 Masala",
  detailsTitle: "Delivery details",
  detailsHint: "We fill these in at checkout for you. They also update each time you order while signed in.",
  save: "Save details",
  saved: "Saved.",
  deleteTitle: "Delete my account",
  deleteBody: "This erases your profile and signs you out everywhere. We keep past order records because tax law requires it, but they'll no longer be linked to an account.",
  deleteConfirm: "Yes, delete my account",
  deleteCancel: "Keep my account",
  genericError: "Something went wrong. Please try again.",
  checkoutSignedIn: (email: string) => `Ordering as ${email}. We'll save these details to your account for next time.`,
  checkoutGuest: "Have an account? Sign in to use your saved details",
  checkoutSignIn: "Sign in",
};

export const orderPages = {
  successTitle: "Thank you! Your order is placed.",
  successBodyOnline: "Payment received. We'll pack your masala and send tracking details soon.",
  orderIdLabel: "Order ID",
  track: "Track your order",
  continue: "Back to home",
  failedTitle: "Payment didn't go through",
  failedBody: "No money was taken, or if it was, it will be refunded automatically by your bank within 5–7 days. Your order is saved — you can try paying again.",
  retry: "Try again",
  orWhatsapp: "Order on WhatsApp instead",
};

export const track = {
  title: "Track your order",
  intro: "Enter the order ID from your confirmation and the mobile number you ordered with.",
  orderId: "Order ID (e.g. NP-7KQ4MX)",
  phone: "Mobile number",
  submit: "Track order",
  notFound: "We couldn't find an order with those details. Check the order ID and mobile number.",
  statuses: {
    new: "Order received",
    packed: "Packed",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
  } as Record<string, string>,
  payment: {
    pending: "Awaiting payment",
    paid: "Paid online",
    failed: "Payment failed",
    refunded: "Refunded",
  } as Record<string, string>,
  courier: "Courier",
  trackingLink: "Open courier tracking",
};

export const about = {
  title: "About Nectar Pure",
  story: [
    "Nectar Pure comes from Purnea, Bihar, with one simple idea: a home kitchen shouldn't need ten different masala boxes to cook one good meal.",
    "So we brought 14 ingredients together in a single blend for dal, sabzi, paneer, chicken and rice, sealed fresh in one pack.",
  ],
  promiseTitle: "The “Taste of Purity” promise",
  promise:
    "Real spices, honestly labelled. No artificial colour and no preservatives added, an FSSAI licence on every pack, and a blend balanced so one spoon does the work of a whole spice box.",
  legal: "Nectar Pure is a brand of Nectar Pure Lifestyle LLP.",
};

export const contact = {
  title: "Contact us",
  intro: "Questions about an order, bulk buying or the masala itself? Email or WhatsApp us. We usually reply within a working day.",
  form: {
    name: "Your name",
    email: "Email",
    phone: "Mobile number (optional)",
    message: "Message",
    submit: "Send message",
    sending: "Sending…",
    success: "Thanks! Your message is on its way. We'll get back to you soon.",
    error: "Couldn't send your message. Please email or WhatsApp us instead.",
    // Privacy notice under the form (Digital Personal Data Protection Act, 2023).
    notice: "We use your name, email and number only to reply to this message, and delete the message once it's dealt with. Details in our",
    noticeLink: "Privacy Policy",
  },
};

export const notFound = {
  title: "This page wandered off the spice shelf",
  body: "The page you're looking for doesn't exist or has moved.",
  cta: "Back to home",
};

