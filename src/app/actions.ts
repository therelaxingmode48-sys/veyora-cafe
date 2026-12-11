"use server";
import { PLANS } from "@/lib/plans";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const fail = (path: string, m: string) => redirect(`${path}?error=${encodeURIComponent(m)}`);
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function signUp(f: FormData) {
  const username = s(f, "username").toLowerCase(), email = s(f, "email"), password = s(f, "password");
  if (!/^[a-z0-9_]{3,20}$/.test(username)) fail("/signup", "Username: 3-20 letters, numbers or _");
  if (password.length < 8) fail("/signup", "Password must be at least 8 characters");
  if (!s(f, "birth_date")) fail("/signup", "Birth date is required");
  const sb = await createClient();
  const { data, error } = await sb.auth.signUp({ email, password, options: {
    emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    data: { username, display_name: s(f, "display_name") || username, birth_date: s(f, "birth_date"), avatar_id: s(f, "avatar_id") || "latte" } } });
  if (error) fail("/signup", error.message);
  redirect(data.session ? "/dashboard" : "/login?notice=Check your email to confirm your account");
}
export async function signIn(f: FormData) {
  const sb = await createClient();
  const { error } = await sb.auth.signInWithPassword({ email: s(f, "email"), password: s(f, "password") });
  if (error) fail("/login", error.message);
  redirect("/dashboard");
}
export async function signOut() { const sb = await createClient(); await sb.auth.signOut(); redirect("/"); }
export async function updateProfile(f: FormData) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const name = s(f, "display_name");
  if (!name || name.length > 40 || s(f, "bio").length > 280) fail("/settings", "Invalid name or bio");
  const { error } = await sb.from("profiles").update({ display_name: name, bio: s(f, "bio"), avatar_id: s(f, "avatar_id") }).eq("id", user.id);
  if (error) fail("/settings", error.message);
  const { data: tp } = await sb.from("profiles").select("tier").eq("id", user.id).single(); const paid = !!PLANS[(tp?.tier as string) ?? "free"]?.custom;
  if (!paid && (["crown", "party", "chef"].includes(s(f, "hat")) || ["night", "garden", "library"].includes(s(f, "env")) || ["lights", "posters", "plants"].includes(s(f, "decor")))) fail("/settings", "Those options need the Plus plan or higher (see Billing).");
  let theme: string | null = s(f, "theme_product_id") || null; if (theme) { const { data: own } = await sb.from("user_items").select("product_id").eq("product_id", theme).maybeSingle(); if (!own) theme = null; }
  const mode = s(f, "ui_mode") === "3d" ? "3d" : "2d"; const pick = (k: string, ok: string[], d: string) => (ok.includes(s(f, k)) ? s(f, k) : d); const color = /^#[0-9a-fA-F]{6}$/.test(s(f, "avatar_color")) ? s(f, "avatar_color") : null;
  const { error: e2 } = await sb.from("user_settings").update({ ui_mode: mode, avatar_color: color, theme_product_id: theme, hat: pick("hat", ["none", "beanie", "crown", "party", "chef"], "none"), env: pick("env", ["cozy", "night", "garden", "library"], "cozy"), decor: pick("decor", ["none", "lights", "posters", "plants"], "none"), low_performance: f.get("low_performance") === "on",
    show_online_status: f.get("show_online_status") === "on", updated_at: new Date().toISOString() }).eq("user_id", user.id);
  if (e2) fail("/settings", e2.message);
  redirect("/settings?notice=Saved");
}

export async function postMessage(f: FormData) {
  const slug = s(f, "slug"), body = s(f, "body");
  if (!body || body.length > 1000) redirect(`/cafe/${slug}?error=${encodeURIComponent("Message must be 1-1000 characters")}`);
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: room } = await sb.from("rooms").select("id").eq("slug", slug).single();
  if (!room) redirect("/cafe");
  const { error } = await sb.from("messages").insert({ room_id: room.id, user_id: user.id, body });
  if (error) redirect(`/cafe/${slug}?error=${encodeURIComponent(error.message)}`);
  redirect(`/cafe/${slug}`);
}
export async function blockUser(f: FormData) {
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const id = s(f, "user_id"); if (id !== user.id) await sb.from("blocks").upsert({ blocker_id: user.id, blocked_id: id });
  redirect(`/cafe/${s(f, "slug")}?notice=${encodeURIComponent("User blocked")}`);
}
export async function reportMessage(f: FormData) {
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const slug = s(f, "slug"), reason = s(f, "reason") || "Inappropriate content";
  const { error } = await sb.from("reports").insert({ reporter_id: user.id, message_id: s(f, "message_id"), reported_user_id: s(f, "user_id"), reason });
  redirect(`/cafe/${slug}?${error ? "error=" + encodeURIComponent(error.message) : "notice=" + encodeURIComponent("Report sent to moderators")}`);
}

export async function heartbeat() { const sb = await createClient(); const { data: { user } } = await sb.auth.getUser();
  if (user) await sb.from("user_settings").update({ last_seen_at: new Date().toISOString() }).eq("user_id", user.id); }
