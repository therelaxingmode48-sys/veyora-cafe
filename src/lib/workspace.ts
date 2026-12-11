import { redirect, notFound } from "next/navigation"; import { createClient } from "@/lib/supabase/server";
export async function loadItem(id: string, kind: string) {
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: item } = await sb.from("items").select("id,kind,title,room_id,data,version,user_id").eq("id", id).eq("kind", kind).single(); if (!item) notFound();
  return { sb, user, me, item };
}
