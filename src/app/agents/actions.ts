"use server";
import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import { createAdmin } from "@/lib/supabase/admin";
import { ask, makePlan, clip } from "@/lib/ai/engine"; import { AGENTS } from "@/lib/ai/agents"; import { PLANS, ADVANCED } from "@/lib/plans";
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function me() { const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: p } = await sb.from("profiles").select("tier,age_band").eq("id", user.id).single(); if (!p) redirect("/login"); return { sb, user, tier: p.tier as string, band: p.age_band as string }; }
const log = (task: string, message: string, level = "info") => createAdmin().from("agent_task_logs").insert({ task_id: task, level, message });

export async function startChat(f: FormData) {
  const { user, tier } = await me(); const agent = s(f, "agent"); if (!AGENTS.some(a => a.id === agent)) redirect("/agents");
  if (ADVANCED.includes(agent) && !PLANS[tier]?.advanced) redirect(`/agents?error=${encodeURIComponent("That agent needs the Pro plan. See Billing.")}`);
  const { data } = await createAdmin().from("agent_conversations").insert({ user_id: user.id, agent_id: agent }).select("id").single(); redirect(`/agents/c/${data?.id}`);
}
export async function openRoomAssistant(f: FormData) {
  const { sb, user } = await me(); const room = s(f, "room_id"); const { data: ok } = await sb.rpc("is_room_member", { rid: room }); if (!ok) redirect("/rooms");
  const a = createAdmin(); const { data: ex } = await a.from("agent_conversations").select("id").eq("room_id", room).eq("agent_id", "assistant").limit(1).maybeSingle();
  if (ex) redirect(`/agents/c/${ex.id}`);
  const { data } = await a.from("agent_conversations").insert({ user_id: user.id, agent_id: "assistant", room_id: room, title: "Room assistant" }).select("id").single(); redirect(`/agents/c/${data?.id}`);
}
export async function sendAgentMessage(f: FormData) {
  const { sb, user, tier, band } = await me(); const id = s(f, "id"), body = s(f, "body");
  if (!body || body.length > 4000) redirect(`/agents/c/${id}?error=${encodeURIComponent("Message must be 1-4000 characters")}`);
  const { data: conv } = await sb.from("agent_conversations").select("id,agent_id,room_id,title").eq("id", id).single(); if (!conv) redirect("/agents");
  const a = createAdmin(); await a.from("agent_messages").insert({ conversation_id: id, role: "user", author_id: user.id, content: body });
  const { data: prev } = await a.from("agent_messages").select("role,content,author_id").eq("conversation_id", id).order("created_at", { ascending: false }).limit(20);
  const hist = (prev ?? []).reverse().map(m => ({ role: m.role as "user" | "assistant", content: conv.room_id && m.role === "user" && m.author_id !== user.id ? `(another member) ${m.content}` : m.content }));
  let err = "";
  try { const res = await ask(user.id, tier, band, conv.agent_id, hist, "chat");
    await a.from("agent_messages").insert({ conversation_id: id, role: "assistant", content: res.text, model: res.model });
    if (conv.title === "New chat") await a.from("agent_conversations").update({ title: body.slice(0, 50) }).eq("id", id); } catch (e) { err = (e as Error).message; }
  redirect(`/agents/c/${id}${err ? `?error=${encodeURIComponent(err)}` : ""}`);
}
export async function createTask(f: FormData) {
  const { sb, user, tier, band } = await me(); const objective = s(f, "objective"); let context = s(f, "context").slice(0, 6000);
  if (!PLANS[tier]?.tasks) redirect(`/agents/tasks?error=${encodeURIComponent("Team tasks need the Pro plan. See Billing.")}`);
  if (objective.length < 5 || objective.length > 1000) redirect(`/agents/tasks?error=${encodeURIComponent("Describe your objective in 5-1000 characters")}`);
  const fid = s(f, "file_id");
  if (fid) { const { data: fl } = await sb.from("files").select("path,mime,name").eq("id", fid).single();
    if (fl && (fl.mime === "text/plain" || fl.mime === "text/markdown")) { const { data: blob } = await createAdmin().storage.from("files").download(fl.path); if (blob) context = `File "${fl.name}":\n${(await blob.text()).slice(0, 6000)}\n\n${context}`.slice(0, 12000); } }
  const a = createAdmin(); const { data: t } = await a.from("agent_tasks").insert({ user_id: user.id, objective, context }).select("id").single(); if (!t) redirect("/agents/tasks");
  try { const steps = await makePlan(user.id, tier, band, objective, context);
    await a.from("agent_task_steps").insert(steps.map((st, i) => ({ task_id: t.id, position: i, agent_id: st.agent, instruction: st.instruction })));
    await a.from("agent_tasks").update({ status: "awaiting_approval", updated_at: new Date().toISOString() }).eq("id", t.id); await log(t.id, `Plan created with ${steps.length} steps. Waiting for your approval.`);
  } catch (e) { await a.from("agent_tasks").update({ status: "failed" }).eq("id", t.id); await log(t.id, (e as Error).message, "error"); }
  redirect(`/agents/tasks/${t.id}`);
}
export async function approveTask(f: FormData) {
  const { sb } = await me(); const id = s(f, "id"); const { data: t } = await sb.from("agent_tasks").select("id").eq("id", id).single(); if (!t) redirect("/agents/tasks");
  await createAdmin().from("agent_tasks").update({ status: "running", updated_at: new Date().toISOString() }).eq("id", id).eq("status", "awaiting_approval"); await log(id, "You approved the plan. Running."); redirect(`/agents/tasks/${id}`);
}
export async function cancelTask(f: FormData) {
  const { sb } = await me(); const id = s(f, "id"); const { data: t } = await sb.from("agent_tasks").select("id").eq("id", id).single(); if (!t) redirect("/agents/tasks");
  await createAdmin().from("agent_tasks").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", id).in("status", ["awaiting_approval", "running"]); await log(id, "Cancelled by you."); redirect(`/agents/tasks/${id}`);
}
// Advances a running task by ONE step per call (fits Vercel's function time limit). The task page calls it in a loop.
export async function advanceTask(id: string): Promise<{ status: string; error?: string }> {
  const { sb, user, tier, band } = await me(); const { data: t } = await sb.from("agent_tasks").select("id,objective,context,status").eq("id", id).single();
  if (!t) return { status: "failed", error: "Task not found" }; if (t.status !== "running") return { status: t.status };
  const a = createAdmin(); const stale = new Date(Date.now() - 3 * 60000).toISOString();
  const { data: steps } = await a.from("agent_task_steps").select("id,position,agent_id,instruction,status,output,started_at").eq("task_id", id).order("position");
  const next = steps?.find(x => x.status === "pending" || (x.status === "running" && x.started_at && x.started_at < stale));
  try {
    if (!next) { // all steps finished: review and combine
      if (steps?.some(x => x.status !== "done")) throw new Error("A step did not finish.");
      const body = steps!.map(x => `## Step ${x.position + 1} (${x.agent_id})\n${clip(x.output ?? "", 3500)}`).join("\n\n");
      const res = await ask(user.id, tier, band, "assistant", [{ role: "user", content: `Objective: ${t.objective}\n\nSpecialist agents produced these results:\n\n${body}\n\nReview them, remove contradictions, flag gaps or uncertainties, and combine everything into one clear, well-structured document in Markdown. Remember: nothing has been executed in the real world; this is advice and drafts only.` }], "synthesis");
      await a.from("agent_tasks").update({ status: "done", result: res.text, updated_at: new Date().toISOString() }).eq("id", id); await log(id, "Results reviewed and combined. Task complete."); return { status: "done" };
    }
    const claim = await a.from("agent_task_steps").update({ status: "running", started_at: new Date().toISOString() }).eq("id", next.id).eq("status", next.status).select("id");
    if (!claim.data?.length) return { status: "running" }; // another request has this step
    await log(id, `Step ${next.position + 1} started (${next.agent_id}).`);
    const prior = steps!.filter(x => x.status === "done").map(x => `Step ${x.position + 1} (${x.agent_id}) result:\n${clip(x.output ?? "", 1500)}`).join("\n\n");
    const res = await ask(user.id, tier, band, next.agent_id, [{ role: "user", content: `Overall objective: ${t.objective}${t.context ? `\n\nUser context:\n${t.context}` : ""}${prior ? `\n\nPrevious steps:\n${prior}` : ""}\n\nYour task: ${next.instruction}` }], "task_step");
    await a.from("agent_task_steps").update({ status: "done", output: res.text }).eq("id", next.id); await log(id, `Step ${next.position + 1} finished.`); return { status: "running" };
  } catch (e) {
    const msg = (e as Error).message; if (next) await a.from("agent_task_steps").update({ status: "failed" }).eq("id", next.id);
    await a.from("agent_tasks").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", id); await log(id, msg, "error"); return { status: "failed", error: msg };
  }
}
