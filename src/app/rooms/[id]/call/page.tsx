import Link from "next/link"; import { redirect, notFound } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import Call from "@/components/Call";
export default async function CallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: room } = await sb.from("private_rooms").select("name").eq("id", id).single(); if (!room) notFound();
  return (<Shell profile={me} active="Rooms"><Link href={`/rooms/${id}`} className="text-sm underline">← Back to {room.name}</Link><h1 className="h-display my-3 text-3xl">Voice and video</h1>
    <p className="mb-3 text-sm text-mocha">Mic and camera start off. Turn them on with the controls below.</p><Call roomId={id} /></Shell>);
}
