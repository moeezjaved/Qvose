import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Supabase is OPTIONAL in dev: with no env vars the app still runs fully
// (local-only, no accounts). Set the two vars to enable accounts + saved reports.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, anonKey!)
  : null;
