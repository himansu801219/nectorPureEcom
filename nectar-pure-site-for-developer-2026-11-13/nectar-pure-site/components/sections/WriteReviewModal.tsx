"use client";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

type WriteReviewModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

const RATING_LABELS: Record<number, string> = {
  1: "Disappointed",
  2: "Could be better",
  3: "Good / Average",
  4: "Very good!",
  5: "Loved it! Excellent",
};

export function WriteReviewModal({ isOpen, onClose, onSuccess }: WriteReviewModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [orderId, setOrderId] = useState("");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const activeRating = hoverRating ?? rating;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);

    if (name.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (city.trim().length < 2) {
      setError("Please enter your city.");
      return;
    }
    if (text.trim().length < 10) {
      setError("Please write at least 10 characters in your review.");
      return;
    }

    setBusy(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          city: city.trim(),
          rating,
          title: title.trim(),
          text: text.trim(),
          orderId: orderId.trim().toUpperCase(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setSubmitted(true);
        if (onSuccess) onSuccess();
      } else {
        setError(data.error || "Couldn't submit review. Please try again.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleClose = () => {
    setError(null);
    setSubmitted(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="write-review-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm animate-[fade-in_0.2s_ease-out]"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-ink/10 sm:p-8 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close dialog"
          className="absolute right-5 top-5 grid size-10 place-items-center rounded-full bg-cream text-ink/70 transition hover:bg-leaf hover:text-forest"
        >
          <Icon name="close" size={20} />
        </button>

        {submitted ? (
          <div className="py-6 text-center space-y-4">
            <div className="mx-auto grid size-16 place-items-center rounded-full bg-leaf text-forest">
              <Icon name="check" size={32} />
            </div>
            <h3 className="text-2xl font-display font-extrabold text-forest">Thank you, {name}!</h3>
            <p className="text-ink/80 text-sm max-w-sm mx-auto">
              Your review has been submitted successfully and is now featured on our customer review wall.
            </p>
            <div className="pt-4">
              <Button variant="primary" size="lg" onClick={handleClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <span className="inline-block rounded-md bg-leaf px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-forest">
                Share your feedback
              </span>
              <h2 id="write-review-title" className="mt-2 text-2xl font-display font-extrabold text-ink sm:text-3xl">
                Write a Review
              </h2>
              <p className="mt-1 text-sm text-ink/70">
                Tell us about the dishes you made and how Nectar Pure All-in-1 Masala tasted!
              </p>
            </div>

            {/* Star Rating Picker */}
            <div>
              <label className="block text-sm font-bold text-ink">
                Your Rating <span className="text-purity-red">*</span>
              </label>
              <div className="mt-2 flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1 transition-transform hover:scale-125 focus:outline-none"
                  >
                    <Icon
                      name="star"
                      size={32}
                      className={`transition-colors ${
                        star <= activeRating ? "text-amber-400 fill-amber-400" : "text-ink/20"
                      }`}
                      fill={star <= activeRating ? "currentColor" : "none"}
                    />
                  </button>
                ))}
                <span className="ml-3 text-sm font-semibold text-forest">
                  {RATING_LABELS[activeRating] || ""}
                </span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="review-name"
                label="Your Name"
                placeholder="e.g. Priya Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                required
              />
              <Field
                id="review-city"
                label="City / Town"
                placeholder="e.g. Jalandhar, Punjab"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                maxLength={60}
                required
              />
            </div>

            <div>
              <Field
                id="review-order-id"
                label="Order ID (Optional)"
                placeholder="e.g. NP-7KQ4MX"
                hint="Verified orders receive a green 'Verified Buyer' badge"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value.toUpperCase())}
                maxLength={10}
              />
            </div>

            <div>
              <Field
                id="review-title"
                label="Review Headline (Optional)"
                placeholder="e.g. Best all-in-one masala for daily curries!"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
              />
            </div>

            <div>
              <label htmlFor="review-text" className="block text-sm font-bold text-ink">
                Your Review <span className="text-purity-red">*</span>
              </label>
              <textarea
                id="review-text"
                rows={4}
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={1000}
                placeholder="What dish did you prepare? How was the aroma, spice level, and freshness?"
                className="mt-1 w-full rounded-2xl border border-ink/15 bg-white p-3.5 text-ink placeholder:text-ink/40 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 text-sm"
              />
              <p className="mt-1 text-right text-xs text-ink/50">{text.length}/1000</p>
            </div>

            {/* Invisible Honeypot Field */}
            <div style={{ display: "none" }} aria-hidden="true">
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </div>

            {error && (
              <p className="rounded-xl bg-purity-red/10 p-3 text-sm font-semibold text-purity-red">
                {error}
              </p>
            )}

            <div className="pt-2 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="ghost" size="lg" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="lg" disabled={busy}>
                {busy ? "Submitting…" : "Submit Review"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
