"use client";
import { Canvas, useFrame } from "@react-three/fiber"; import { Html } from "@react-three/drei"; import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation"; import * as THREE from "three"; import { usePresence, type P } from "./usePresence";
const W = 24, D = 16, SPOTS = [[20, 40], [50, 34], [80, 40], [30, 70], [70, 70]]; const Low = createContext(false);
const ENV: Record<string, { bg: string; floor: string; wall: string; amb: number }> = { cozy: { bg: "#FBF5EA", floor: "#E2C8A6", wall: "#F1E4D0", amb: 0.8 }, night: { bg: "#1d1a2b", floor: "#4a3b52", wall: "#2e2740", amb: 0.45 }, garden: { bg: "#e8f0dc", floor: "#b9cf9c", wall: "#dfe8cf", amb: 0.85 }, library: { bg: "#d9cdb8", floor: "#8b6a4a", wall: "#b9a98a", amb: 0.65 } };
const BODY: Record<string, [string, string]> = { latte: ["#D9B38C", "bear"], mocha: ["#9A6B47", "bear"], espresso: ["#5A3A28", "bear"], cat: ["#F3E3CF", "cat"], bunny: ["#FFFFFF", "bunny"], fox: ["#E58A45", "cat"], panda: ["#FFFFFF", "panda"] };
const wx = (x: number) => ((x - 50) / 100) * W, wz = (y: number) => ((y - 50) / 100) * D, px = (x: number) => (x / W) * 100 + 50, py = (z: number) => (z / D) * 100 + 50, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const S = ({ r, p, c }: { r: number; p: [number, number, number]; c: string }) => { const g = useContext(Low) ? 8 : 18; return <mesh position={p} castShadow><sphereGeometry args={[r, g, g]} /><meshLambertMaterial color={c} /></mesh>; };

