// SERVER ONLY. Never import this from a client component. Uses the service role key.
import { createClient } from "@supabase/supabase-js";
export function createAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY; if (!key) throw new Error("Server is missing SUPABASE_SERVICE_ROLE_KEY.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
}
