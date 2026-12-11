import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import { createRoom } from "../actions";
export const THEMES: Record<string, string> = { cozy: "from-latte to-beige", library: "from-[#d9cdb8] to-[#b9a98a]", garden: "from-[#dfe8cf] to-[#b8c9a0]", midnight: "from-[#3a2f4a] to-[#1f1a2b] text-cream" };
export default async function Rooms({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: rooms } = await sb.from("private_rooms").select("id,name,theme,kind,room_members(role)").order("created_at", { ascending: false });
  return (<Shell profile={me} active="Rooms"><header className="glass p-6 sm:p-8"><p className="eyebrow">Invite-only</p><h1 className="h-display mt-2 text-4xl">Private Rooms</h1></header>
    {error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <form action={createRoom} className="glass mt-4 grid gap-3 p-5 sm:grid-cols-[1fr_auto_auto_auto]"><input className="input" name="name" placeholder="Room name" maxLength={60} required />
      <select name="theme" className="input"><option value="cozy">Cozy</option><option value="library">Library</option><option value="garden">Garden</option><option value="midnight">Midnight</option></select>
      <select name="kind" className="input">{["friends", "study", "business", "project", "community", "group"].map(k => <option key={k} value={k}>{k}</option>)}</select><button className="btn">Create</button></form>
    <section className="mt-5 grid gap-4 sm:grid-cols-2">{rooms?.map(r => <Link key={r.id} href={`/rooms/${r.id}`} className={`rounded-3xl bg-gradient-to-br p-7 shadow-lg transition hover:-translate-y-1 ${THEMES[r.theme]}`}>
      <p className="text-xs uppercase tracking-widest opacity-70">{r.kind}</p><h3 className="h-display mt-2 text-2xl">{r.name}</h3></Link>)}
      {!rooms?.length && <p className="glass p-8 text-center text-mocha sm:col-span-2">No rooms yet. Create one above, or open an invite link a friend sent you.</p>}</section></Shell>);
}
