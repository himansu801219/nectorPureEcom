import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, features } from "./env";

let client: SupabaseClient | null = null;

/** Server-only Supabase client using the service-role key (bypasses RLS). */
export function supabaseAdmin(): SupabaseClient | null {
  if (!features.database) return null;
  client ??= createClient(env.supabaseUrl, env.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
