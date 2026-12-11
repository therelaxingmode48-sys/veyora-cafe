"use client";
import dynamic from "next/dynamic"; import { useEffect, useState } from "react"; import CafeWorld from "./CafeWorld"; import { setUiMode } from "@/app/actions";
const Cafe3D = dynamic(() => import("./Cafe3D"), { ssr: false, loading: () => <p className="glass p-8 text-center">Loading the 3D cafe…</p> });
type Room = { slug: string; name: string };
export default function CafeExperience(p: { userId: string; name: string; avatar: string; band: string; rooms: Room[]; mode: string; low: boolean; color: string | null; hat: string; env: string; decor: string; custom: { bg: string; floor: string; wall: string; amb: number } | null }) {
  const [mode, setMode] = useState(p.mode === "3d" ? "3d" : "2d"), [webgl, setWebgl] = useState(true);
  useEffect(() => { try { const c = document.createElement("canvas"); setWebgl(!!(c.getContext("webgl2") || c.getContext("webgl"))); } catch { setWebgl(false); } }, []);
  const m = webgl ? mode : "2d"; const pick = (x: string) => { setMode(x); setUiMode(x); };
  return (<div><div className="mb-3 flex items-center gap-2" role="group" aria-label="View"><button onClick={() => pick("2d")} aria-pressed={m === "2d"} className={m === "2d" ? "btn !min-h-0 py-2" : "btn-ghost !min-h-0 py-2"}>2D map</button>
    <button onClick={() => pick("3d")} disabled={!webgl} aria-pressed={m === "3d"} className={m === "3d" ? "btn !min-h-0 py-2" : "btn-ghost !min-h-0 py-2 disabled:opacity-40"}>3D cafe</button>
    {!webgl && <span className="text-xs text-mocha">3D is not supported on this device, using the 2D map.</span>}</div>
    {m === "3d" ? <Cafe3D {...p} /> : <CafeWorld userId={p.userId} name={p.name} avatar={p.avatar} band={p.band} rooms={p.rooms} />}</div>);
}
