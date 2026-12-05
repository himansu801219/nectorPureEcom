"use client";
import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Eyebrow } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { ButtonLink } from "@/components/ui/Button";
import { reviewsCopy } from "@/content/site-copy";
import { whatsappLink } from "@/lib/site";
import { track } from "@/lib/analytics";
import { WriteReviewModal } from "./WriteReviewModal";

export type DisplayReview = {
  id?: string;
  name: string;
  city: string;
  rating: number;
  title?: string | null;
  text: string;
  photo?: string;
  verified?: boolean;
  created_at?: string;
};

const SEED_REVIEWS: DisplayReview[] = [
  {
    id: "init-1",
    name: "Pooja Sharma",
    city: "Chandigarh",
    rating: 5,
    title: "Outstanding aroma and taste!",
    text: "Used this for chicken curry and paneer bhurji. The balance of whole spices like black cardamom and javitri gives it an authentic slow-cooked taste without adding separate spices.",
    verified: true,
  },
  {
    id: "init-2",
    name: "Rajesh Kumar",
    city: "Jalandhar",
    rating: 5,
    title: "Replaced 6 different masala boxes",
    text: "My mother was sceptical at first about an all-in-one blend, but now this is the only masala on our kitchen shelf. Daily dal and aloo gobi taste so much richer.",
    verified: true,
  },
  {
    id: "init-3",
    name: "Simran Kaur",
    city: "Ludhiana",
    rating: 5,
    title: "Fresh and pure, no artificial smell",
    text: "The freshness is immediately noticeable when you open the seal. No synthetic colour or unnecessary fillers. Very mild balanced heat and deep roasted aroma.",
    verified: true,
  },
];

/** A review without a photo shows a clean initial badge */
function Initial({ name }: { name: string }) {
  return (
    <div
      aria-hidden="true"
      className="grid h-full w-full place-items-center bg-gradient-to-br from-forest-deep via-forest to-forest-deep pb-16 font-display text-8xl font-extrabold text-white/90"
    >
      {name.trim().charAt(0).toUpperCase()}
    </div>
  );
}

function Stars({ rating, tone = "text-amber-400" }: { rating: number; tone?: string }) {
  return (
    <p className={`flex gap-0.5 ${tone}`} role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name="star" size={16} fill={i < rating ? "currentColor" : "none"} />
      ))}
    </p>
  );
}

/**
 * A review card: hovering (or tapping on mobile) zooms the photo/avatar and reveals the full review.
 */
