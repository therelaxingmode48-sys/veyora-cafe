import Link from "next/link"; import { redirect, notFound } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import Live from "@/components/Live"; import Here from "@/components/Here";
import { openRoomAssistant } from "@/app/agents/actions"; import { sendRoomMessage, saveNotes, createInvite, revokeInvite, addFriendToRoom, removeMember, setRole, leaveRoom, deleteRoom } from "@/app/actions";
const T: Record<string, string> = { cozy: "from-latte to-beige", library: "from-[#d9cdb8] to-[#b9a98a]", garden: "from-[#dfe8cf] to-[#b8c9a0]", midnight: "from-[#3a2f4a] to-[#1f1a2b] text-cream" };
const Hid = ({ id }: { id: string }) => <input type="hidden" name="room_id" value={id} />;
type Pr = { username: string; display_name: string; avatar_id: string | null };
export default async function Room({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; notice?: string }> }) {
  const { id } = await params; const q = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: room } = await sb.from("private_rooms").select("id,name,theme,kind").eq("id", id).single(); if (!room) notFound();
  const { data: members } = await sb.from("room_members").select("user_id,role,profiles(username,display_name,avatar_id)").eq("room_id", id);
  const role = members?.find(m => m.user_id === user.id)?.role ?? "member", staff = role !== "member", host = role === "host";
  const { data: msgs } = await sb.from("private_messages").select("id,body,created_at,user_id,profiles(username,display_name,avatar_id)").eq("room_id", id).order("created_at", { ascending: false }).limit(50);
  const { data: notes } = await sb.from("room_notes").select("content,updated_at").eq("room_id", id).single();
  const { data: invites } = staff ? await sb.from("room_invites").select("id,token,uses,max_uses,expires_at").eq("room_id", id).eq("revoked", false).gt("expires_at", new Date().toISOString()) : { data: [] };
  const { data: fs } = staff ? await sb.from("friendships").select("requester_id,addressee_id").eq("status", "accepted") : { data: [] };
  const inRoom = new Set(members?.map(m => m.user_id)); const fids = (fs ?? []).map(f => (f.requester_id === user.id ? f.addressee_id : f.requester_id)).filter(x => !inRoom.has(x));
  const { data: fp } = fids.length ? await sb.from("profiles").select("id,username").in("id", fids) : { data: [] };
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? ""; const dark = room.theme === "midnight";
  return (<Shell profile={me} active="Rooms"><Live roomId={id} table="private_messages" />
    <header className={`rounded-3xl bg-gradient-to-br p-6 shadow-lg sm:p-8 ${T[room.theme]}`}><Link href="/rooms" className="text-sm underline">← Rooms</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-widest opacity-70">{room.kind} · you are {role}</p><h1 className="h-display text-4xl">{room.name}</h1></div>
        <div className="flex flex-wrap gap-2"><Link href={`/workspace?room=${id}`} className="btn-ghost">Workspace</Link><Link href={`/rooms/${id}/media`} className="btn-ghost">Watch / listen</Link><form action={openRoomAssistant}><Hid id={id} /><button className="btn-ghost">Room AI</button></form><Link href={`/rooms/${id}/call`} className="btn">Voice / video</Link></div></div><div className="mt-4"><Here roomId={id} userId={user.id} name={me.username} avatar={me.avatar_id ?? "latte"} /></div></header>
    {q.error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{q.error}</p>}{q.notice && <p className="mt-3 rounded-2xl bg-sage/20 p-3 text-sm">{q.notice}</p>}
    <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]"><section>
      <form action={sendRoomMessage} className="glass flex gap-2 p-3"><Hid id={id} /><input className="input" name="body" placeholder="Message the room…" maxLength={1000} required autoComplete="off" /><button className="btn">Send</button></form>
      <ul className="mt-3 space-y-2">{msgs?.map(m => { const a = m.profiles as unknown as Pr | null; return <li key={m.id} className={`glass flex gap-3 p-3 ${m.user_id === user.id ? "bg-latte/70" : ""}`}>
        <img src={`/avatars/${a?.avatar_id ?? "latte"}.svg`} alt="" className="h-9 w-9 rounded-full" /><div className="min-w-0"><p className="text-xs"><b>{a?.display_name}</b> <span className="opacity-50">@{a?.username}</span></p><p className="break-words">{m.body}</p></div></li>; })}
        {!msgs?.length && <li className="glass p-6 text-center text-mocha">Quiet in here. Say something.</li>}</ul></section>
    <aside className="space-y-4">
      <form action={saveNotes} className="glass p-4"><Hid id={id} /><h3 className="h-display text-xl">Shared notes</h3><p className="text-xs text-mocha">Everyone can edit. The last save wins, so refresh before editing.</p>
        <textarea name="content" defaultValue={notes?.content ?? ""} rows={7} className="input mt-2" maxLength={20000} /><button className="btn mt-2 w-full">Save notes</button></form>
      <div className="glass p-4"><h3 className="h-display text-xl">Members · {members?.length}</h3><ul className="mt-2 space-y-2">{members?.map(m => { const a = m.profiles as unknown as Pr | null; return <li key={m.user_id} className="flex items-center gap-2 text-sm">
        <img src={`/avatars/${a?.avatar_id ?? "latte"}.svg`} alt="" className="h-8 w-8" /><span className="min-w-0 flex-1 truncate">{a?.username ?? "member"} <i className="opacity-50">{m.role}</i></span>
        {m.role !== "host" && m.user_id !== user.id && ((host) || (role === "moderator" && m.role === "member")) && <form action={removeMember}><Hid id={id} /><input type="hidden" name="user_id" value={m.user_id} /><button className="text-xs underline">Remove</button></form>}
        {host && m.role !== "host" && <form action={setRole}><Hid id={id} /><input type="hidden" name="user_id" value={m.user_id} /><input type="hidden" name="role" value={m.role === "moderator" ? "member" : "moderator"} /><button className="text-xs underline">{m.role === "moderator" ? "Demote" : "Make mod"}</button></form>}</li>; })}</ul></div>
      {staff && <div className="glass p-4"><h3 className="h-display text-xl">Invite people</h3>
        <form action={createInvite} className="mt-2"><Hid id={id} /><button className="btn-ghost w-full">New invite link (7 days)</button></form>
        <ul className="mt-2 space-y-2">{invites?.map(i => <li key={i.id} className="rounded-2xl bg-latte p-2 text-xs"><p className="break-all">{site}/join/{i.token}</p><p className="opacity-60">{i.uses}/{i.max_uses} used</p>
          <form action={revokeInvite}><Hid id={id} /><input type="hidden" name="invite_id" value={i.id} /><button className="underline">Revoke</button></form></li>)}</ul>
        {!!fp?.length && <form action={addFriendToRoom} className="mt-3 flex gap-2"><Hid id={id} /><select name="user_id" className="input !py-2">{fp.map(f => <option key={f.id} value={f.id}>{f.username}</option>)}</select><button className="btn !min-h-0 py-2">Add</button></form>}</div>}
      <div className="glass flex gap-2 p-4">{host ? <form action={deleteRoom}><Hid id={id} /><button className="btn-ghost text-red-800">Delete room</button></form> : <form action={leaveRoom}><Hid id={id} /><button className="btn-ghost">Leave room</button></form>}</div></aside></div></Shell>);
}
