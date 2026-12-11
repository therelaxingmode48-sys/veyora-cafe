import { createAdmin } from "@/lib/supabase/admin"; import { chat, type Msg } from "./openrouter"; import { AGENTS, BASE, agentOf } from "./agents";
import { PLANS } from "@/lib/plans";
export const LIMITS: Record<string, number> = Object.fromEntries(Object.entries(PLANS).map(([k, v]) => [k, v.aiDaily])); // AI calls per day (UTC)
export async function usedToday(uid: string) {
  const since = new Date(); since.setUTCHours(0, 0, 0, 0);
  const { count } = await createAdmin().from("usage_ledger").select("id", { count: "exact", head: true }).eq("user_id", uid).gte("created_at", since.toISOString()); return count ?? 0;
}
export async function ask(uid: string, tier: string, band: string, agentId: string, history: Msg[], kind: string) {
  let useCredit = false;
  if ((await usedToday(uid)) >= (LIMITS[tier] ?? LIMITS.free)) { const { data: bal } = await createAdmin().rpc("credit_balance_of", { uid }); if (!(Number(bal) > 0)) throw new Error("You have reached today's AI limit. It resets at midnight UTC, or upgrade / buy AI credits in Billing."); useCredit = true; }
  const a = agentOf(agentId);
  const sys = `${BASE}\nYour role: ${a.name}. ${a.prompt}${band === "teen" ? "\nThe user is 13-17. Keep everything age-appropriate and safe." : ""}`;
  const res = await chat([{ role: "system", content: sys }, ...history]);
  await createAdmin().from("usage_ledger").insert({ user_id: uid, kind, model: res.model, tokens_in: res.tin, tokens_out: res.tout });
  if (useCredit) await createAdmin().from("credit_ledger").insert({ user_id: uid, delta: -1, reason: "ai_call" });
  return res;
}
export async function makePlan(uid: string, tier: string, band: string, objective: string, context: string) {
  const roster = AGENTS.filter(a => a.id !== "assistant").map(a => `${a.id}: ${a.blurb}`).join("\n");
  const res = await ask(uid, tier, band, "planning", [{ role: "user", content: `Break this objective into 2-5 ordered steps, each given to the best agent. Reply with ONLY JSON like {"steps":[{"agent":"<id>","instruction":"<what to do>"}]}.\nAgents:\n${roster}\n\nObjective: ${objective}${context ? `\n\nContext from the user:\n${context}` : ""}` }], "plan");
  let steps: { agent: string; instruction: string }[] = [];
  try { const j = JSON.parse(res.text.match(/\{[\s\S]*\}/)![0]); steps = (j.steps ?? []).filter((s: any) => AGENTS.some(a => a.id === s.agent && a.id !== "assistant") && typeof s.instruction === "string").slice(0, 5); } catch {}
  return steps.length ? steps : [{ agent: "planning", instruction: objective }];
}
export const clip = (t: string, n: number) => (t.length > n ? t.slice(0, n) + "…" : t);
