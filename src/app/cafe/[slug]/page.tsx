import Link from "next/link"; import { redirect, notFound } from "next/navigation"; import { createClient } from "@/lib/supabase/server";
import Shell from "@/components/Shell"; import Live from "@/components/Live"; import { postMessage, blockUser, reportMessage } from "@/app/actions";
export default async function Room({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ error?: string; notice?: string }> }) {
  const { slug } = await params; const q = await searchParams;
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: p } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!p) redirect("/login");
  const { data: room } = await sb.from("rooms").select("id,name,topic").eq("slug", slug).single(); if (!room) notFound();
  const { data: msgs } = await sb.from("messages").select("id,body,created_at,user_id,profiles(username,display_name,avatar_id)").eq("room_id", room.id).order("created_at", { ascending: false }).limit(50);
  return (<Shell profile={p} active="Cafe"><Live roomId={room.id} />
    <header className="glass flex items-center justify-between p-6"><div><Link href="/cafe" className="text-sm underline">← Lounge</Link><h1 className="h-display text-3xl">{room.name}</h1><p className="text-sm text-mocha">{room.topic}</p></div></header>
    {q.error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{q.error}</p>}{q.notice && <p className="mt-3 rounded-2xl bg-sage/20 p-3 text-sm">{q.notice}</p>}
    <form action={postMessage} className="glass mt-4 flex gap-2 p-3"><input type="hidden" name="slug" value={slug} />
      <input className="input" name="body" placeholder="Say something kind…" maxLength={1000} required autoComplete="off" /><button className="btn">Send</button></form>
    <ul className="mt-4 space-y-3">{msgs?.map(m => { const a = m.profiles as unknown as { username: string; display_name: string; avatar_id: string | null } | null; const mine = m.user_id === user.id;
      return (<li key={m.id} className={`glass flex gap-3 p-4 ${mine ? "bg-latte/70" : ""}`}><img src={`/avatars/${a?.avatar_id ?? "latte"}.svg`} alt="" className="h-10 w-10 rounded-full" />
        <div className="min-w-0 flex-1"><p className="text-sm"><b>{a?.display_name}</b> <span className="opacity-50">@{a?.username} · {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></p>
          <p className="mt-1 break-words">{m.body}</p>
          {!mine && <details className="mt-2 text-xs"><summary className="cursor-pointer opacity-60">Report or block</summary><div className="mt-2 flex flex-wrap gap-2">
            <form action={reportMessage} className="flex gap-2"><input type="hidden" name="slug" value={slug} /><input type="hidden" name="message_id" value={m.id} /><input type="hidden" name="user_id" value={m.user_id} />
              <input className="input !py-1 !text-xs" name="reason" placeholder="Reason" /><button className="btn-ghost !min-h-0 py-1">Report</button></form>
            <form action={blockUser}><input type="hidden" name="slug" value={slug} /><input type="hidden" name="user_id" value={m.user_id} /><button className="btn-ghost !min-h-0 py-1">Block user</button></form></div></details>}</div></li>); })}
      {!msgs?.length && <li className="glass p-8 text-center text-mocha">No messages yet. Start the conversation.</li>}</ul></Shell>);
}
