import Link from "next/link"; import { redirect, notFound } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import GameLive from "@/components/GameLive"; import ChessBoard from "@/components/ChessBoard";
import { quizStart, quizReveal, quizNext, quizAnswer, chessResign } from "../../actions";
const H = ({ id }: { id: string }) => <input type="hidden" name="id" value={id} />;
export default async function Game({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: g } = await sb.from("games").select("id,kind,host_id,code,status,state").eq("id", id).single(); if (!g) notFound();
  const { data: pl } = await sb.from("game_players").select("user_id,role,profiles(username,avatar_id)").eq("game_id", id); const { data: ans } = await sb.from("game_answers").select("user_id,q,choice,correct").eq("game_id", id);
  const name = (uid: string) => (pl?.find(p => p.user_id === uid)?.profiles as unknown as { username: string } | null)?.username ?? "player"; const mine = pl?.find(p => p.user_id === user.id); const st = g.state; const host = g.host_id === user.id;
  const Head = <header className="glass p-6"><Link href="/fun/games" className="text-sm underline">← Games</Link><h1 className="h-display mt-1 text-3xl">{g.kind === "chess" ? "♟ Chess" : `❓ ${st.title}`}</h1><p className="text-sm text-mocha">Code <b>{g.code}</b> · {g.status}{st.source === "ai" ? " · AI-written, may contain mistakes" : ""}</p></header>;
  if (g.kind === "chess") { const white = pl?.find(p => p.role === "white"), black = pl?.find(p => p.role === "black"); const color = mine?.role === "black" ? "b" : "w"; const myTurn = !!mine && g.status === "playing" && st.turn === (mine.role === "white" ? "w" : "b");
    const res = st.result ? (st.result.winner === "draw" ? `Draw (${st.result.reason})` : `${st.result.winner === "w" ? name(white!.user_id) : name(black!.user_id)} wins by ${st.result.reason}`) : null;
    return (<Shell profile={me} active="Fun"><GameLive gameId={id} />{Head}<p className="mt-4 text-center">⚪ {white ? name(white.user_id) : "—"} vs ⚫ {black ? name(black.user_id) : "waiting for opponent…"}</p>
      <p className="mt-1 text-center text-sm font-medium">{res ?? (g.status === "lobby" ? "Share the code to start" : myTurn ? "Your move" : mine ? "Opponent's move" : "Spectating")}</p><div className="mt-3"><ChessBoard id={id} fen={st.fen} color={color} canMove={myTurn} /></div>
      {mine && g.status === "playing" && <form action={chessResign} className="mt-4 text-center"><H id={id} /><button className="btn-ghost">Resign</button></form>}</Shell>); }
  const score = new Map<string, number>(); pl?.forEach(p => score.set(p.user_id, 0)); ans?.forEach(a => a.correct && score.set(a.user_id, (score.get(a.user_id) ?? 0) + 1)); const board = [...score.entries()].sort((a, b) => b[1] - a[1]);
  const q = st.questions?.[st.idx]; const my = ans?.find(a => a.user_id === user.id && a.q === st.idx); const answered = ans?.filter(a => a.q === st.idx).length ?? 0; const names = (c: boolean) => ans?.filter(a => a.q === st.idx && a.correct === c).map(a => name(a.user_id)).join(", ");
  return (<Shell profile={me} active="Fun"><GameLive gameId={id} />{Head}
    {st.phase === "lobby" && <section className="glass mt-4 p-6"><h2 className="h-display text-2xl">Lobby · {pl?.length} player{pl?.length === 1 ? "" : "s"}</h2><p className="mt-1 text-sm text-mocha">{pl?.map(p => name(p.user_id)).join(", ")}</p>{!mine && <p className="mt-2 text-sm">Join from the Games page with code {g.code}.</p>}
      {host && <form action={quizStart} className="mt-4"><H id={id} /><button className="btn">Start quiz</button></form>}</section>}
    {q && st.phase !== "done" && <section className="glass mt-4 p-6"><p className="eyebrow">Question {st.idx + 1} of {st.questions.length}</p><h2 className="h-display mt-2 text-2xl">{q.q}</h2>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">{q.options.map((o: string, i: number) => { const right = st.phase === "reveal" && st.correct === i, picked = my?.choice === i;
        return st.phase === "question" && mine && !my ? <form key={i} action={quizAnswer}><H id={id} /><input type="hidden" name="choice" value={i} /><button className="btn-ghost w-full !justify-start text-left">{o}</button></form>
          : <div key={i} className={`rounded-full border px-5 py-3 ${right ? "border-sage bg-sage/30" : picked ? "border-caramel bg-latte" : "border-beige opacity-70"}`}>{o}{picked ? " ← you" : ""}</div>; })}</div>
      <p className="mt-3 text-sm text-mocha">{answered} of {pl?.length} answered{my && st.phase === "question" ? " · your answer is locked in" : ""}</p>
      {st.phase === "reveal" && <p className="mt-2 text-sm">Correct: {names(true) || "nobody"}</p>}
      {host && <form action={st.phase === "question" ? quizReveal : quizNext} className="mt-4"><H id={id} /><button className="btn">{st.phase === "question" ? "Reveal answer" : st.idx + 1 >= st.questions.length ? "Finish" : "Next question"}</button></form>}</section>}
    {st.phase !== "lobby" && <section className="glass mt-4 p-6"><h2 className="h-display text-2xl">{st.phase === "done" ? "Final scores" : "Scores"}</h2><ol className="mt-3 space-y-1">{board.map(([u, n], i) => <li key={u} className="flex"><span className="w-6 opacity-60">{i + 1}</span><span className="flex-1">{name(u)}</span><b>{n}</b></li>)}</ol></section>}</Shell>);
}
