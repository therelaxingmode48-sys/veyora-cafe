import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import { modResolve, modMute } from "../actions"; import { modReviewProduct } from "../billing/actions";
export default async function Mod({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: ok } = await sb.rpc("is_mod"); if (!ok) redirect("/dashboard");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: rs } = await sb.from("reports").select("id,reason,message_body,reported_username,reported_user_id,created_at").eq("status", "open").order("created_at", { ascending: false }).limit(50);
  const { data: pend } = await sb.from("products").select("id,name,description,preview").eq("status", "pending").limit(20);
  return (<Shell profile={me} active="Mod"><header className="glass p-6 sm:p-8"><p className="eyebrow">Moderator desk</p><h1 className="h-display mt-2 text-4xl">Open reports · {rs?.length ?? 0}</h1></header>
    {error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <ul className="mt-4 space-y-3">{rs?.map(r => <li key={r.id} className="glass p-5"><p className="text-sm"><b>@{r.reported_username}</b> · reported {new Date(r.created_at).toLocaleString()}</p>
      <p className="mt-2 rounded-2xl bg-latte p-3 text-sm">{r.message_body ?? "(message no longer available)"}</p><p className="mt-2 text-sm text-mocha">Reason: {r.reason}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <form action={modResolve}><input type="hidden" name="report_id" value={r.id} /><input type="hidden" name="status" value="dismissed" /><button className="btn-ghost !min-h-0 py-2">Dismiss</button></form>
        <form action={modResolve}><input type="hidden" name="report_id" value={r.id} /><input type="hidden" name="status" value="actioned" /><input type="hidden" name="del" value="1" /><button className="btn-ghost !min-h-0 py-2">Delete message</button></form>
        <form action={modMute}><input type="hidden" name="report_id" value={r.id} /><input type="hidden" name="user_id" value={r.reported_user_id} /><input type="hidden" name="hours" value="24" /><button className="btn !min-h-0 py-2">Mute 24h</button></form></div></li>)}
      {!rs?.length && <li className="glass p-8 text-center text-mocha">All clear. No open reports.</li>}</ul>
    <h2 className="h-display mt-8 text-2xl">Marketplace submissions · {pend?.length ?? 0}</h2><ul className="mt-3 space-y-3">{pend?.map(p => <li key={p.id} className="glass flex flex-wrap items-center gap-3 p-4"><span className="flex h-10 w-20 overflow-hidden rounded-lg"><i className="flex-1" style={{ background: p.preview.bg }} /><i className="flex-1" style={{ background: p.preview.wall }} /><i className="flex-1" style={{ background: p.preview.floor }} /></span><span className="min-w-0 flex-1"><b>{p.name}</b><br /><span className="text-xs text-mocha">{p.description}</span></span>
      {["active", "rejected"].map(x => <form key={x} action={modReviewProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value={x} /><button className={x === "active" ? "btn !min-h-0 py-2" : "btn-ghost !min-h-0 py-2"}>{x === "active" ? "Approve" : "Reject"}</button></form>)}</li>)}{!pend?.length && <li className="glass p-6 text-center text-mocha">Nothing waiting.</li>}</ul></Shell>);
}
