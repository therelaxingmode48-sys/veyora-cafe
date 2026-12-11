"use client";
import { useState } from "react"; import { useRouter } from "next/navigation"; import { chessMove } from "@/app/fun/actions";
const G: Record<string, string> = { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙", k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
export default function ChessBoard({ id, fen, color, canMove }: { id: string; fen: string; color: "w" | "b"; canMove: boolean }) {
  const router = useRouter(); const [sel, setSel] = useState<string | null>(null), [msg, setMsg] = useState("");
  const rows = fen.split(" ")[0].split("/").map(r => [...r].flatMap(c => (/\d/.test(c) ? Array(+c).fill("") : [c]))); const idx = [0, 1, 2, 3, 4, 5, 6, 7]; const R = color === "w" ? idx : [...idx].reverse(), C = color === "w" ? idx : [...idx].reverse();
  async function click(sq: string, piece: string) { if (!canMove) return; const mine = piece && (piece === piece.toUpperCase() ? "w" : "b") === color;
    if (!sel) { if (mine) setSel(sq); return; } if (sq === sel) return setSel(null); if (mine) return setSel(sq);
    const r = await chessMove(id, sel, sq); setSel(null); setMsg(r.ok ? "" : r.error ?? "Move failed"); router.refresh(); }
  return (<div><div className="mx-auto grid w-full max-w-md grid-cols-8 overflow-hidden rounded-2xl border-4 border-mocha shadow-xl">{R.map(r => C.map(c => { const sq = "abcdefgh"[c] + (8 - r), p = rows[r][c];
    return <button key={sq} onClick={() => click(sq, p)} aria-label={`${sq} ${p || "empty"}`} className={`flex aspect-square items-center justify-center text-3xl sm:text-4xl ${(r + c) % 2 ? "bg-caramel/70" : "bg-latte"} ${sel === sq ? "ring-4 ring-inset ring-sage" : ""}`}>{p && <span className={p === p.toUpperCase() ? "text-white drop-shadow-[0_1px_1px_rgba(0,0,0,.8)]" : "text-coffee"}>{G[p]}</span>}</button>; }))}</div>
    {msg && <p role="alert" className="mt-2 text-center text-sm text-red-800">{msg}</p>}<p className="mt-2 text-center text-xs text-mocha">Tap a piece, then a square. Pawns promote to a queen.</p></div>);
}
