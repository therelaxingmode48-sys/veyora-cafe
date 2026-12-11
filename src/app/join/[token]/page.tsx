import Link from "next/link"; import { createClient } from "@/lib/supabase/server"; import { joinRoom } from "@/app/actions";
export default async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser();
  return (<main className="mx-auto grid min-h-screen max-w-md place-items-center p-5"><div className="glass w-full p-8 text-center"><p className="eyebrow">Private room</p><h1 className="h-display mt-2 text-3xl">You are invited</h1>
    {user ? <form action={joinRoom} className="mt-6"><input type="hidden" name="token" value={token} /><button className="btn w-full">Join room</button></form>
      : <><p className="mt-3 text-mocha">Log in or create an account, then open this link again.</p><div className="mt-6 flex justify-center gap-2"><Link href="/login" className="btn">Log in</Link><Link href="/signup" className="btn-ghost">Sign up</Link></div></>}</div></main>);
}
