"use client";
import { useEffect, useRef, useState } from "react"; import Link from "next/link"; import { createBrowserClient } from "@supabase/ssr";
type P = { x: number; y: number; name: string; avatar: string; emote?: string; t?: number };
const SPOTS = [[20, 40], [50, 34], [80, 40], [30, 70], [70, 70]];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function Avatar({ p, you, walking, now }: { p: P; you?: boolean; walking?: boolean; now: number }) {
  return (<div className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-full flex-col items-center transition-all duration-700 ease-in-out" style={{ left: `${p.x}%`, top: `${p.y}%`, zIndex: Math.round(p.y) + 10 }}>
    {p.emote && p.t && now - p.t < 4000 && <span className="mb-1 animate-rise rounded-2xl bg-white px-2 py-1 text-base shadow-lg">{p.emote}</span>}
    <div className="relative"><span className="absolute -bottom-0.5 left-1/2 -z-10 h-2 w-9 -translate-x-1/2 rounded-full bg-coffee/25 blur-[3px]" /><img src={`/avatars/${p.avatar}.svg`} alt="" className={`h-11 w-11 drop-shadow-[0_6px_6px_rgba(58,34,22,.25)] sm:h-14 sm:w-14 ${walking ? "animate-float" : ""}`} /></div>
    <span className={`-mt-0.5 max-w-[6.5rem] truncate rounded-full px-2.5 py-0.5 text-[10px] font-medium backdrop-blur sm:text-xs ${you ? "bg-caramel text-cream shadow-lg shadow-caramel/40" : "bg-white/85 text-coffee shadow"}`}>{p.name}</span></div>);
}
const Plant = ({ x, y }: { x: number; y: number }) => <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full" style={{ left: `${x}%`, top: `${y}%` }}><i className="absolute -top-5 left-1/2 h-7 w-7 -translate-x-1/2 rounded-full bg-[#6E9A5A] sm:-top-8 sm:h-11 sm:w-11" /><i className="absolute -top-6 left-[10%] h-5 w-5 rounded-full bg-[#82AD6B] sm:-top-9 sm:h-8 sm:w-8" /><i className="block h-4 w-6 rounded-b-lg bg-[#8B5E3C] sm:h-7 sm:w-10" /></div>;
export default function CafeWorld({ userId, name, avatar, band, rooms }: { userId: string; name: string; avatar: string; band: string; rooms: { slug: string; name: string }[] }) {
  const [me, setMe] = useState({ x: 50, y: 88 }); const [others, setOthers] = useState<Record<string, P>>({}); const [walking, setWalking] = useState(false); const [status, setStatus] = useState("Connecting…"); const [now, setNow] = useState(() => Date.now()); const [mine, setMine] = useState<{ emote?: string; t?: number }>({});
  const ch = useRef<any>(null), pos = useRef(me), last = useRef(0), timer = useRef<any>(null);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const say = (e: string) => { const v = { emote: e, t: Date.now() }; setMine(v); setNow(v.t); ch.current?.track({ ...pos.current, name, avatar, ...v }); };
  useEffect(() => {
    const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!); let dead = false;
    (async () => { await sb.realtime.setAuth(); if (dead) return;
      const c = sb.channel(`cafe:${band}`, { config: { private: true, presence: { key: userId } } });
      c.on("presence", { event: "sync" }, () => { const st = c.presenceState() as Record<string, P[]>; const o: Record<string, P> = {};
        Object.entries(st).slice(0, 60).forEach(([k, v]) => { if (k !== userId && v[0]) o[k] = v[0]; }); setOthers(o); });
      c.subscribe(async (s) => { if (s === "SUBSCRIBED") { setStatus("Live"); await c.track({ ...pos.current, name, avatar }); } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") setStatus("Live view unavailable, you can still walk around"); });
      ch.current = c; })();
    return () => { dead = true; if (ch.current) sb.removeChannel(ch.current); };
  }, [userId, band, name, avatar]);
  const go = (x: number, y: number) => { const n = { x: clamp(x, 5, 95), y: clamp(y, 22, 95) }; pos.current = n; setMe(n); setWalking(true); clearTimeout(timer.current); timer.current = setTimeout(() => setWalking(false), 750);
    if (Date.now() - last.current > 150) { last.current = Date.now(); ch.current?.track({ ...n, name, avatar }); } else { setTimeout(() => ch.current?.track({ ...pos.current, name, avatar }), 160); } };
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest("input,textarea,select")) return; const m: Record<string, [number, number]> = { ArrowLeft: [-5, 0], a: [-5, 0], ArrowRight: [5, 0], d: [5, 0], ArrowUp: [0, -5], w: [0, -5], ArrowDown: [0, 5], s: [0, 5] };
    const v = m[e.key]; if (v) { e.preventDefault(); go(pos.current.x + v[0], pos.current.y + v[1]); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  return (<section aria-label="Cafe floor"><div className="mb-2 flex items-center justify-between text-xs text-mocha"><span>Tap the floor or use arrow keys / WASD to walk</span><span className="flex items-center gap-1.5"><i className={`h-2 w-2 rounded-full ${status === "Live" ? "bg-sage" : "bg-beige"}`} />{status === "Live" ? `${Object.keys(others).length + 1} in the cafe` : status}</span></div>
    <div role="application" aria-label="Walkable cafe floor" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); go(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); }}
      className="floor relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-[2rem] border border-white/70 shadow-lift sm:aspect-[16/10]">
      <div className="absolute inset-x-0 top-0 flex h-[17%] items-center justify-center bg-coffee text-[10px] tracking-[.35em] text-cream/80 sm:text-xs">COFFEE BAR</div>
      {[22, 50, 78].map(x => <i key={x} className="absolute top-[17%] h-3 w-3 rounded-full bg-[#FFD27A] shadow-[0_0_24px_10px_rgba(255,200,110,.6)]" style={{ left: `${x}%` }} />)}
      <div className="absolute left-1/2 top-[58%] h-[38%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-[40%] border-4 border-[#B9803F]/40 bg-[#C98B6B]/35" />
      <Plant x={5} y={30} /><Plant x={95} y={30} /><Plant x={5} y={96} /><Plant x={95} y={96} />
      {rooms.slice(0, 5).map((r, i) => <Link key={r.slug} href={`/cafe/${r.slug}`} onClick={(e) => e.stopPropagation()} className="group absolute z-[5] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition hover:scale-110" style={{ left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%` }}>
        <span className="relative h-12 w-12 rounded-full border-4 border-[#8F5A28] bg-[#C58B4A] shadow-xl transition group-hover:shadow-2xl sm:h-20 sm:w-20"><i className="absolute left-2 top-3 h-2.5 w-2.5 rounded-full bg-cream sm:h-4 sm:w-4" /><i className="absolute bottom-3 right-3 h-2 w-3 rounded-sm bg-cream/90 sm:h-3 sm:w-5" /></span>
        <span className="mt-1 rounded-full bg-coffee px-2.5 py-0.5 text-[10px] text-cream sm:text-xs">{r.name}</span></Link>)}
      {Object.entries(others).map(([k, p]) => <Avatar key={k} p={p} now={now} />)}<Avatar p={{ ...me, name, avatar, ...mine }} you walking={walking} now={now} /></div>
    <div className="mt-3 flex justify-center gap-2">{["👋", "☕", "❤️", "😂", "🎉"].map(e => <button key={e} onClick={() => say(e)} aria-label={`Show ${e}`} className="glass h-11 w-11 text-xl transition hover:-translate-y-1 hover:bg-white">{e}</button>)}</div></section>);
}