function Avatar3D({ p, you, posRef, now }: { p: P; you?: boolean; posRef?: React.MutableRefObject<THREE.Vector3>; now: number }) {
  const g = useRef<THREE.Group>(null), init = useRef(false); const [base, kind] = BODY[p.avatar] ?? BODY.latte; const col = p.color || base; const tx = wx(p.x), tz = wz(p.y);
  useFrame((st) => { const o = g.current; if (!o) return; if (!init.current) { o.position.set(tx, 0, tz); init.current = true; }
    const dx = tx - o.position.x, dz = tz - o.position.z, d = Math.hypot(dx, dz); if (d > 0.05) { o.position.x += dx * 0.08; o.position.z += dz * 0.08; o.rotation.y = Math.atan2(dx, dz); }
    o.position.y = d > 0.1 ? Math.abs(Math.sin(st.clock.elapsedTime * 10)) * 0.15 : 0; posRef?.current.copy(o.position); });
  const dark = "#2B1B12", ear = kind === "panda" ? dark : col;
  return (<group ref={g}><S r={0.42} p={[0, 0.45, 0]} c={col} /><S r={0.4} p={[0, 1.05, 0]} c={col} />
    {(kind === "bear" || kind === "panda") && [-1, 1].map(s => <S key={s} r={0.14} p={[s * 0.28, 1.4, 0]} c={ear} />)}
    {kind === "cat" && [-1, 1].map(s => <mesh key={s} position={[s * 0.24, 1.5, 0]}><coneGeometry args={[0.15, 0.32, 4]} /><meshLambertMaterial color={col} /></mesh>)}
    {kind === "bunny" && [-1, 1].map(s => <mesh key={s} position={[s * 0.14, 1.65, 0]} scale={[0.5, 1.7, 0.5]}><sphereGeometry args={[0.15, 8, 8]} /><meshLambertMaterial color={col} /></mesh>)}
    {[-1, 1].map(s => <S key={s} r={0.05} p={[s * 0.14, 1.1, 0.34]} c={dark} />)}<S r={0.06} p={[0, 1.0, 0.39]} c="#3A2216" />
    {p.hat === "beanie" && <mesh position={[0, 1.38, 0]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.33, 12, 8]} /><meshLambertMaterial color="#B5473A" /></mesh>}
    {p.hat === "crown" && <mesh position={[0, 1.52, 0]}><cylinderGeometry args={[0.24, 0.3, 0.2, 6]} /><meshLambertMaterial color="#E8B73A" /></mesh>}
    {p.hat === "party" && <mesh position={[0, 1.65, 0]}><coneGeometry args={[0.2, 0.5, 8]} /><meshLambertMaterial color="#E86FA3" /></mesh>}
    {p.hat === "chef" && <mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.28, 0.24, 0.35, 10]} /><meshLambertMaterial color="#FFFFFF" /></mesh>}
    <Html position={[0, 2.2, 0]} center distanceFactor={9} zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}><div className="flex flex-col items-center gap-1">
      {p.emote && p.t && now - p.t < 4000 && <span className="rounded-2xl bg-white px-2 py-1 text-lg shadow">{p.emote}</span>}
      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium shadow ${you ? "bg-caramel text-cream" : "bg-white/90 text-coffee"}`}>{p.name}</span></div></Html></group>);
}
function Table({ x, z, name, go }: { x: number; z: number; name: string; go: () => void }) {
  const [h, setH] = useState(false); const low = useContext(Low); const seg = low ? 12 : 24;
  return (<group position={[x, 0, z]} scale={h ? 1.08 : 1} onClick={(e: any) => { e.stopPropagation(); go(); }} onPointerOver={() => { setH(true); document.body.style.cursor = "pointer"; }} onPointerOut={() => { setH(false); document.body.style.cursor = ""; }}>
    <mesh position={[0, 0.9, 0]} castShadow receiveShadow><cylinderGeometry args={[1.3, 1.3, 0.15, seg]} /><meshLambertMaterial color="#B9803F" /></mesh>
    <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.15, 0.25, 0.9, 8]} /><meshLambertMaterial color="#6B4129" /></mesh>
    {[0, 2.1, 4.2].map(a => <mesh key={a} position={[Math.cos(a) * 1.9, 0.35, Math.sin(a) * 1.9]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.7, 12]} /><meshLambertMaterial color="#6B4129" /></mesh>)}
    <mesh position={[0, 3.3, 0]}><sphereGeometry args={[0.28, 12, 12]} /><meshBasicMaterial color="#FFD27A" /></mesh><mesh position={[0, 4.6, 0]}><cylinderGeometry args={[0.02, 0.02, 2.6, 4]} /><meshBasicMaterial color="#3A2216" /></mesh>{!low && <pointLight position={[0, 3, 0]} intensity={14} distance={8} color="#FFC46B" />}
    <Html position={[0, 1.9, 0]} center distanceFactor={10} style={{ pointerEvents: "none" }}><div className="whitespace-nowrap rounded-full bg-coffee px-3 py-1 text-xs text-cream shadow-lg">{name}</div></Html></group>);
}
const Plant = ({ x, z }: { x: number; z: number }) => <group position={[x, 0, z]}><mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.3, 0.25, 0.5, 8]} /><meshLambertMaterial color="#8B5E3C" /></mesh><S r={0.55} p={[0, 1, 0]} c="#6E9A5A" /></group>;
function Rig({ posRef }: { posRef: React.MutableRefObject<THREE.Vector3> }) { const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => { const t = posRef.current; v.set(t.x * 0.6, 9, t.z * 0.6 + 10); camera.position.lerp(v, 0.05); camera.lookAt(t.x * 0.6, 0, t.z * 0.6); }); return null; }

export default function Cafe3D({ userId, name, avatar, band, rooms, color, hat, env, decor, custom, low: lowInit }: { userId: string; name: string; avatar: string; band: string; rooms: { slug: string; name: string }[]; color: string | null; hat: string; env: string; decor: string; custom: { bg: string; floor: string; wall: string; amb: number } | null; low: boolean }) {
  const router = useRouter(); const [low, setLow] = useState(lowInit), [me, setMe] = useState({ x: 50, y: 85 }), [mine, setMine] = useState<{ emote?: string; t?: number }>({}), [now, setNow] = useState(() => Date.now()), [leaving, setLeaving] = useState(false);
  const cur = useRef({ x: 50, y: 85 }), posRef = useRef(new THREE.Vector3(0, 0, wz(85))); const { others, status, track } = usePresence(userId, band, { name, avatar, color, hat }); const e = custom ?? ENV[env] ?? ENV.cozy;
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const move = (x: number, y: number) => { const n = { x: clamp(x, 6, 94), y: clamp(y, 24, 94) }; cur.current = n; setMe(n); track({ ...n, emote: undefined }); };
  const say = (em: string) => { const v = { emote: em, t: Date.now() }; setMine(v); setNow(v.t); track(v); };
  useEffect(() => { const k = (ev: KeyboardEvent) => { if ((ev.target as HTMLElement).closest("input,textarea,select")) return; const m: Record<string, [number, number]> = { ArrowLeft: [-4, 0], a: [-4, 0], ArrowRight: [4, 0], d: [4, 0], ArrowUp: [0, -4], w: [0, -4], ArrowDown: [0, 4], s: [0, 4] };
    const v = m[ev.key]; if (v) { ev.preventDefault(); move(cur.current.x + v[0], cur.current.y + v[1]); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  const enter = (slug: string) => { setLeaving(true); setTimeout(() => router.push(`/cafe/${slug}`), 450); };
  return (<section aria-label="3D cafe"><div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-mocha"><span>Tap the floor or use WASD / arrows. Tap a table to enter its room.</span><span>{status === "Live" ? `${Object.keys(others).length + 1} in the cafe` : status}</span></div>
    <div className="relative h-[68vh] min-h-[340px] overflow-hidden rounded-[2rem] border border-white/60 shadow-xl">
      <Canvas key={String(low)} shadows={!low} dpr={low ? 1 : [1, 2]} gl={{ antialias: !low, powerPreference: low ? "low-power" : "high-performance" }} camera={{ position: [0, 9, 14], fov: 45 }}><Low.Provider value={low}>
        <color attach="background" args={[e.bg]} /><fog attach="fog" args={[e.bg, 20, 44]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 1.5]}><circleGeometry args={[5.5, 40]} /><meshLambertMaterial color={env === "night" ? "#5a4a6a" : "#C98B6B"} /></mesh>
        {[-8, 8].map(x => <mesh key={x} position={[x, 3.2, -7.8]}><planeGeometry args={[3.2, 2.6]} /><meshBasicMaterial color={env === "night" ? "#7C8FD6" : "#FFF3D1"} /></mesh>)}<ambientLight intensity={e.amb} /><directionalLight position={[6, 12, 8]} intensity={1} castShadow={!low} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={(ev: any) => move(px(ev.point.x), py(ev.point.z))}><planeGeometry args={[W, D]} /><meshLambertMaterial color={e.floor} /></mesh>
        <mesh position={[0, 2.5, -D / 2]}><boxGeometry args={[W, 5, 0.3]} /><meshLambertMaterial color={e.wall} /></mesh>
        <group onClick={(ev: any) => { ev.stopPropagation(); say("☕"); }}><mesh position={[0, 0.6, -6.6]} castShadow><boxGeometry args={[10, 1.2, 1.2]} /><meshLambertMaterial color="#3A2216" /></mesh>
          <Html position={[0, 1.7, -6.6]} center distanceFactor={10} style={{ pointerEvents: "none" }}><div className="whitespace-nowrap rounded-full bg-white/90 px-3 py-1 text-xs">Coffee bar · tap for ☕</div></Html></group>
        {[[-10, -6], [10, -6], [-10, 6.5], [10, 6.5]].map(([x, z]) => <Plant key={`${x}${z}`} x={x} z={z} />)}
        {decor === "plants" && [[-6, 7], [6, 7], [-11, 0], [11, 0]].map(([x, z]) => <Plant key={`d${x}${z}`} x={x} z={z} />)}
        {decor === "lights" && Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[-10 + i * 1.8, 4.2 + Math.sin(i) * 0.2, -7.8]}><sphereGeometry args={[0.12, 8, 8]} /><meshBasicMaterial color="#FFD27A" /></mesh>)}
        {decor === "posters" && ["#B9803F", "#7E8B6A", "#C0392B"].map((c, i) => <mesh key={c} position={[-6 + i * 6, 3, -7.8]}><planeGeometry args={[2.4, 3]} /><meshLambertMaterial color={c} /></mesh>)}
        {rooms.slice(0, 5).map((r, i) => <Table key={r.slug} x={wx(SPOTS[i][0])} z={wz(SPOTS[i][1])} name={r.name} go={() => enter(r.slug)} />)}
        {Object.entries(others).slice(0, low ? 20 : 50).map(([k, p]) => <Avatar3D key={k} p={p} now={now} />)}
        <Avatar3D p={{ ...me, name, avatar, color, hat, ...mine }} you posRef={posRef} now={now} /><Rig posRef={posRef} /></Low.Provider></Canvas>
      <div className={`pointer-events-none absolute inset-0 bg-cream transition-opacity duration-500 ${leaving ? "opacity-100" : "opacity-0"}`} /></div>
    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">{["👋", "☕", "❤️", "😂", "🎉"].map(x => <button key={x} onClick={() => say(x)} aria-label={`Show ${x}`} className="glass h-11 w-11 text-xl transition hover:-translate-y-1">{x}</button>)}
      <button onClick={() => setLow(!low)} className="btn-ghost !min-h-0 py-2 text-xs" aria-pressed={low}>{low ? "Low-power mode: on" : "Low-power mode: off"}</button></div></section>);
}
