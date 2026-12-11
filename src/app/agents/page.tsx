import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell";
import { AGENTS, agentOf } from "@/lib/ai/agents"; import { PLANS, ADVANCED } from "@/lib/plans"; import { LIMITS, usedToday } from "@/lib/ai/engine"; import { startChat } from "./actions";
export default async function Agents({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id,tier").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: convs } = await sb.from("agent_conversations").select("id,agent_id,title").eq("user_id", user.id).is("room_id", null).order("created_at", { ascending: false }).limit(8);
  let used = 0; try { used = await usedToday(user.id); } catch {}
  return (<Shell profile={me} active="AI"><header className="glass relative overflow-hidden p-6 sm:p-8"><div className="absolute -right-8 -top-8 h-48 w-48 rounded-full bg-caramel/25 blur-3xl" /><p className="eyebrow">AI Agent Hub</p>
    <h1 className="h-display mt-2 text-4xl">Your team of helpers</h1><p className="mt-2 max-w-lg text-mocha">Chat with one agent, or give a big goal to several at once. Agents write text only: they never act outside Veyora Cafe.</p>
    <p className="mt-4 text-sm">Today: <b>{used}</b> / {LIMITS[me.tier] ?? 20} AI calls · {me.tier} plan</p><Link href="/agents/tasks" className="btn mt-4">Team tasks (multi-agent)</Link></header>
    {error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{AGENTS.map(a => <form key={a.id} action={startChat}><input type="hidden" name="agent" value={a.id} />
      <button className="glass h-full w-full p-6 text-left transition hover:-translate-y-1 hover:bg-white/80"><span className="text-3xl">{a.emoji}</span><h3 className="h-display mt-3 text-xl">{a.name}{ADVANCED.includes(a.id) && !PLANS[me.tier]?.advanced && <span className="ml-2 rounded-full bg-latte px-2 text-xs">Pro</span>}</h3><p className="mt-1 text-sm text-mocha">{a.blurb}</p></button></form>)}</section>
    {!!convs?.length && <><h2 className="h-display mt-8 text-2xl">Recent chats</h2><ul className="mt-3 space-y-2">{convs.map(c => <li key={c.id}><Link href={`/agents/c/${c.id}`} className="glass flex items-center gap-3 p-4 hover:bg-white/80"><span>{agentOf(c.agent_id).emoji}</span><span className="truncate">{c.title}</span></Link></li>)}</ul></>}</Shell>);
}
