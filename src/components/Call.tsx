"use client";
import "@livekit/components-styles"; import { useEffect, useState } from "react"; import { LiveKitRoom, VideoConference } from "@livekit/components-react";
export default function Call({ roomId }: { roomId: string }) {
  const [d, setD] = useState<{ token: string; url: string } | null>(null); const [err, setErr] = useState("");
  useEffect(() => { fetch("/api/livekit-token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roomId }) })
    .then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setD(j); }).catch(e => setErr(e.message)); }, [roomId]);
  if (err) return <p role="alert" className="glass p-6 text-red-800">{err}</p>; if (!d) return <p className="glass p-6">Connecting…</p>;
  return <LiveKitRoom token={d.token} serverUrl={d.url} connect audio={false} video={false} data-lk-theme="default" style={{ height: "72vh", borderRadius: 24, overflow: "hidden" }}><VideoConference /></LiveKitRoom>;
}
