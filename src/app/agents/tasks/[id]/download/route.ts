import { createClient } from "@/lib/supabase/server";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) return new Response("Not signed in", { status: 401 });
  const { data: t } = await sb.from("agent_tasks").select("objective,result").eq("id", id).single(); if (!t?.result) return new Response("Not found", { status: 404 });
  return new Response(`# ${t.objective}\n\n${t.result}\n`, { headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": 'attachment; filename="veyora-task.md"' } });
}
