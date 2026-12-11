import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell";
import { createItem, setConsent, makeSummary } from "./actions"; import Pending from "@/components/Pending";
export const maxDuration = 60;
const KINDS: [string, string, string, string][] = [["board", "Task boards", "boards", "Kanban for projects and goals"], ["doc", "Documents", "docs", "Write with AI helpers beside you"], ["whiteboard", "Whiteboards", "whiteboards", "Draw and brainstorm live"]];
export default async function Work({ searchParams }: { searchParams: Promise<{ room?: string; error?: string }> }) {
  const { room, error } = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: r } = room ? await sb.from("private_rooms").select("id,name").eq("id", room).single() : { data: null }; if (room && !r) redirect("/workspace");
  const q = sb.from("items").select("id,kind,title,updated_at").order("updated_at", { ascending: false }); const { data: items } = r ? await q.eq("room_id", r.id) : await q.is("room_id", null).eq("user_id", user.id);
  const rq = r ? "?room=" + r.id : ""; let mine = false, yes = 0, total = 0, sums: { id: string; content: string; created_at: string }[] = [];
  if (r) { const { data: m } = await sb.from("room_members").select("user_id"); total = m?.filter(Boolean).length ?? 0; const { data: c } = await sb.from("room_consents").select("user_id,ai_summaries").eq("room_id", r.id);
    yes = c?.filter(x => x.ai_summaries).length ?? 0; mine = !!c?.find(x => x.user_id === user.id)?.ai_summaries; const { data: ms } = await sb.from("meeting_summaries").select("id,content,created_at").eq("room_id", r.id).order("created_at", { ascending: false }).limit(3); sums = ms ?? []; }
  return (<Shell profile={me} active="Work"><header className="glass p-6 sm:p-8"><p className="eyebrow">{r ? "Room workspace" : "Personal workspace"}</p><h1 className="h-display mt-2 text-4xl">{r ? r.name : "Workspace"}</h1>
    <div className="mt-4 flex flex-wrap gap-2">{!r && <Link href="/workspace/planner" className="btn-ghost">Planner</Link>}<Link href={`/workspace/files${rq}`} className="btn-ghost">Files</Link>{r ? <Link href={`/rooms/${r.id}`} className="btn-ghost">← Room</Link> : <Link href="/rooms" className="btn-ghost">Room workspaces: open a room</Link>}</div></header>
    {error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    {KINDS.map(([k, t, path, d]) => <section key={k} className="mt-6"><h2 className="h-display text-2xl">{t}</h2><p className="text-sm text-mocha">{d}</p>
      <form action={createItem} className="mt-3 flex gap-2"><input type="hidden" name="kind" value={k} /><input type="hidden" name="room" value={r?.id ?? ""} /><input className="input" name="title" placeholder="Title" maxLength={80} required /><button className="btn">New</button></form>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">{items?.filter(i => i.kind === k).map(i => <li key={i.id}><Link href={`/workspace/${path}/${i.id}`} className="glass block p-4 hover:bg-white/80"><p className="truncate font-medium">{i.title}</p><p className="text-xs opacity-60">{new Date(i.updated_at).toLocaleDateString()}</p></Link></li>)}</ul></section>)}
    {r && <section className="glass mt-8 p-6"><h2 className="h-display text-2xl">AI meeting summary</h2><p className="mt-1 text-sm text-mocha">The AI reads the last 100 room messages only if <b>every member</b> allows it. You can withdraw any time.</p>
      <p className="mt-2 text-sm">Consent: {yes} of {total} members</p><div className="mt-3 flex flex-wrap gap-2"><form action={setConsent}><input type="hidden" name="room_id" value={r.id} /><input type="hidden" name="allow" value={mine ? "0" : "1"} /><button className="btn-ghost">{mine ? "Withdraw my consent" : "I allow AI summaries"}</button></form>
      <form action={makeSummary}><input type="hidden" name="room_id" value={r.id} /><Pending label="Summarise chat" busy="Summarising…" /></form></div>
      {sums.map(x => <article key={x.id} className="mt-4 rounded-2xl bg-latte p-4"><p className="text-xs opacity-60">{new Date(x.created_at).toLocaleString()}</p><p className="mt-1 whitespace-pre-wrap text-sm">{x.content}</p></article>)}</section>}</Shell>);
}
