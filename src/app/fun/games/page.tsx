import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import Pending from "@/components/Pending"; import { createGame, joinGame } from "../actions";
export const maxDuration = 60;
export default async function Games({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: open } = await sb.from("games").select("id,kind,code,state,created_at").eq("status", "lobby").order("created_at", { ascending: false }).limit(10);
  return (<Shell profile={me} active="Fun"><header className="glass p-6 sm:p-8"><Link href="/fun" className="text-sm underline">← Fun</Link><h1 className="h-display mt-2 text-4xl">Games</h1></header>
    {error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <div className="mt-4 grid gap-4 md:grid-cols-2"><form action={createGame} className="glass space-y-3 p-5"><input type="hidden" name="kind" value="quiz" /><h2 className="h-display text-2xl">Host a quiz</h2><p className="text-xs text-mocha">Leave the topic empty for built-in general knowledge. A topic makes the AI write 5 questions (uses your AI quota; AI can make mistakes).</p>
        <input name="topic" className="input" maxLength={80} placeholder="Topic (optional), e.g. space" /><Pending label="Create quiz" busy="Creating…" /></form>
      <form action={createGame} className="glass space-y-3 p-5"><input type="hidden" name="kind" value="chess" /><h2 className="h-display text-2xl">Play chess</h2><p className="text-xs text-mocha">You play white. A friend joins with the code or from the open list.</p><button className="btn">Create chess game</button></form></div>
    <form action={joinGame} className="glass mt-4 flex gap-2 p-4"><input name="code" className="input uppercase" maxLength={6} placeholder="Join with a 6-letter code" required /><button className="btn">Join</button></form>
    <h2 className="h-display mt-8 text-2xl">Open lobbies</h2><ul className="mt-3 space-y-2">{open?.map(g => <li key={g.id} className="glass flex items-center gap-3 p-4"><span className="flex-1">{g.kind === "chess" ? "♟ Chess" : `❓ ${g.state.title}`}</span><code className="text-xs">{g.code}</code>
      <form action={joinGame}><input type="hidden" name="code" value={g.code} /><button className="btn !min-h-0 py-2">Join</button></form></li>)}{!open?.length && <li className="glass p-6 text-center text-mocha">No open games. Start one!</li>}</ul></Shell>);
}
