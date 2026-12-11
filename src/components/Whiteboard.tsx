"use client";
import { useEffect, useRef, useState } from "react"; import { createBrowserClient } from "@supabase/ssr"; import { saveWhiteboard, clearWhiteboard } from "@/app/workspace/actions";
type S = { id: string; c: string; w: number; p: [number, number][] }; const W = 1000, H = 600;
export default function Whiteboard({ id, initial }: { id: string; initial: S[] }) {
  const cv = useRef<HTMLCanvasElement>(null), strokes = useRef<S[]>(initial), cur = useRef<S | null>(null), ch = useRef<any>(null), dirty = useRef(false);
  const [color, setColor] = useState("#3A2216"), [w, setW] = useState(3), [msg, setMsg] = useState("");
  const draw = () => { const c = cv.current; if (!c) return; const x = c.getContext("2d")!; x.fillStyle = "#fffdf8"; x.fillRect(0, 0, W, H); x.lineCap = "round"; x.lineJoin = "round";
    [...strokes.current, ...(cur.current ? [cur.current] : [])].forEach(s => { x.strokeStyle = s.c; x.lineWidth = s.w; x.beginPath(); s.p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (s.p.length === 1) x.lineTo(s.p[0][0] + .1, s.p[0][1]); x.stroke(); }); };
  const save = async () => { if (!dirty.current) return; dirty.current = false; const r = await saveWhiteboard(id, JSON.stringify(strokes.current)); setMsg(r.ok ? "Saved" : r.error ?? "Save failed"); if (!r.ok) dirty.current = true; };
  useEffect(() => { draw(); const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!); let dead = false;
    (async () => { await sb.realtime.setAuth(); if (dead) return; const c = sb.channel(`wb:${id}`, { config: { private: true } });
      c.on("broadcast", { event: "stroke" }, ({ payload }) => { if (!strokes.current.some(s => s.id === payload.id)) { strokes.current.push(payload); draw(); } });
      c.on("broadcast", { event: "clear" }, () => { strokes.current = []; draw(); }); c.subscribe(); ch.current = c; })();
    const t = setInterval(save, 8000); return () => { dead = true; clearInterval(t); if (ch.current) sb.removeChannel(ch.current); }; }, [id]); // eslint-disable-line
  const pt = (e: React.PointerEvent): [number, number] => { const r = cv.current!.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H)]; };
  return (<div><div className="mb-2 flex flex-wrap items-center gap-2">{["#3A2216", "#B9803F", "#7E8B6A", "#C0392B", "#2C5F8A"].map(c => <button key={c} aria-label={`Colour ${c}`} onClick={() => setColor(c)} className={`h-8 w-8 rounded-full border-2 ${color === c ? "border-coffee" : "border-white"}`} style={{ background: c }} />)}
    <input type="range" min={1} max={14} value={w} onChange={e => setW(+e.target.value)} aria-label="Brush size" />
    <button className="btn-ghost !min-h-0 py-2" onClick={save}>Save</button>
    <button className="btn-ghost !min-h-0 py-2" onClick={async () => { strokes.current = []; draw(); ch.current?.send({ type: "broadcast", event: "clear", payload: {} }); await clearWhiteboard(id); setMsg("Cleared"); }}>Clear</button><span className="text-xs text-mocha">{msg}</span></div>
    <canvas ref={cv} width={W} height={H} className="w-full rounded-3xl border border-beige bg-white shadow-lg" style={{ touchAction: "none" }}
      onPointerDown={e => { (e.target as Element).setPointerCapture(e.pointerId); cur.current = { id: crypto.randomUUID(), c: color, w, p: [pt(e)] }; draw(); }}
      onPointerMove={e => { if (cur.current && cur.current.p.length < 2000) { cur.current.p.push(pt(e)); draw(); } }}
      onPointerUp={() => { const s = cur.current; if (!s) return; cur.current = null; strokes.current.push(s); dirty.current = true; ch.current?.send({ type: "broadcast", event: "stroke", payload: s }); draw(); }} /></div>);
}
