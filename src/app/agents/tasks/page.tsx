import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import Pending from "@/components/Pending"; import { createTask } from "../actions";
export const maxDuration = 60;
export default async function Tasks({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: tasks } = await sb.from("agent_tasks").select("id,objective,status,created_at").order("created_at", { ascending: false }).limit(20);
  const { data: files } = await sb.from("files").select("id,name").in("mime", ["text/plain", "text/markdown"]).limit(30);
  return (<Shell profile={me} active="AI"><header className="glass p-6 sm:p-8"><Link href="/agents" className="text-sm underline">← Agent Hub</Link><h1 className="h-display mt-2 text-4xl">Team tasks</h1>
    <p className="mt-2 text-mocha">Give one goal. A planner splits it between specialist agents, you approve the plan, then they work and a final review combines the results.</p></header>
    {error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <form action={createTask} className="glass mt-4 space-y-3 p-5"><input name="objective" className="input" placeholder='e.g. "Help me create a business selling homemade candles"' maxLength={1000} required />
      <textarea name="context" className="input" rows={3} maxLength={6000} placeholder="Optional: paste notes or text for the agents to use" />
      {!!files?.length && <select name="file_id" className="input"><option value="">No file attached</option>{files.map(x => <option key={x.id} value={x.id}>Attach: {x.name}</option>)}</select>}<Pending label="Plan this task" busy="Planning…" /></form>
    <ul className="mt-5 space-y-2">{tasks?.map(t => <li key={t.id}><Link href={`/agents/tasks/${t.id}`} className="glass flex items-center justify-between gap-3 p-4 hover:bg-white/80"><span className="truncate">{t.objective}</span><span className="shrink-0 rounded-full bg-latte px-3 py-1 text-xs">{t.status.replace("_", " ")}</span></Link></li>)}</ul></Shell>);
}
