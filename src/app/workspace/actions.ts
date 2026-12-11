"use server";
import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import { createAdmin } from "@/lib/supabase/admin"; import { ask } from "@/lib/ai/engine"; import { AGENTS } from "@/lib/ai/agents"; import { PLANS, ADVANCED } from "@/lib/plans";
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim(); const PATH: Record<string, string> = { board: "boards", doc: "docs", whiteboard: "whiteboards" };
async function me() { const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: p } = await sb.from("profiles").select("tier,age_band").eq("id", user.id).single(); if (!p) redirect("/login"); return { sb, user, tier: p.tier as string, band: p.age_band as string }; }
const go = (url: string, m = "", k = "error") => redirect(m ? `${url}${url.includes("?") ? "&" : "?"}${k}=${encodeURIComponent(m)}` : url);
async function put(sb: any, id: string, data: unknown, ver: number) { const { data: r, error } = await sb.from("items").update({ data, version: ver + 1, updated_at: new Date().toISOString() }).eq("id", id).eq("version", ver).select("id"); return !error && !!r?.length; }

export async function createItem(f: FormData) {
  const { sb, user } = await me(); const kind = s(f, "kind"), title = s(f, "title"), room = s(f, "room") || null; const back = room ? `/workspace?room=${room}` : "/workspace";
  if (!PATH[kind] || !title || title.length > 80) go(back, "Give it a title (up to 80 characters)");
  const data = kind === "board" ? { cards: [] } : kind === "doc" ? { text: "" } : { strokes: [] };
  const { data: it, error } = await sb.from("items").insert({ kind, title, user_id: user.id, room_id: room, data }).select("id").single();
  if (error || !it) go(back, error?.message ?? "Could not create"); redirect(`/workspace/${PATH[kind]}/${it!.id}`);
}
export async function deleteItem(f: FormData) { const { sb } = await me(); const id = s(f, "id"); const { data: it } = await sb.from("items").select("room_id").eq("id", id).single();
  await sb.from("items").delete().eq("id", id); redirect(it?.room_id ? `/workspace?room=${it.room_id}` : "/workspace"); }

export async function boardAdd(f: FormData) {
  const { sb } = await me(); const id = s(f, "id"), title = s(f, "title").slice(0, 120), col = Math.min(2, Math.max(0, Number(s(f, "col")) || 0)); const url = `/workspace/boards/${id}`;
  const { data: it } = await sb.from("items").select("data,version").eq("id", id).single(); if (!it || !title) go(url, "Write a card title");
  const cards = [...(it!.data.cards ?? [])]; if (cards.length >= 200) go(url, "Board is full (200 cards)");
  cards.push({ id: crypto.randomUUID(), title, col }); (await put(sb, id, { cards }, it!.version)) ? redirect(url) : go(url, "Someone else just changed this board. Try again.");
}
export async function boardMove(f: FormData) {
  const { sb } = await me(); const id = s(f, "id"), cid = s(f, "card"), dir = Number(s(f, "dir")) || 0, url = `/workspace/boards/${id}`;
  const { data: it } = await sb.from("items").select("data,version").eq("id", id).single(); if (!it) go(url, "Not found");
  const cards = (it!.data.cards ?? []).map((c: any) => (c.id === cid ? { ...c, col: Math.min(2, Math.max(0, c.col + dir)) } : c)); (await put(sb, id, { cards }, it!.version)) ? redirect(url) : go(url, "Someone else just changed this board. Try again.");
}
export async function boardDelete(f: FormData) {
  const { sb } = await me(); const id = s(f, "id"), cid = s(f, "card"), url = `/workspace/boards/${id}`;
  const { data: it } = await sb.from("items").select("data,version").eq("id", id).single(); if (!it) go(url, "Not found");
  const cards = (it!.data.cards ?? []).filter((c: any) => c.id !== cid); (await put(sb, id, { cards }, it!.version)) ? redirect(url) : go(url, "Someone else just changed this board. Try again.");
}
export async function saveDoc(f: FormData) {
  const { sb } = await me(); const id = s(f, "id"), url = `/workspace/docs/${id}`; const text = String(f.get("text") ?? "").slice(0, 100000);
  (await put(sb, id, { text }, Number(s(f, "version")))) ? go(url, "Saved", "notice") : go(url, "This doc changed since you opened it. Copy your text, reload, and merge.");
}
export async function docAI(f: FormData) {
  const { sb, user, tier, band } = await me(); const id = s(f, "id"), url = `/workspace/docs/${id}`, agent = s(f, "agent"), ins = s(f, "instruction").slice(0, 500);
  if (!AGENTS.some(a => a.id === agent) || !ins) go(url, "Pick an agent and write an instruction");
  if (ADVANCED.includes(agent) && !PLANS[tier]?.advanced) go(url, "That agent needs the Pro plan. See Billing.");
  const { data: it } = await sb.from("items").select("data,version").eq("id", id).single(); if (!it) go(url, "Not found"); const text: string = it!.data.text ?? "";
  let out = ""; try { const r = await ask(user.id, tier, band, agent, [{ role: "user", content: `Here is my document:\n\n${text.slice(0, 12000)}\n\nInstruction: ${ins}` }], "doc_assist"); out = r.text; } catch (e) { go(url, (e as Error).message); }
  const label = AGENTS.find(a => a.id === agent)!.name; (await put(sb, id, { text: `${text}\n\n--- ${label} (AI suggestion, edit freely) ---\n${out}\n` }, it!.version)) ? go(url, "AI suggestion added at the end", "notice") : go(url, "Doc changed while the AI worked. Reload and try again.");
}
const HEX = /^#[0-9a-fA-F]{6}$/;
export async function saveWhiteboard(id: string, json: string): Promise<{ ok: boolean; error?: string }> {
  const { sb } = await me(); let inc: any[]; try { inc = JSON.parse(json); if (!Array.isArray(inc)) throw 0; } catch { return { ok: false, error: "Bad data" }; }
  const clean = inc.filter(x => x && typeof x.id === "string" && x.id.length < 40 && HEX.test(x.c) && x.w >= 1 && x.w <= 20 && Array.isArray(x.p) && x.p.length <= 2000 && x.p.every((q: any) => Array.isArray(q) && q.length === 2 && q.every((n: any) => typeof n === "number" && isFinite(n)))).map(x => ({ id: x.id, c: x.c, w: x.w, p: x.p }));
  for (let i = 0; i < 3; i++) { const { data: it } = await sb.from("items").select("data,version").eq("id", id).eq("kind", "whiteboard").single(); if (!it) return { ok: false, error: "Not found" };
    const have = new Set((it.data.strokes ?? []).map((x: any) => x.id)); const strokes = [...(it.data.strokes ?? []), ...clean.filter(x => !have.has(x.id))].slice(-1500);
    if (await put(sb, id, { strokes }, it.version)) return { ok: true }; } return { ok: false, error: "Board is busy or too large. Try again." };
}
export async function clearWhiteboard(id: string) { const { sb } = await me(); const { data: it } = await sb.from("items").select("version").eq("id", id).single(); if (it) await put(sb, id, { strokes: [] }, it.version); }

