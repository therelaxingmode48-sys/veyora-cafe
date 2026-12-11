import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import CafeExperience from "@/components/CafeExperience";
export default async function Cafe({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: p } = await sb.from("profiles").select("display_name,username,avatar_id,age_band").eq("id", user.id).single(); if (!p) redirect("/login");
  const { data: cfg } = await sb.from("user_settings").select("ui_mode,low_performance,avatar_color,hat,env,decor,theme_product_id").eq("user_id", user.id).single();
  const { data: th } = cfg?.theme_product_id ? await sb.from("products").select("preview").eq("id", cfg.theme_product_id).single() : { data: null };
  const { data: rooms } = await sb.from("rooms").select("slug,name,topic").order("name");
  return (<Shell profile={p} active="Cafe"><header className="glass animate-rise p-6 sm:p-8"><p className="eyebrow">{p.age_band === "teen" ? "Teen cafe · ages 13-17" : "Adult cafe"}</p>
    <h1 className="h-display mt-2 text-4xl sm:text-5xl">The Cafe Floor</h1><p className="mt-2 text-mocha">Walk around, meet people, and step up to a table to join its room. Public rooms are separated by age group.</p></header>
    <div className="glass mt-4 p-3 sm:p-5"><CafeExperience userId={user.id} name={p.username} avatar={p.avatar_id ?? "latte"} band={p.age_band} rooms={rooms ?? []} mode={cfg?.ui_mode ?? "2d"} low={cfg?.low_performance ?? false} color={cfg?.avatar_color ?? null} hat={cfg?.hat ?? "none"} env={cfg?.env ?? "cozy"} decor={cfg?.decor ?? "none"} custom={th?.preview ?? null} /></div>
    <h2 className="h-display mt-8 text-2xl">All rooms</h2><form className="mt-3 flex gap-2"><input className="input" name="q" defaultValue={q} placeholder="Search rooms…" /><button className="btn">Search</button></form>
    <section className="mt-3 grid gap-4 sm:grid-cols-2">{(rooms ?? []).filter(r => !q || `${r.name} ${r.topic}`.toLowerCase().includes(q.toLowerCase())).map(r => <Link key={r.slug} href={`/cafe/${r.slug}`} className="glass p-6 transition hover:-translate-y-1 hover:bg-white/80">
      <h3 className="h-display text-xl">{r.name}</h3><p className="mt-1 text-sm text-mocha">{r.topic}</p></Link>)}</section></Shell>);
}
