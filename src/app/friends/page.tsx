import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import { sendRequest, respondRequest } from "../actions";
type Pr = { id: string; username: string; display_name: string; bio: string | null; avatar_id: string | null };
const Card = ({ p, children }: { p: Pr; children?: React.ReactNode }) => (<li className="glass flex items-center gap-3 p-4"><img src={`/avatars/${p.avatar_id ?? "latte"}.svg`} alt="" className="h-12 w-12 rounded-full" />
  <div className="min-w-0 flex-1"><p className="truncate font-medium">{p.display_name} <span className="text-sm opacity-50">@{p.username}</span></p>{p.bio && <p className="truncate text-xs text-mocha">{p.bio}</p>}</div>{children}</li>);
const H = ({ id, act, label, ghost }: { id: string; act: string; label: string; ghost?: boolean }) => <form action={respondRequest}><input type="hidden" name="id" value={id} /><input type="hidden" name="act" value={act} /><button className={`${ghost ? "btn-ghost" : "btn"} !min-h-0 py-2`}>{label}</button></form>;
export default async function Friends({ searchParams }: { searchParams: Promise<{ q?: string; error?: string; notice?: string }> }) {
  const { q, error, notice } = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: fs } = await sb.from("friendships").select("id,requester_id,addressee_id,status");
  const ids = (fs ?? []).map(f => (f.requester_id === user.id ? f.addressee_id : f.requester_id));
  const { data: pr } = ids.length ? await sb.from("profiles").select("id,username,display_name,bio,avatar_id").in("id", ids) : { data: [] as Pr[] };
  const byId = new Map((pr ?? []).map(p => [p.id, p as Pr])); const { data: on } = await sb.rpc("online_ids", { ids }); const online = new Set((on ?? []) as string[]);
  const other = (f: { requester_id: string; addressee_id: string }) => byId.get(f.requester_id === user.id ? f.addressee_id : f.requester_id);
  const incoming = fs?.filter(f => f.status === "pending" && f.addressee_id === user.id) ?? [], sent = fs?.filter(f => f.status === "pending" && f.requester_id === user.id) ?? [], friends = fs?.filter(f => f.status === "accepted") ?? [];
  const { data: found } = q ? await sb.from("profiles").select("id,username,display_name,bio,avatar_id").ilike("username", `%${q.replace(/[%_]/g, "")}%`).neq("id", user.id).limit(10) : { data: [] as Pr[] };
  const known = new Set(ids);
  return (<Shell profile={me} active="Friends"><header className="glass p-6 sm:p-8"><p className="eyebrow">Your people</p><h1 className="h-display mt-2 text-4xl">Friends</h1></header>
    {error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}{notice && <p className="mt-3 rounded-2xl bg-sage/20 p-3 text-sm">{notice}</p>}
    <form className="glass mt-4 flex gap-2 p-3"><input className="input" name="q" defaultValue={q} placeholder="Find people by username…" /><button className="btn">Search</button></form>
    {q && <ul className="mt-3 space-y-2">{found?.map(p => <Card key={p.id} p={p as Pr}>{known.has(p.id) ? <span className="text-xs opacity-60">Connected</span> :
      <form action={sendRequest}><input type="hidden" name="user_id" value={p.id} /><button className="btn !min-h-0 py-2">Add friend</button></form>}</Card>)}{!found?.length && <li className="p-3 text-sm text-mocha">No one found in your age group with that name.</li>}</ul>}
    {incoming.length > 0 && <><h2 className="h-display mt-8 text-2xl">Requests</h2><ul className="mt-3 space-y-2">{incoming.map(f => { const p = other(f); return p && <Card key={f.id} p={p}><H id={f.id} act="accept" label="Accept" /><H id={f.id} act="decline" label="Decline" ghost /></Card>; })}</ul></>}
    <h2 className="h-display mt-8 text-2xl">Friends · {friends.length}</h2><ul className="mt-3 space-y-2">{friends.map(f => { const p = other(f); return p && <Card key={f.id} p={p}>
      <span className="flex items-center gap-1 text-xs"><i className={`h-2.5 w-2.5 rounded-full ${online.has(p.id) ? "bg-sage" : "bg-beige"}`} />{online.has(p.id) ? "Online" : "Away"}</span><H id={f.id} act="remove" label="Remove" ghost /></Card>; })}
      {!friends.length && <li className="glass p-6 text-center text-mocha">No friends yet. Search above or meet people in the cafe.</li>}</ul>
    {sent.length > 0 && <p className="mt-6 text-sm text-mocha">Waiting on: {sent.map(f => other(f)?.username).join(", ")}</p>}</Shell>);
}
