"use server";
import { redirect } from "next/navigation"; import { Chess } from "chess.js"; import { createClient } from "@/lib/supabase/server"; import { createAdmin } from "@/lib/supabase/admin"; import { ask } from "@/lib/ai/engine"; import { parseMedia } from "@/lib/media";
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function me() { const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: p } = await sb.from("profiles").select("tier,age_band").eq("id", user.id).single(); if (!p) redirect("/login"); return { sb, user, tier: p.tier as string, band: p.age_band as string }; }
const err = (path: string, m: string) => redirect(`${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(m)}`);
const BANK: [string, string[], number][] = [["What is the capital of Japan?", ["Seoul", "Tokyo", "Beijing", "Bangkok"], 1], ["Which planet is known as the Red Planet?", ["Venus", "Mars", "Jupiter", "Mercury"], 1], ["How many continents are there?", ["5", "6", "7", "8"], 2],
  ["What is H2O commonly called?", ["Salt", "Water", "Hydrogen", "Oxygen"], 1], ["Which is the largest ocean?", ["Atlantic", "Indian", "Arctic", "Pacific"], 3], ["Who painted the Mona Lisa?", ["Van Gogh", "Da Vinci", "Picasso", "Monet"], 1],
  ["Which country is famous for inventing espresso?", ["Italy", "France", "Brazil", "Spain"], 0], ["What is the largest mammal?", ["Elephant", "Blue whale", "Giraffe", "Hippo"], 1], ["What is 12 x 12?", ["124", "132", "144", "148"], 2],
  ["Which gas do plants absorb from the air?", ["Oxygen", "Nitrogen", "Carbon dioxide", "Helium"], 2], ["Which language has the most native speakers?", ["English", "Mandarin Chinese", "Spanish", "Hindi"], 1], ["What is the hardest natural substance?", ["Gold", "Iron", "Diamond", "Quartz"], 2]];
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; const mkcode = () => Array.from({ length: 6 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join("");

export async function createGame(f: FormData) {
  const { user, tier, band } = await me(); const kind = s(f, "kind"), topic = s(f, "topic").slice(0, 80); if (!["quiz", "chess"].includes(kind)) redirect("/fun/games");
  let state: any, secret: any = null, e = "";
  if (kind === "chess") state = { fen: new Chess().fen(), turn: "w", result: null };
  else { let qs: { q: string; options: string[]; answer: number }[] = [], title = "General knowledge", source = "builtin";
    if (topic) { try { const r = await ask(user.id, tier, band, "study", [{ role: "user", content: `Write a 5-question multiple-choice quiz about "${topic}". Reply with ONLY JSON: {"title":"...","questions":[{"q":"...","options":["A","B","C","D"],"answer":0}]} where answer is the index (0-3) of the correct option and each question has exactly 4 options. Keep it factual and age-appropriate.` }], "quiz");
        const j = JSON.parse(r.text.match(/\{[\s\S]*\}/)![0]); const ok = Array.isArray(j.questions) && j.questions.length >= 3 && j.questions.every((x: any) => typeof x.q === "string" && Array.isArray(x.options) && x.options.length === 4 && x.options.every((o: any) => typeof o === "string") && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < 4);
        if (!ok) throw new Error("The AI quiz was not in the right format"); qs = j.questions.slice(0, 5); title = String(j.title || topic).slice(0, 60); source = "ai"; } catch (x) { e = (x as Error).message; } }
    else { qs = [...BANK].sort(() => Math.random() - 0.5).slice(0, 5).map(([q, options, answer]) => ({ q, options, answer })); }
    if (e) err("/fun/games", `Could not make the AI quiz: ${e}. Leave the topic empty to use built-in questions.`);
    state = { title, source, idx: -1, phase: "lobby", correct: null, questions: qs.map(({ q, options }) => ({ q, options })) }; secret = { answers: qs.map(q => q.answer) }; }
  const a = createAdmin(); let id: string | undefined;
  for (let i = 0; i < 3 && !id; i++) { const { data } = await a.from("games").insert({ kind, host_id: user.id, code: mkcode(), age_band: band, state }).select("id").single(); id = data?.id; }
  if (!id) err("/fun/games", "Could not create the game, try again");
  if (secret) await a.from("game_secrets").insert({ game_id: id, data: secret }); await a.from("game_players").insert({ game_id: id, user_id: user.id, role: kind === "chess" ? "white" : "player" }); redirect(`/fun/games/${id}`);
}
export async function joinGame(f: FormData) {
  const { user, band } = await me(); const code = s(f, "code").toUpperCase(); const a = createAdmin();
  const { data: g } = await a.from("games").select("id,kind,status").eq("code", code).eq("age_band", band).maybeSingle(); if (!g) err("/fun/games", "No open game with that code in your age group");
  const { data: pl } = await a.from("game_players").select("user_id,role").eq("game_id", g!.id); if (pl?.some(p => p.user_id === user.id)) redirect(`/fun/games/${g!.id}`);
  if (g!.kind === "chess") { if (g!.status !== "lobby" || pl?.some(p => p.role === "black")) err("/fun/games", "That game is full"); await a.from("game_players").insert({ game_id: g!.id, user_id: user.id, role: "black" }); await a.from("games").update({ status: "playing" }).eq("id", g!.id); }
  else { if (g!.status !== "lobby") err("/fun/games", "That quiz already started"); if ((pl?.length ?? 0) >= 20) err("/fun/games", "That quiz is full (20 players)"); await a.from("game_players").insert({ game_id: g!.id, user_id: user.id, role: "player" }); }
  redirect(`/fun/games/${g!.id}`);
}
async function hostOf(id: string, uid: string) { const a = createAdmin(); const { data: g } = await a.from("games").select("id,host_id,state,kind").eq("id", id).single(); if (!g || g.host_id !== uid || g.kind !== "quiz") redirect("/fun/games"); return { a, g: g! }; }
export async function quizStart(f: FormData) { const { user } = await me(); const id = s(f, "id"); const { a, g } = await hostOf(id, user.id);
  if (g.state.phase === "lobby") await a.from("games").update({ status: "playing", state: { ...g.state, idx: 0, phase: "question" } }).eq("id", id); redirect(`/fun/games/${id}`); }
export async function quizReveal(f: FormData) { const { user } = await me(); const id = s(f, "id"); const { a, g } = await hostOf(id, user.id);
  if (g.state.phase === "question") { const { data: sec } = await a.from("game_secrets").select("data").eq("game_id", id).single(); await a.from("games").update({ state: { ...g.state, phase: "reveal", correct: sec?.data.answers[g.state.idx] } }).eq("id", id); } redirect(`/fun/games/${id}`); }
export async function quizNext(f: FormData) { const { user } = await me(); const id = s(f, "id"); const { a, g } = await hostOf(id, user.id);
  if (g.state.phase === "reveal") { const last = g.state.idx + 1 >= g.state.questions.length;
    await a.from("games").update(last ? { status: "finished", state: { ...g.state, phase: "done", correct: null } } : { state: { ...g.state, idx: g.state.idx + 1, phase: "question", correct: null } }).eq("id", id); } redirect(`/fun/games/${id}`); }
export async function quizAnswer(f: FormData) {
  const { user } = await me(); const id = s(f, "id"), choice = Number(s(f, "choice")); const a = createAdmin();
  const { data: g } = await a.from("games").select("state,kind").eq("id", id).single(); const { data: pl } = await a.from("game_players").select("user_id").eq("game_id", id).eq("user_id", user.id).maybeSingle();
  if (!g || g.kind !== "quiz" || !pl || g.state.phase !== "question" || !(choice >= 0 && choice < 4)) redirect(`/fun/games/${id}`);
  const { data: sec } = await a.from("game_secrets").select("data").eq("game_id", id).single();
  await a.from("game_answers").upsert({ game_id: id, user_id: user.id, q: g!.state.idx, choice, correct: sec?.data.answers[g!.state.idx] === choice }, { onConflict: "game_id,user_id,q", ignoreDuplicates: true }); redirect(`/fun/games/${id}`);
}
export async function chessMove(id: string, from: string, to: string): Promise<{ ok: boolean; error?: string }> {
  const { user } = await me(); const a = createAdmin(); const { data: g } = await a.from("games").select("state,status,kind").eq("id", id).single(); const { data: pl } = await a.from("game_players").select("user_id,role").eq("game_id", id);
  if (!g || g.kind !== "chess" || g.status !== "playing") return { ok: false, error: "Game is not in progress" }; const mine = pl?.find(p => p.user_id === user.id)?.role;
  if (!mine || (mine === "white" ? "w" : "b") !== g.state.turn) return { ok: false, error: "It is not your turn" };
  const c = new Chess(g.state.fen); try { c.move({ from, to, promotion: "q" }); } catch { return { ok: false, error: "Illegal move" }; }
  const over = c.isGameOver(); const result = c.isCheckmate() ? { winner: g.state.turn, reason: "checkmate" } : over ? { winner: "draw", reason: c.isStalemate() ? "stalemate" : "draw" } : null;
  const { data: up } = await a.from("games").update({ status: over ? "finished" : "playing", state: { fen: c.fen(), turn: c.turn(), result } }).eq("id", id).eq("state->>fen", g.state.fen).select("id");
  return up?.length ? { ok: true } : { ok: false, error: "The board changed, try again" };
}
export async function chessResign(f: FormData) { const { user } = await me(); const id = s(f, "id"); const a = createAdmin(); const { data: g } = await a.from("games").select("state,status,kind").eq("id", id).single(); const { data: pl } = await a.from("game_players").select("user_id,role").eq("game_id", id);
  const mine = pl?.find(p => p.user_id === user.id)?.role; if (g && g.kind === "chess" && g.status === "playing" && mine) await a.from("games").update({ status: "finished", state: { ...g.state, result: { winner: mine === "white" ? "b" : "w", reason: "resignation" } } }).eq("id", id); redirect(`/fun/games/${id}`); }

export async function createEvent(f: FormData) {
  const { sb, user, band } = await me(); const title = s(f, "title"), desc = s(f, "description").slice(0, 500), loc = s(f, "location").slice(0, 80) || "Veyora Cafe", kind = s(f, "kind");
  const when = new Date(s(f, "when") + ":00Z"); const ts = when.getTime() + (Number(s(f, "tzoff")) || 0) * 60000;
  if (title.length < 3 || title.length > 80 || !["meetup", "competition", "study", "party"].includes(kind) || isNaN(ts) || ts < Date.now() || ts > Date.now() + 366 * 864e5) err("/fun/events", "Check the title (3-80 characters) and pick a future date within a year");
  const { error } = await sb.from("events").insert({ host_id: user.id, title, description: desc, location: loc, kind, starts_at: new Date(ts).toISOString(), age_band: band }); if (error) err("/fun/events", error.message); redirect("/fun/events");
}
export async function toggleEvent(f: FormData) { const { sb, user } = await me(); const id = s(f, "id"); if (s(f, "join") === "1") await sb.from("event_attendees").insert({ event_id: id, user_id: user.id }); else await sb.from("event_attendees").delete().eq("event_id", id).eq("user_id", user.id); redirect("/fun/events"); }
export async function cancelEvent(f: FormData) { const { sb } = await me(); await sb.from("events").delete().eq("id", s(f, "id")); redirect("/fun/events"); }
export async function reportEvent(f: FormData) { const { sb, user } = await me(); const { error } = await sb.from("reports").insert({ reporter_id: user.id, reported_user_id: s(f, "host_id"), reason: `Event "${s(f, "title")}": ${s(f, "reason") || "Inappropriate"}`.slice(0, 500) });
  redirect(`/fun/events?${error ? "error=" + encodeURIComponent(error.message) : "notice=" + encodeURIComponent("Report sent to moderators")}`); }

export async function sendGift(f: FormData) { const { sb, user } = await me(); const { error } = await sb.from("gifts").insert({ from_id: user.id, to_id: s(f, "to"), kind: s(f, "kind"), message: s(f, "message").slice(0, 80) });
  redirect(`/fun/gifts?${error ? "error=" + encodeURIComponent(error.message.includes("friend") || error.code === "42501" ? "You can only send gifts to friends" : error.message) : "notice=Gift sent"}`); }

export async function addMedia(f: FormData) { const { sb, user } = await me(); const room = s(f, "room_id"), m = parseMedia(s(f, "url")); const back = `/rooms/${room}/media`; if (!m) err(back, "Paste a YouTube or Spotify link (track, album, playlist, episode or show)");
  const { error } = await sb.from("room_media").insert({ room_id: room, added_by: user.id, kind: m!.kind, path: m!.path }); if (error) err(back, error.message); redirect(back); }
export async function removeMedia(f: FormData) { const { sb } = await me(); const room = s(f, "room_id"); await sb.from("room_media").delete().eq("id", s(f, "id")); redirect(`/rooms/${room}/media`); }
