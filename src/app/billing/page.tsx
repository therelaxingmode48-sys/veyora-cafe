import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import { PLANS, PACKS, money } from "@/lib/plans"; import { usedToday } from "@/lib/ai/engine"; import { openPortal } from "./actions";
export default async function Billing({ searchParams }: { searchParams: Promise<{ error?: string; checkout?: string }> }) {
  const q = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id,tier").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: sub } = await sb.from("subscriptions").select("plan,status,current_period_end,cancel_at_period_end").eq("user_id", user.id).maybeSingle(); const { data: credits } = await sb.rpc("my_credits"); let used = 0; try { used = await usedToday(user.id); } catch {}
  const live = !!process.env.STRIPE_SECRET_KEY; const cur = PLANS[me.tier] ?? PLANS.free;
  return (<Shell profile={me} active="Billing"><header className="glass p-6 sm:p-8"><p className="eyebrow">Billing</p><h1 className="h-display mt-2 text-4xl">{cur.name} plan</h1>
    <p className="mt-2 text-sm">AI today: <b>{used}</b> / {cur.aiDaily} · extra credits: <b>{Number(credits ?? 0)}</b></p>
    {sub && <p className="mt-1 text-sm text-mocha">Subscription {sub.status}{sub.current_period_end ? ` · ${sub.cancel_at_period_end ? "ends" : "renews"} ${new Date(sub.current_period_end).toLocaleDateString()}` : ""}</p>}
    {sub && <form action={openPortal} className="mt-3"><button className="btn-ghost">Manage or cancel subscription</button></form>}</header>
    {!live && <p className="mt-3 rounded-2xl bg-latte p-3 text-sm">Payments are not configured yet. The site owner must add the Stripe keys; until then no purchase can be made.</p>}
    {q.error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{q.error}</p>}
    {q.checkout === "returned" && <p className="mt-3 rounded-2xl bg-sage/20 p-3 text-sm">Thanks. Your account updates once Stripe confirms the payment, usually within seconds. Refresh to check; the plan above shows what is currently active.</p>}{q.checkout === "cancelled" && <p className="mt-3 rounded-2xl bg-latte p-3 text-sm">Checkout cancelled. You have not been charged.</p>}
    <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Object.entries(PLANS).map(([k, p]) => <article key={k} className={`glass flex flex-col p-6 ${k === me.tier ? "ring-2 ring-caramel" : ""}`}><h2 className="h-display text-2xl">{p.name}</h2><p className="mt-1 text-xl">{p.cents ? `${money(p.cents)}/mo` : "Free"}</p>
      <ul className="mt-3 flex-1 space-y-1 text-sm text-mocha">{p.perks.map(x => <li key={x}>• {x}</li>)}</ul>
      {k === me.tier ? <p className="mt-4 text-sm font-medium">Current plan</p> : p.cents > 0 && live ? <Link href={`/billing/confirm?kind=plan&ref=${k}`} className="btn mt-4">{sub ? "Change in portal" : `Choose ${p.name}`}</Link> : null}</article>)}</section>
    <h2 className="h-display mt-8 text-2xl">AI credits</h2><p className="text-sm text-mocha">One credit = one extra AI call once your daily limit is used. Credits never expire.</p>
    <div className="mt-3 grid gap-4 sm:grid-cols-2">{Object.entries(PACKS).map(([k, p]) => <div key={k} className="glass flex items-center justify-between p-5"><div><p className="h-display text-xl">{p.credits} credits</p><p className="text-sm">{money(p.cents)}</p></div>{live && <Link href={`/billing/confirm?kind=credits&ref=${k}`} className="btn">Buy</Link>}</div>)}</div>
    <p className="mt-6 text-xs text-mocha">Payments are handled by Stripe. Veyora Cafe never sees or stores your card details. You are only charged after you confirm.</p></Shell>);
}
