import Link from "next/link"; import AuthFrame from "@/components/AuthFrame"; import { signIn } from "../actions";
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const q = await searchParams;
  return (<AuthFrame><form action={signIn} className="space-y-4"><p className="eyebrow">Veyora Cafe</p>
    <h1 className="h-display text-4xl">Welcome back</h1>
    {q.error && <p role="alert" className="text-red-700">{q.error}</p>}{q.notice && <p>{q.notice}</p>}
    <input className="input" name="email" type="email" placeholder="Email" required autoComplete="email" />
    <input className="input" name="password" type="password" placeholder="Password" required autoComplete="current-password" />
    <button className="btn w-full">Log in</button><p>New here? <Link className="underline" href="/signup">Sign up</Link></p></form></AuthFrame>);
}
