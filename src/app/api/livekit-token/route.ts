import { NextResponse } from "next/server"; import { AccessToken } from "livekit-server-sdk"; import { createClient } from "@/lib/supabase/server";
export async function POST(req: Request) {
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  if (!url || !key || !secret) return NextResponse.json({ error: "Voice and video is not configured yet (LiveKit keys missing)." }, { status: 501 });
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { roomId } = await req.json().catch(() => ({})); if (typeof roomId !== "string") return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const { data: ok } = await sb.rpc("is_room_member", { rid: roomId }); if (!ok) return NextResponse.json({ error: "Not a member of this room" }, { status: 403 });
  const { data: p } = await sb.from("profiles").select("username").eq("id", user.id).single();
  const at = new AccessToken(key, secret, { identity: user.id, name: p?.username ?? "guest", ttl: "1h" }); at.addGrant({ roomJoin: true, room: `room-${roomId}` });
  return NextResponse.json({ token: await at.toJwt(), url });
}
