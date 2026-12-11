import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import Pending from "@/components/Pending"; import { PLANS, PACKS, money } from "@/lib/plans"; import { createCheckout } from "../actions";
export default async function Confirm({ searchParams }: { searchParams: Promise<{ kind?: string; ref?: string; error?: string }> }) {
  const q = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login"); const kind = q.kind ?? "", ref = q.ref ?? "";
  let title = "", cents = 0, note = ""; if (kind === "plan" && PLANS[ref]?.cents) { title = `Veyora Cafe ${PLANS[ref].name}`; cents = PLANS[ref].cents; note = "billed monthly until you cancel (cancel any time in the billing portal)"; }
  else if (kind === "credits" && PACKS[ref]) { title = `${PACKS[ref].credits} AI credits`; cents = PACKS[ref].cents; note = "one-time payment"; }
  else if (kind === "product") { const { data: p } = await sb.from("products").select("name,price_cents,creator_id,status").eq("id", ref).single(); if (p && p.status === "active" && !p.creator_id && p.price_cents > 0) { title = p.name; cents = p.price_cents; note = "one-time payment"; } }
  if (!title) redirect("/billing"); const live = !!process.env.STRIPE_SECRET_KEY;
  return (<Shell profile={me} active="Billing"><div className="glass mx-auto max-w-lg p-8"><p className="eyebrow">Confirm purchase</p><h1 className="h-display mt-2 text-3xl">{title}</h1><p className="mt-3 text-2xl">{money(cents)} <span className="text-sm text-mocha">{note}</span></p>
    {q.error && <p role="alert" className="mt-3 text-sm text-red-800">{q.error}</p>}
    {live ? <form action={createCheckout} className="mt-5 space-y-4"><input type="hidden" name="kind" value={kind} /><input type="hidden" name="ref" value={ref} /><label className="flex gap-3 text-sm"><input type="checkbox" name="confirm" value="yes" required className="mt-1" /><span>I understand I will be taken to Stripe's secure page and charged {money(cents)} ({note}).</span></label>
      <Pending label="Continue to secure checkout" busy="Opening Stripe…" /></form> : <p className="mt-4 rounded-2xl bg-latte p-3 text-sm">Payments are not configured yet, so nothing can be bought.</p>}
    <Link href="/billing" className="mt-4 inline-block text-sm underline">Cancel</Link></div></Shell>);
}