export async function addPlanner(f: FormData) { const { sb, user } = await me(); const title = s(f, "title"); if (title && title.length <= 120) await sb.from("planner_items").insert({ user_id: user.id, title, due: s(f, "due") || null }); redirect("/workspace/planner"); }
export async function togglePlanner(f: FormData) { const { sb } = await me(); await sb.from("planner_items").update({ done: s(f, "done") !== "true" }).eq("id", s(f, "id")); redirect("/workspace/planner"); }
export async function deletePlanner(f: FormData) { const { sb } = await me(); await sb.from("planner_items").delete().eq("id", s(f, "id")); redirect("/workspace/planner"); }

export async function registerFile(a: { path: string; name: string; mime: string; size: number; room: string | null }): Promise<{ error?: string }> {
  const { sb, user } = await me(); if (!a.path.startsWith(`${user.id}/`) || a.size > 10485760 || !a.name || a.name.length > 120) return { error: "Invalid file" };
  const { error } = await sb.from("files").insert({ user_id: user.id, room_id: a.room, name: a.name, path: a.path, mime: a.mime, size: a.size }); return { error: error?.message };
}
export async function deleteFile(f: FormData) { const { sb } = await me(); const id = s(f, "id"); const { data: fl } = await sb.from("files").select("path,room_id").eq("id", id).single();
  if (fl) { const { error } = await sb.from("files").delete().eq("id", id); if (!error) await createAdmin().storage.from("files").remove([fl.path]); } redirect(fl?.room_id ? `/workspace/files?room=${fl.room_id}` : "/workspace/files"); }

export async function setConsent(f: FormData) { const { sb, user } = await me(); const room = s(f, "room_id");
  await sb.from("room_consents").upsert({ room_id: room, user_id: user.id, ai_summaries: s(f, "allow") === "1" }); redirect(`/workspace?room=${room}`); }
export async function makeSummary(f: FormData) {
  const { sb, user, tier, band } = await me(); const room = s(f, "room_id"), back = `/workspace?room=${room}`; const { data: ok } = await sb.rpc("is_room_member", { rid: room }); if (!ok) redirect("/rooms");
  const a = createAdmin(); const { data: mem } = await a.from("room_members").select("user_id").eq("room_id", room); const { data: yes } = await a.from("room_consents").select("user_id").eq("room_id", room).eq("ai_summaries", true);
  if ((yes?.length ?? 0) < (mem?.length ?? 1)) go(back, "Every member must allow AI summaries first.");
  const { data: msgs } = await a.from("private_messages").select("body,profiles(username)").eq("room_id", room).order("created_at", { ascending: false }).limit(100); if (!msgs?.length) go(back, "No messages to summarise yet.");
  const text = msgs!.reverse().map((m: any) => `${m.profiles?.username ?? "member"}: ${m.body}`).join("\n");
  try { const r = await ask(user.id, tier, band, "assistant", [{ role: "user", content: `Summarise this room conversation as meeting notes: key points, decisions, and action items (with owners if stated). Only use what is written.\n\n${text}` }], "summary");
    await a.from("meeting_summaries").insert({ room_id: room, created_by: user.id, content: r.text }); } catch (e) { go(back, (e as Error).message); } redirect(back);
}
