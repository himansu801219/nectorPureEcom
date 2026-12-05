"use client";

// Shown if a page can't load its data (for example, the database is unreachable).
// It never shows the technical error itself.
export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-white p-6 text-center ring-1 ring-ink/10">
      <h1 className="font-display text-xl font-bold">This page couldn&apos;t load</h1>
      <p className="mt-2 text-ink/70">
        The order database may be busy or unreachable. Wait a moment and try again. If it keeps happening, check that Supabase is running and that its keys are set in Cloudflare.
      </p>
      <button type="button" onClick={reset} className="mt-5 rounded-full bg-forest px-5 py-2.5 font-semibold text-white">
        Try again
      </button>
    </div>
  );
}