export async function sendRequest(f: FormData) {
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { error } = await sb.from("friendships").insert({ requester_id: user.id, addressee_id: s(f, "user_id") });
  redirect(`/friends?${error ? "error=" + encodeURIComponent(error.code === "23505" ? "Already friends or request pending" : "Could not send request") : "notice=Request sent"}`);
}
export async function respondRequest(f: FormData) {
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const id = s(f, "id"), act = s(f, "act");
  if (act === "accept") await sb.from("friendships").update({ status: "accepted" }).eq("id", id).eq("addressee_id", user.id);
  else await sb.from("friendships").delete().eq("id", id);
  redirect("/friends");
}
export async function modResolve(f: FormData) {
  const sb = await createClient(); const { error } = await sb.rpc("mod_resolve", { p_report: s(f, "report_id"), p_status: s(f, "status"), p_delete: s(f, "del") === "1" });
  redirect(`/mod${error ? "?error=" + encodeURIComponent(error.message) : ""}`);
}
export async function modMute(f: FormData) {
  const sb = await createClient(); const { error } = await sb.rpc("mod_mute", { p_user: s(f, "user_id"), p_hours: Number(s(f, "hours")) || 24, p_report: s(f, "report_id") });
  redirect(`/mod${error ? "?error=" + encodeURIComponent(error.message) : ""}`);
}

async function authed() { const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login"); return { sb, user }; }
const R = (id: string, m = "", k = "notice") => redirect(`/rooms/${id}${m ? `?${k}=${encodeURIComponent(m)}` : ""}`);
export async function createRoom(f: FormData) {
  const { sb } = await authed(); const name = s(f, "name"); if (!name) redirect("/rooms?error=Give+your+room+a+name");
  const { data, error } = await sb.rpc("create_private_room", { p_name: name, p_theme: s(f, "theme"), p_kind: s(f, "kind") });
  if (error) redirect(`/rooms?error=${encodeURIComponent(error.message)}`); redirect(`/rooms/${data}`);
}
export async function joinRoom(f: FormData) {
  const { sb } = await authed(); const { data, error } = await sb.rpc("join_via_invite", { p_token: s(f, "token") });
  if (error) redirect(`/rooms?error=${encodeURIComponent(error.message)}`); redirect(`/rooms/${data}`);
}
export async function sendRoomMessage(f: FormData) {
  const { sb, user } = await authed(); const id = s(f, "room_id"), body = s(f, "body");
  if (!body || body.length > 1000) R(id, "Message must be 1-1000 characters", "error");
  const { error } = await sb.from("private_messages").insert({ room_id: id, user_id: user.id, body }); R(id, error?.message, "error");
}
export async function saveNotes(f: FormData) {
  const { sb, user } = await authed(); const id = s(f, "room_id");
  const { error } = await sb.from("room_notes").update({ content: String(f.get("content") ?? "").slice(0, 20000), updated_by: user.id, updated_at: new Date().toISOString() }).eq("room_id", id);
  error ? R(id, error.message, "error") : R(id, "Notes saved");
}
export async function createInvite(f: FormData) { const { sb, user } = await authed(); const id = s(f, "room_id");
  const { error } = await sb.from("room_invites").insert({ room_id: id, created_by: user.id }); error ? R(id, error.message, "error") : R(id, "Invite link created"); }
export async function revokeInvite(f: FormData) { const { sb } = await authed(); const id = s(f, "room_id");
  await sb.from("room_invites").update({ revoked: true }).eq("id", s(f, "invite_id")); R(id, "Invite revoked"); }
export async function addFriendToRoom(f: FormData) { const { sb } = await authed(); const id = s(f, "room_id");
  const { error } = await sb.rpc("add_friend_to_room", { p_room: id, p_user: s(f, "user_id") }); error ? R(id, error.message, "error") : R(id, "Friend added"); }
export async function removeMember(f: FormData) { const { sb } = await authed(); const id = s(f, "room_id");
  await sb.from("room_members").delete().eq("room_id", id).eq("user_id", s(f, "user_id")); R(id, "Member removed"); }
export async function setRole(f: FormData) { const { sb } = await authed(); const id = s(f, "room_id");
  await sb.from("room_members").update({ role: s(f, "role") === "moderator" ? "moderator" : "member" }).eq("room_id", id).eq("user_id", s(f, "user_id")); R(id, "Role updated"); }
export async function leaveRoom(f: FormData) { const { sb, user } = await authed();
  await sb.from("room_members").delete().eq("room_id", s(f, "room_id")).eq("user_id", user.id); redirect("/rooms"); }
export async function deleteRoom(f: FormData) { const { sb } = await authed(); await sb.from("private_rooms").delete().eq("id", s(f, "room_id")); redirect("/rooms"); }

export async function setUiMode(mode: string) { const sb = await createClient(); const { data: { user } } = await sb.auth.getUser();
  if (user) await sb.from("user_settings").update({ ui_mode: mode === "3d" ? "3d" : "2d" }).eq("user_id", user.id); }
