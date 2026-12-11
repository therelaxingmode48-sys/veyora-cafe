import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import Memory from "@/components/Memory";
export default async function MemoryPage() {
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  return (<Shell profile={me} active="Fun"><header className="glass p-6 sm:p-8"><Link href="/fun" className="text-sm underline">← Fun</Link><h1 className="h-display mt-2 text-4xl">Memory match</h1><p className="text-sm text-mocha">Solo and just for fun. Nothing is saved.</p></header><div className="mt-6"><Memory /></div></Shell>);
}
