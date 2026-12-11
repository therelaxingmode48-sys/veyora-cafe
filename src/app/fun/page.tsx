import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell";
const C: [string, string, string][] = [["Quiz and chess", "Multiplayer games with a join code", "/fun/games"], ["Events", "Meetups, study sessions, competitions", "/fun/events"], ["Gifts", "Send a small treat to a friend", "/fun/gifts"], ["Memory match", "A quick solo game", "/fun/memory"]];
export default async function Fun() {
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login"); const { data: lb } = await sb.rpc("weekly_leaderboard");
  return (<Shell profile={me} active="Fun"><header className="glass p-6 sm:p-8"><p className="eyebrow">Entertainment</p><h1 className="h-display mt-2 text-4xl">Play and hang out</h1></header>
    <section className="mt-4 grid gap-4 sm:grid-cols-2">{C.map(([t, d, h]) => <Link key={t} href={h} className="glass p-6 transition hover:-translate-y-1 hover:bg-white/80"><h3 className="h-display text-2xl">{t}</h3><p className="mt-1 text-sm text-mocha">{d}</p></Link>)}</section>
    <section className="glass mt-4 p-6"><h2 className="h-display text-2xl">Weekly quiz leaderboard</h2><p className="text-xs text-mocha">Correct quiz answers in the last 7 days, your age group only.</p>
      <ol className="mt-3 space-y-2">{(lb as { username: string; avatar_id: string | null; points: number }[] | null)?.map((r, i) => <li key={r.username} className="flex items-center gap-3"><span className="w-5 text-sm opacity-60">{i + 1}</span><img src={`/avatars/${r.avatar_id ?? "latte"}.svg`} alt="" className="h-8 w-8" /><span className="flex-1">@{r.username}</span><b>{r.points}</b></li>)}
        {!lb?.length && <li className="text-sm text-mocha">No scores yet. Play a quiz!</li>}</ol></section></Shell>);
}
