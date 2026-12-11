"use client";
import { useCallback, useEffect, useRef, useState } from "react"; import { createBrowserClient } from "@supabase/ssr";
export type P = { x: number; y: number; name: string; avatar: string; color?: string | null; hat?: string; emote?: string; t?: number };
// Shared live presence for the cafe floor (same private channel as the 2D view, so 2D and 3D visitors see each other).
export function usePresence(userId: string, band: string, base: { name: string; avatar: string; color?: string | null; hat?: string }) {
  const [others, setOthers] = useState<Record<string, P>>({}); const [status, setStatus] = useState("Connecting…");
  const ch = useRef<any>(null), last = useRef<P>({ x: 50, y: 85, ...base }), at = useRef(0);
  useEffect(() => {
    const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!); let dead = false;
    (async () => { await sb.realtime.setAuth(); if (dead) return;
      const c = sb.channel(`cafe:${band}`, { config: { private: true, presence: { key: userId } } });
      c.on("presence", { event: "sync" }, () => { const st = c.presenceState() as Record<string, P[]>; const o: Record<string, P> = {}; Object.entries(st).slice(0, 80).forEach(([k, v]) => { if (k !== userId && v[0]) o[k] = v[0]; }); setOthers(o); });
      c.subscribe(async (s) => { if (s === "SUBSCRIBED") { setStatus("Live"); await c.track(last.current); } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") setStatus("Live view unavailable, you can still look around"); });
      ch.current = c; })();
    return () => { dead = true; if (ch.current) sb.removeChannel(ch.current); };
  }, [userId, band]);
  const track = useCallback((patch: Partial<P>) => { last.current = { ...last.current, ...base, ...patch }; const n = Date.now();
    if (n - at.current > 150) { at.current = n; ch.current?.track(last.current); } else setTimeout(() => ch.current?.track(last.current), 160); }, [base.name, base.avatar, base.color, base.hat]); // eslint-disable-line
  return { others, status, track };
}
