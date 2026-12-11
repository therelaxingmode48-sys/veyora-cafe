import Link from "next/link"; import AuthFrame from "@/components/AuthFrame"; import { signUp } from "../actions";
const AV = ["latte","mocha","espresso","cat","bunny","fox","panda"];
export default async function Signup({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const q = await searchParams;
  return (<AuthFrame><form action={signUp} className="space-y-4"><p className="eyebrow">Veyora Cafe</p>
    <h1 className="h-display text-4xl">Join Veyora Cafe</h1>
    {q.error && <p role="alert" className="text-red-700">{q.error}</p>}
    <input className="input" name="username" placeholder="Username" required pattern="[a-zA-Z0-9_]{3,20}" />
    <input className="input" name="display_name" placeholder="Display name" maxLength={40} />
    <input className="input" name="email" type="email" placeholder="Email" required />
    <input className="input" name="password" type="password" placeholder="Password (8+ chars)" minLength={8} required />
    <label className="block text-sm">Birth date (private, used for age-appropriate access; 13+ only)
      <input className="input mt-1" name="birth_date" type="date" required /></label>
    <fieldset><legend className="mb-2 text-sm">Pick an avatar</legend><div className="flex flex-wrap gap-3">
      {AV.map((a, i) => <label key={a}><input type="radio" name="avatar_id" value={a} defaultChecked={i === 0} className="peer sr-only" />
        <img src={`/avatars/${a}.svg`} alt={a} className="h-16 w-16 rounded-full border-4 border-transparent peer-checked:border-caramel" /></label>)}</div></fieldset>
    <button className="btn w-full">Create account</button><p>Have an account? <Link className="underline" href="/login">Log in</Link></p></form></AuthFrame>);
}
