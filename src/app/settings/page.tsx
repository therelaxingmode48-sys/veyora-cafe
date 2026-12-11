import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server"; import { updateProfile } from "../actions"; import Shell from "@/components/Shell";
export default async function Settings({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const q = await searchParams; const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: p } = await sb.from("profiles").select("display_name,username,bio,avatar_id").eq("id", user.id).single();
  const { data: s } = await sb.from("user_settings").select("*").eq("user_id", user.id).single();
  const { data: avs } = await sb.from("avatars").select("id,name"); const { data: owned } = await sb.from("user_items").select("products(id,name)");
  return (<Shell profile={p!} active="Settings"><form action={updateProfile} className="glass mx-auto max-w-xl space-y-4 p-8"><h1 className="h-display text-4xl">Settings</h1>
      {q.error && <p role="alert" className="text-red-700">{q.error}</p>}{q.notice && <p>{q.notice}</p>}
      <input className="input" name="display_name" defaultValue={p?.display_name} maxLength={40} required />
      <textarea className="input" name="bio" defaultValue={p?.bio ?? ""} maxLength={280} placeholder="Short bio" />
      <div className="flex gap-3">{avs?.map(a => <label key={a.id}><input type="radio" name="avatar_id" value={a.id} defaultChecked={a.id === p?.avatar_id} className="peer sr-only" />
        <img src={`/avatars/${a.id}.svg`} alt={a.name} className="h-14 w-14 rounded-full border-4 border-transparent peer-checked:border-caramel" /></label>)}</div>
      <label className="block">Interface mode <select name="ui_mode" defaultValue={s?.ui_mode} className="input mt-1"><option value="2d">2D dashboard</option><option value="3d">3D cafe</option></select></label>
      <fieldset><legend className="mb-1 text-sm">Avatar colour (3D)</legend><div className="flex flex-wrap gap-2">{["", "#D9B38C", "#F3E3CF", "#E58A45", "#B9A3E3", "#8FB8DE", "#9CC59A", "#F2A7A7"].map(c => <label key={c}><input type="radio" name="avatar_color" value={c} defaultChecked={(s?.avatar_color ?? "") === c} className="peer sr-only" /><span className="block h-9 w-9 rounded-full border-4 border-transparent peer-checked:border-caramel" style={{ background: c || "conic-gradient(#D9B38C,#E58A45,#B9A3E3,#8FB8DE,#D9B38C)" }} /></label>)}</div></fieldset>
      <p className="text-xs text-mocha">Crown, party and chef hats, non-cozy environments and decorations need the Plus plan or higher.</p><label className="block">Hat <select name="hat" defaultValue={s?.hat} className="input mt-1"><option value="none">No hat</option><option value="beanie">Beanie</option><option value="crown">Crown</option><option value="party">Party hat</option><option value="chef">Chef hat</option></select></label>
      <label className="block">Cafe environment (your view) <select name="env" defaultValue={s?.env} className="input mt-1"><option value="cozy">Cozy cafe</option><option value="night">Night cafe</option><option value="garden">Garden cafe</option><option value="library">Library cafe</option></select></label>
      <label className="block">Decorations (your view) <select name="decor" defaultValue={s?.decor} className="input mt-1"><option value="none">No decorations</option><option value="lights">String lights</option><option value="posters">Wall posters</option><option value="plants">Extra plants</option></select></label>
      <label className="block">Marketplace theme (overrides environment) <select name="theme_product_id" defaultValue={s?.theme_product_id ?? ""} className="input mt-1"><option value="">None</option>{owned?.map((o: any) => o.products && <option key={o.products.id} value={o.products.id}>{o.products.name}</option>)}</select></label>
      <label className="flex gap-2"><input type="checkbox" name="low_performance" defaultChecked={s?.low_performance} /> Low-performance mode</label>
      <label className="flex gap-2"><input type="checkbox" name="show_online_status" defaultChecked={s?.show_online_status} /> Show my online status</label>
      <button className="btn w-full">Save</button></form></Shell>);
}
