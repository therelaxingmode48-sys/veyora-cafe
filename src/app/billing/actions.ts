"use server";
import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import { createAdmin } from "@/lib/supabase/admin"; import { stripe } from "@/lib/stripe"; import { PLANS, PACKS } from "@/lib/plans";
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim(); const site = () => process.env.NEXT_PUBLIC_SITE_URL || "";
async function me() { const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login"); return { sb, user }; }
async function customerOf(uid: string, email?: string) { const a = createAdmin(); const st = stripe(); const { data: c } = await a.from("billing_customers").select("stripe_customer_id").eq("user_id", uid).maybeSingle(); if (c) return c.stripe_customer_id as string;
  const cu = await st.customers.create({ email, metadata: { user_id: uid } }); await a.from("billing_customers").insert({ user_id: uid, stripe_customer_id: cu.id }); return cu.id; }
async function portalUrl(uid: string, email?: string) { const cid = await customerOf(uid, email); return (await stripe().billingPortal.sessions.create({ customer: cid, return_url: `${site()}/billing` })).url; }
const friendly = (m: string) => (m.startsWith("Payments are not configured") || m.startsWith("You already own") ? m : "Could not start checkout. Please try again in a moment.");

// Checkout only starts after the confirm page's explicit "yes". Amounts come from the server, never from the browser.
export async function createCheckout(f: FormData) {
  const { user } = await me(); const kind = s(f, "kind"), ref = s(f, "ref"); const back = `/billing/confirm?kind=${encodeURIComponent(kind)}&ref=${encodeURIComponent(ref)}`;
  if (s(f, "confirm") !== "yes") redirect(`${back}&error=${encodeURIComponent("Tick the box to confirm the charge")}`);
  const a = createAdmin(); let url: string | null = null, e = "";
  try { const st = stripe(); const ok = `${site()}/billing?checkout=returned`, cancel = `${site()}/billing?checkout=cancelled`; const meta = { kind, ref, user_id: user.id };
    if (kind === "plan") { const p = PLANS[ref]; if (!p || p.cents <= 0) throw new Error("Unknown plan"); const { data: sub } = await a.from("subscriptions").select("status").eq("user_id", user.id).maybeSingle();
      if (sub && ["active", "trialing", "past_due"].includes(sub.status)) url = await portalUrl(user.id, user.email ?? undefined);
      else url = (await st.checkout.sessions.create({ mode: "subscription", customer: await customerOf(user.id, user.email ?? undefined), client_reference_id: user.id, metadata: meta, subscription_data: { metadata: { user_id: user.id, plan: ref } }, success_url: ok, cancel_url: cancel,
        line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: p.cents, recurring: { interval: "month" }, product_data: { name: `Veyora Cafe ${p.name}` } } }] })).url; }
    else if (kind === "credits") { const k = PACKS[ref]; if (!k) throw new Error("Unknown pack"); url = (await st.checkout.sessions.create({ mode: "payment", customer: await customerOf(user.id, user.email ?? undefined), client_reference_id: user.id, metadata: meta, success_url: ok, cancel_url: cancel,
        line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: k.cents, product_data: { name: `${k.credits} AI credits` } } }] })).url; }
    else if (kind === "product") { const { data: pr } = await a.from("products").select("name,price_cents,creator_id,status").eq("id", ref).single(); if (!pr || pr.status !== "active" || pr.creator_id || pr.price_cents <= 0) throw new Error("Item not for sale");
      const { data: own } = await a.from("user_items").select("product_id").eq("user_id", user.id).eq("product_id", ref).maybeSingle(); if (own) throw new Error("You already own this item.");
      url = (await st.checkout.sessions.create({ mode: "payment", customer: await customerOf(user.id, user.email ?? undefined), client_reference_id: user.id, metadata: meta, success_url: ok, cancel_url: cancel,
        line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: pr.price_cents, product_data: { name: pr.name } } }] })).url; }
    else throw new Error("Unknown item"); } catch (x) { e = (x as Error).message; console.error("checkout", e); }
  if (url) redirect(url); redirect(`/billing?error=${encodeURIComponent(friendly(e || "x"))}`);
}
export async function openPortal() { const { user } = await me(); let url: string | null = null, e = ""; try { url = await portalUrl(user.id, user.email ?? undefined); } catch (x) { e = (x as Error).message; console.error("portal", e); }
  if (url) redirect(url); redirect(`/billing?error=${encodeURIComponent(e.startsWith("Payments are not configured") ? e : "Could not open the billing portal. Is it enabled in Stripe?")}`); }
export async function claimProduct(f: FormData) { const { user } = await me(); const a = createAdmin(); const id = s(f, "id"); const { data: p } = await a.from("products").select("price_cents,status").eq("id", id).single();
  if (p && p.status === "active" && p.price_cents === 0) await a.from("user_items").upsert({ user_id: user.id, product_id: id }, { onConflict: "user_id,product_id", ignoreDuplicates: true }); redirect("/market?notice=Added to your items. Equip it in Settings."); }
export async function submitTheme(f: FormData) { const { sb, user } = await me(); const name = s(f, "name"), hex = /^#[0-9a-fA-F]{6}$/, amb = Number(s(f, "amb"));
  if (name.length < 3 || name.length > 40 || !hex.test(s(f, "bg")) || !hex.test(s(f, "floor")) || !hex.test(s(f, "wall")) || !(amb >= 0.2 && amb <= 1.2)) redirect(`/market?error=${encodeURIComponent("Check the name (3-40 characters) and colours")}`);
  const { error } = await sb.from("products").insert({ kind: "theme", slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30)}-${Math.random().toString(36).slice(2, 7)}`, name, description: s(f, "description").slice(0, 200), price_cents: 0, preview: { bg: s(f, "bg"), floor: s(f, "floor"), wall: s(f, "wall"), amb }, creator_id: user.id, status: "pending" });
  redirect(`/market?${error ? "error=" + encodeURIComponent(error.message) : "notice=" + encodeURIComponent("Submitted. A moderator will review it before it appears.")}`); }
export async function modReviewProduct(f: FormData) { const { sb } = await me(); const { error } = await sb.rpc("mod_review_product", { p_id: s(f, "id"), p_status: s(f, "status") }); redirect(`/mod${error ? "?error=" + encodeURIComponent(error.message) : ""}`); }
