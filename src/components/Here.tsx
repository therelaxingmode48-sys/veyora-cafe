"use client";
import { useEffect, useState } from "react"; import { createBrowserClient } from "@supabase/ssr";
export default function Here({ roomId, userId, name, avatar }: { roomId: string; userId: string; name: string; avatar: string }) {
  const [list, setList] = useState<{ name: string; avatar: string }[]>([]);
  useEffect(() => {
    const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!); let dead = false, ch: any;
    (async () => { await sb.realtime.setAuth(); if (dead) return;
      ch = sb.channel(`room:${roomId}`, { config: { private: true, presence: { key: userId } } });
      ch.on("presence", { event: "sync" }, () => setList(Object.values(ch.presenceState() as Record<string, any[]>).map(v => v[0])));
      ch.subscribe((st: string) => { if (st === "SUBSCRIBED") ch.track({ name, avatar }); }); })();
    return () => { dead = true; if (ch) sb.removeChannel(ch); };
  }, [roomId, userId, name, avatar]);
  return (<div className="flex flex-wrap gap-3" aria-label="Here now">{list.map((p, i) => <div key={i} className="flex flex-col items-center"><img src={`/avatars/${p.avatar}.svg`} alt="" className="h-11 w-11" /><span className="rounded-full bg-white/90 px-2 text-[10px]">{p.name}</span></div>)}
    {!list.length && <span className="text-xs opacity-60">Connecting…</span>}</div>);
}
