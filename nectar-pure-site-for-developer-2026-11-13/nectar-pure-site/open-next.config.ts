// Settings for the OpenNext adapter that turns this Next.js site into a Cloudflare Worker.
// The site has no timed page refreshes (ISR), so prerendered pages are served straight
// from the static files: no database or storage bucket is needed for caching.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