function ReviewBlock({ review }: { review: DisplayReview }) {
  const [expanded, setExpanded] = useState(false);
  const isVerified = Boolean(review.verified);

  return (
    <li
      data-reveal
      tabIndex={0}
      role="button"
      aria-expanded={expanded}
      aria-label={`Review by ${review.name}, tap to ${expanded ? "collapse" : "read review"}`}
      onClick={() => setExpanded((v) => !v)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setExpanded((v) => !v);
        }
      }}
      className="group relative aspect-[4/5] w-[80vw] max-w-[310px] shrink-0 snap-start cursor-pointer select-none overflow-hidden rounded-[1.75rem] bg-forest-deep shadow-soft outline-none transition-all duration-500 hover:shadow-lift focus-visible:ring-4 focus-visible:ring-pure-green sm:w-[320px] md:w-[340px]"
    >
      <div className="absolute inset-0 transition-transform duration-[900ms] ease-out-soft group-hover:scale-110 group-focus:scale-110">
        {review.photo ? (
          <Image
            src={review.photo}
            alt={`Photo of ${review.name}`}
            fill
            sizes="(min-width: 1024px) 340px, (min-width: 640px) 320px, 80vw"
            className="object-cover"
          />
        ) : (
          <Initial name={review.name} />
        )}
      </div>

      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-ink/90 via-ink/40 to-transparent" />

      {/* Verified badge top-left on card */}
      {isVerified && (
        <div className="absolute left-3.5 top-3.5 z-10 flex items-center gap-1 rounded-full bg-forest/90 px-3 py-1 text-xs font-bold text-white shadow-md backdrop-blur-sm">
          <Icon name="check" size={13} className="text-pure-green" />
          <span>Verified Buyer</span>
        </div>
      )}

      {/* Name strip, resting state */}
      <div
        className={`absolute inset-x-0 bottom-0 p-5 text-white transition-opacity duration-300 ${
          expanded ? "pointer-events-none opacity-0" : "group-hover:opacity-0 group-focus:opacity-0"
        }`}
      >
        <Stars rating={review.rating} />
        <p className="mt-2 font-display text-xl font-bold leading-tight">{review.name}</p>
        <p className="text-sm text-white/85">{review.city}</p>
        {review.title && (
          <p className="mt-1 line-clamp-1 text-xs font-medium italic text-white/75">
            “{review.title}”
          </p>
        )}
        <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-white/70">
          Tap or hover to read
        </p>
      </div>

      {/* Full Review, on hover or tap */}
      <div
        className={`absolute inset-x-3 bottom-3 max-h-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl bg-white p-5 shadow-lift transition-transform duration-500 ease-out-soft ${
          expanded ? "translate-y-0" : "translate-y-[110%] group-hover:translate-y-0 group-focus:translate-y-0"
        }`}
      >
        <span aria-hidden="true" className="block font-display text-5xl font-extrabold leading-[0.6] text-pure-green">
          “
        </span>
        {review.title && (
          <h4 className="mt-1 font-display text-base font-bold text-ink">{review.title}</h4>
        )}
        <blockquote className="mt-1 text-sm leading-relaxed text-ink/85 sm:text-base">
          {review.text}
        </blockquote>
        <div className="mt-3 flex items-end justify-between gap-3 border-t border-ink/10 pt-3">
          <p className="min-w-0">
            <span className="block font-display font-bold leading-tight text-ink">{review.name}</span>
            <span className="text-xs text-ink/65">{review.city}</span>
          </p>
          <div className="shrink-0 text-right">
            <Stars rating={review.rating} tone="text-amber-500" />
            {isVerified && (
              <span className="mt-0.5 block text-[10px] font-bold text-forest">✓ Verified Buyer</span>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

export function Reviews() {
  const [list, setList] = useState<DisplayReview[]>(SEED_REVIEWS);
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const loadReviews = async () => {
    try {
      const res = await fetch("/api/reviews");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.reviews) && data.reviews.length > 0) {
          setList(data.reviews);
        }
      }
    } catch {
      // Keep seed fallback on error
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const updateScrollState = () => {
    const el = listRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const cardWidth = card ? card.offsetWidth + 20 : 340;
    const idx = Math.round(el.scrollLeft / cardWidth);
    if (idx !== activeIndex && idx >= 0 && idx < list.length) {
      setActiveIndex(idx);
    }
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 10);
  };

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [list]);

  const scrollToReview = (i: number) => {
    const el = listRef.current;
    if (!el) return;
    const card = el.children[i] as HTMLElement | undefined;
    if (card) {
      card.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      setActiveIndex(i);
    }
  };

  const scrollLeft = () => {
    listRef.current?.scrollBy({ left: -360, behavior: "smooth" });
  };

  const scrollRight = () => {
    listRef.current?.scrollBy({ left: 360, behavior: "smooth" });
  };

  // Compute rating average
  const count = list.length;
  const avg = count > 0 ? (list.reduce((acc, r) => acc + r.rating, 0) / count).toFixed(1) : "5.0";

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="section-pad bg-white overflow-hidden">
      <div className="container-x">
        {/* Header with Title, Navigation Arrows, and "Write a review" Button */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <Eyebrow className="text-forest">{reviewsCopy.eyebrow}</Eyebrow>
            <h2 id="reviews-title" data-split className="mt-4 text-display text-ink">
              {reviewsCopy.title}
            </h2>
            <div className="mt-3 flex items-center gap-2">
              <Stars rating={5} tone="text-amber-400" />
              <span className="text-sm font-semibold text-ink/80">
                {avg} / 5 from home cooks
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 sm:pt-0">
            {/* Horizontal X-Axis Scroll Left / Right Arrow Buttons */}
            {list.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={scrollLeft}
                  disabled={!canScrollLeft}
                  aria-label="Scroll left"
                  className="grid size-11 place-items-center rounded-full bg-cream text-forest transition hover:bg-leaf hover:text-forest-deep disabled:pointer-events-none disabled:opacity-35"
                >
                  <Icon name="arrowLeft" size={20} />
                </button>
                <button
                  type="button"
                  onClick={scrollRight}
                  disabled={!canScrollRight}
                  aria-label="Scroll right"
                  className="grid size-11 place-items-center rounded-full bg-cream text-forest transition hover:bg-leaf hover:text-forest-deep disabled:pointer-events-none disabled:opacity-35"
                >
                  <Icon name="arrowRight" size={20} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsWriteModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3.5 text-base font-bold text-white shadow-soft transition hover:bg-forest-deep hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-pure-green"
            >
              <Icon name="star" size={18} className="fill-amber-400 text-amber-400" />
              <span>Write a review</span>
            </button>
          </div>
        </div>

        {list.length > 0 && (
          <>
            {/* Horizontal X-Axis Scrolling Track */}
            <ul
              ref={listRef}
              onScroll={updateScrollState}
              className="no-scrollbar -mx-4 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 pt-2 scroll-smooth sm:-mx-6 sm:px-6 md:mx-0 md:px-0 lg:gap-6"
            >
              {list.map((r, i) => (
                <ReviewBlock key={r.id || `${r.name}-${i}`} review={r} />
              ))}
            </ul>

            {/* Horizontal dot indicator & swipe prompt */}
            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-xs font-semibold text-ink/50 uppercase tracking-wider">
                Scroll horizontally to explore reviews ({activeIndex + 1} of {list.length})
              </p>

              {list.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {list.map((r, i) => (
                    <button
                      key={r.id || `${r.name}-${i}`}
                      type="button"
                      onClick={() => scrollToReview(i)}
                      aria-label={`Go to review ${i + 1}`}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        activeIndex === i ? "w-6 bg-pure-green" : "w-2 bg-ink/20 hover:bg-ink/40"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Empty state fallback with options to write or WhatsApp */}
        {list.length === 0 && (
          <div
            data-reveal
            className="mt-10 grid items-center gap-8 overflow-hidden rounded-[2rem] bg-cream p-8 ring-1 ring-ink/5 md:grid-cols-[1fr_auto] md:p-12"
          >
            <div>
              <h3 className="text-title text-forest">{reviewsCopy.emptyTitle}</h3>
              <p className="mt-3 max-w-xl text-lead text-ink/75">{reviewsCopy.emptyBody}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setIsWriteModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-6 py-3.5 text-base font-bold text-white shadow-soft transition hover:bg-forest-deep"
              >
                <Icon name="star" size={18} className="fill-amber-400 text-amber-400" />
                Write a review
              </button>
              <ButtonLink
                href={whatsappLink(reviewsCopy.whatsappFeedback)}
                external
                variant="ghost"
                size="lg"
                onClick={() => track("whatsapp_click", { location: "reviews" })}
              >
                <Icon name="whatsapp" /> {reviewsCopy.emptyCta}
              </ButtonLink>
            </div>
          </div>
        )}
      </div>

      {/* Customer Write Review Modal */}
      <WriteReviewModal
        isOpen={isWriteModalOpen}
        onClose={() => setIsWriteModalOpen(false)}
        onSuccess={() => {
          loadReviews();
        }}
      />
    </section>
  );
}
