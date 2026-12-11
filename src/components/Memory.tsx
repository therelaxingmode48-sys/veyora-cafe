"use client";
import { useEffect, useState } from "react";
const E = ["☕", "🍰", "🥐", "🍪", "🍩", "🧁", "🍵", "🥤"];
export default function Memory() {
  const [cards, setCards] = useState<string[]>([]), [open, setOpen] = useState<number[]>([]), [done, setDone] = useState<number[]>([]), [moves, setMoves] = useState(0);
  const reset = () => { setCards([...E, ...E].sort(() => Math.random() - 0.5)); setOpen([]); setDone([]); setMoves(0); }; useEffect(reset, []);
  const flip = (i: number) => { if (open.length === 2 || open.includes(i) || done.includes(i)) return; const o = [...open, i]; setOpen(o);
    if (o.length === 2) { setMoves(m => m + 1); if (cards[o[0]] === cards[o[1]]) { setDone(d => [...d, ...o]); setOpen([]); } else setTimeout(() => setOpen([]), 700); } };
  return (<div className="mx-auto max-w-sm"><div className="grid grid-cols-4 gap-2">{cards.map((c, i) => <button key={i} onClick={() => flip(i)} aria-label={open.includes(i) || done.includes(i) ? c : "Hidden card"} className={`glass aspect-square text-3xl transition ${open.includes(i) || done.includes(i) ? "bg-white" : "bg-latte"}`}>{open.includes(i) || done.includes(i) ? c : "?"}</button>)}</div>
    <p className="mt-4 text-center">{done.length === cards.length && cards.length ? `Done in ${moves} moves!` : `Moves: ${moves}`}</p><button onClick={reset} className="btn mx-auto mt-3 block">New game</button></div>);
}
