import Link from "next/link"; import Cup from "./Cup";
export default function AuthFrame({ children }: { children: React.ReactNode }) {
  return (<main className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 p-5 lg:grid-cols-2">
    <section className="relative hidden flex-col items-start gap-6 lg:flex"><Link href="/" className="h-display text-3xl">Veyora <span className="text-caramel">Cafe</span></Link>
      <h2 className="h-display text-6xl leading-[1.02]">Your table<br /><span className="text-shine animate-shimmer italic">is waiting.</span></h2><p className="max-w-sm text-lg text-mocha">Pull up a chair, meet people, build things together.</p>
      <div className="relative mt-4 w-full max-w-sm"><div className="absolute inset-6 rounded-full bg-caramel/25 blur-3xl" /><div className="relative animate-float"><Cup /></div>
        <img src="/avatars/bunny.svg" alt="" className="absolute -left-6 top-4 h-16 w-16 animate-float" style={{ animationDelay: "1s" }} /><img src="/avatars/fox.svg" alt="" className="absolute -right-4 top-20 h-16 w-16 animate-float" style={{ animationDelay: "2s" }} /><img src="/avatars/panda.svg" alt="" className="absolute bottom-2 left-4 h-14 w-14 animate-float" style={{ animationDelay: "3s" }} /></div></section>
    <div className="glass animate-rise p-7 shadow-lift sm:p-10">{children}</div></main>);
}
