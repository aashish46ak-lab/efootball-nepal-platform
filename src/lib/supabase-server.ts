/** @deprecated Removed. App now uses Neon via @/lib/db */
export function getSupabasePublic(): never {
  throw new Error("Supabase was removed. Use Neon DATABASE_URL and @/lib/db instead.");
}
export function getSupabaseAdmin(): never {
  throw new Error("Supabase was removed. Use Neon DATABASE_URL and @/lib/db instead.");
}
