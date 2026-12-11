import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import { signOut } from "../actions"; import { LocalTime } from "@/components/Local";
export default async function Banned() {
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login"); const { data: until } = await sb.rpc("my_ban"); if (!until) redirect("/dashboard");
  return (<main className="mx-auto grid min-h-screen max-w-md place-items-center p-5"><div className="glass w-full p-8 text-center"><p className="eyebrow">Account restricted</p><h1 className="h-display mt-2 text-3xl">You cannot use Veyora Cafe right now</h1>
    <p className="mt-3 text-mocha">Your account is restricted until <b><LocalTime iso={String(until)} /></b>. If you think this is a mistake, contact support.</p><form action={signOut} className="mt-6"><button className="btn">Log out</button></form></div></main>);
}
