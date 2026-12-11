import { createClient } from "@/lib/supabase/server"; import { createAdmin } from "@/lib/supabase/admin";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) return new Response("Not signed in", { status: 401 });
  const { data: f } = await sb.from("files").select("path,name").eq("id", id).single(); if (!f) return new Response("Not found", { status: 404 }); // RLS: owner or room member only
  const { data } = await createAdmin().storage.from("files").createSignedUrl(f.path, 60, { download: f.name }); if (!data) return new Response("File unavailable", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
