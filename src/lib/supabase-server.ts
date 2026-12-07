import { createClient } from "@supabase/supabase-js";

function resolveSupabaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.vitye_subapase_url ||
    "";
  return raw.trim().replace(/\/$/, "");
}

function resolveAnonKey(): string {
  const raw =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.vite_subapabe_publishable_key ||
    "";
  return raw.trim();
}

function resolveServiceKey(): string {
  const raw =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    resolveAnonKey();
  return raw.trim();
}

export function getSupabasePublic() {
  const url = resolveSupabaseUrl();
  const anonKey = resolveAnonKey();

  if (!url || !anonKey) {
    throw new Error("Missing Supabase URL or Public Key in Vercel Environment Variables.");
  }

  return createClient(url, anonKey, {
    auth: { persistSession: false },
  });
}

export function getSupabaseAdmin() {
  const url = resolveSupabaseUrl();
  const serviceKey = resolveServiceKey();

  if (!url || !serviceKey) {
    throw new Error("Missing Supabase URL or Service Role Key in Vercel Environment Variables.");
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}
