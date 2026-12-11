import { NextResponse } from "next/server"; import type Stripe from "stripe"; import { stripe } from "@/lib/stripe"; import { createAdmin } from "@/lib/supabase/admin"; import { PLANS, PACKS } from "@/lib/plans";
export const runtime = "nodejs";
async function syncSub(sub: Stripe.Subscription) {
  const uid = sub.metadata.user_id, plan = sub.metadata.plan; if (!uid || !PLANS[plan]) return; const a = createAdmin();
  const end = (sub as any).current_period_end ?? (sub.items.data[0] as any)?.current_period_end; const live = ["active", "trialing", "past_due"].includes(sub.status);
  await a.from("subscriptions").upsert({ user_id: uid, plan, status: sub.status, stripe_subscription_id: sub.id, current_period_end: end ? new Date(end * 1000).toISOString() : null, cancel_at_period_end: sub.cancel_at_period_end, updated_at: new Date().toISOString() });
  await a.from("profiles").update({ tier: live ? plan : "free" }).eq("id", uid);
}
// Stripe is the source of truth: tiers, credits and purchases are only granted here, after Stripe confirms payment. Every write is idempotent.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET; if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 501 });
  const body = await req.text(); let ev: Stripe.Event; try { ev = stripe().webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", secret); } catch { return NextResponse.json({ error: "Bad signature" }, { status: 400 }); }
  try { const a = createAdmin();
    if (ev.type === "checkout.session.completed") { const se = ev.data.object as Stripe.Checkout.Session; const m = se.metadata ?? {}; const uid = m.user_id;
      if (uid && se.payment_status !== "unpaid") {
        if (m.kind === "plan" && se.subscription) await syncSub(await stripe().subscriptions.retrieve(String(se.subscription)));
        else if (m.kind === "credits" && PACKS[m.ref]) await a.from("credit_ledger").upsert({ user_id: uid, delta: PACKS[m.ref].credits, reason: "purchase", ref: se.id }, { onConflict: "ref", ignoreDuplicates: true });
        else if (m.kind === "product") await a.from("user_items").upsert({ user_id: uid, product_id: m.ref }, { onConflict: "user_id,product_id", ignoreDuplicates: true }); } }
    else if (ev.type === "customer.subscription.updated" || ev.type === "customer.subscription.deleted") await syncSub(ev.data.object as Stripe.Subscription);
  } catch { return NextResponse.json({ error: "Handler failed" }, { status: 500 }); }
  return NextResponse.json({ received: true });
}
