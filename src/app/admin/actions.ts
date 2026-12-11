"use server";
import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server";
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (f: FormData) => `/admin?tab=${encodeURIComponent(s(f, "tab") || "overview")}${s(f, "q") ? `&q=${encodeURIComponent(s(f, "q"))}` : ""}`;
async function call(f: FormData, fn: string, args: Record<string, unknown>, ok: string) { const sb = await createClient(); const { error } = await sb.rpc(fn, args); const b = back(f);
  redirect(`${b}&${error ? "error=" + encodeURIComponent(error.message) : "notice=" + encodeURIComponent(ok)}`); }
export async function adminSetRole(f: FormData) { await call(f, "admin_set_role", { p_user: s(f, "user_id"), p_role: s(f, "role") }, "Role updated"); }
export async function adminBan(f: FormData) { await call(f, "admin_ban", { p_user: s(f, "user_id"), p_hours: Number(s(f, "hours")) || 24 }, "Account banned"); }
export async function adminUnban(f: FormData) { await call(f, "admin_unban", { p_user: s(f, "user_id") }, "Ban lifted"); }
export async function adminUnmute(f: FormData) { await call(f, "admin_unmute", { p_user: s(f, "user_id") }, "Mute lifted"); }
export async function adminDeleteRoom(f: FormData) { await call(f, "admin_delete_room", { p_id: s(f, "id") }, "Room deleted"); }
export async function modDeleteMessage(f: FormData) { await call(f, "mod_delete_message", { p_id: s(f, "id") }, "Message deleted"); }
