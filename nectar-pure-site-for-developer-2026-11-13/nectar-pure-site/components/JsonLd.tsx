import { company, product, reviews } from "@/content/site-copy";
import { PACKS, PRODUCT } from "@/lib/products";
import { SITE_URL } from "@/lib/site";

/** Serialises JSON-LD safely: "<" is escaped so content can't close the script tag. */
function ld(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export function OrganizationJsonLd() {
  const sameAs = Object.values(company.social).filter((u) => /^https:\/\//.test(u));
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={ld({
        "@context": "https://schema.org",
        "@type": "Organization",
        name: company.brand,
        legalName: company.legalName,
        url: SITE_URL,
        logo: `${SITE_URL}/brand/logo.png`,
        email: company.email,
        slogan: company.tagline,
        address: {
          "@type": "PostalAddress",
          streetAddress: "Chandpur Bhangha",
          addressLocality: "Purnea",
          addressRegion: "Bihar",
          postalCode: "854202",
          addressCountry: "IN",
        },
        ...(sameAs.length ? { sameAs } : {}),
      })}
    />
  );
}

export function ProductJsonLd() {
  const rated = reviews.length > 0;
  const avg = rated ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={ld({
        "@context": "https://schema.org",
        "@type": "Product",
        name: PRODUCT.name,
        description: product.seoDescription,
        image: [`${SITE_URL}/product/pack-front.png`, `${SITE_URL}/product/pack-back-label.webp`],
        brand: { "@type": "Brand", name: company.brand },
        category: "Spice blend",
        sku: PACKS[0].sku,
        offers: PACKS.map((p) => ({
          "@type": "Offer",
          sku: p.sku,
          name: `${PRODUCT.shortName} ${p.netWeight}`,
          price: p.price.toFixed(2),
          priceCurrency: "INR",
          availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url: `${SITE_URL}/#buy`,
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@type": "Organization", name: company.legalName },
        })),
        // Only real reviews ever produce a rating.
        ...(rated
          ? {
              aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: reviews.length },
              review: reviews.map((r) => ({
                "@type": "Review",
                author: { "@type": "Person", name: r.name },
                datePublished: r.date,
                reviewBody: r.text,
                reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
              })),
            }
          : {}),
      })}
    />
  );
}
