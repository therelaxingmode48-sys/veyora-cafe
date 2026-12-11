import Link from "next/link"; import { redirect, notFound } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import Pending from "@/components/Pending";
import { agentOf } from "@/lib/ai/agents"; import { sendAgentMessage } from "../../actions";
export const maxDuration = 60;
export default async function Conv({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params; const { error } = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: c } = await sb.from("agent_conversations").select("id,agent_id,room_id,title").eq("id", id).single(); if (!c) notFound();
  const { data: msgs } = await sb.from("agent_messages").select("id,role,content,author_id").eq("conversation_id", id).order("created_at"); const a = agentOf(c.agent_id);
  return (<Shell profile={me} active="AI"><header className="glass p-5"><Link href={c.room_id ? `/rooms/${c.room_id}` : "/agents"} className="text-sm underline">← Back</Link>
    <h1 className="h-display mt-1 text-3xl">{a.emoji} {a.name}{c.room_id ? " · room assistant" : ""}</h1><p className="text-xs text-mocha">AI can make mistakes. It writes text only and cannot take actions, browse the web or see your files.{c.room_id ? " Everyone in the room can see this chat." : ""}</p></header>
    {error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <ul className="mt-4 space-y-3">{msgs?.map(m => <li key={m.id} className={`glass max-w-[92%] whitespace-pre-wrap break-words p-4 ${m.role === "user" ? "ml-auto bg-latte/80" : ""}`}><p className="mb-1 text-xs opacity-60">{m.role === "assistant" ? a.name : m.author_id === user.id ? "You" : "Room member"}</p>{m.content}</li>)}
      {!msgs?.length && <li className="glass p-8 text-center text-mocha">Say hello to {a.name}.</li>}</ul>
    <form action={sendAgentMessage} className="glass sticky bottom-24 mt-4 space-y-2 p-3 lg:bottom-4"><input type="hidden" name="id" value={id} /><textarea name="body" rows={3} maxLength={4000} required className="input" placeholder={`Ask ${a.name}…`} /><Pending label="Send" busy="Thinking…" /></form></Shell>);
}
