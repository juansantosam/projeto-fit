import { createClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";

export function getSupabaseServerClient() {
  if (!isSupabaseConfigured) {
    return null;
  }

  const key = env.supabaseServiceRoleKey || env.supabaseAnonKey;

  return createClient(env.supabaseUrl, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
