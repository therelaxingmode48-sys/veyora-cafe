const A = ({ id, x, y, name, you }: { id: string; x: number; y: number; name: string; you?: boolean }) => (<div className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center animate-float" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${x / 20}s` }}>
  <img src={`/avatars/${id}.svg`} alt="" className="h-12 w-12 drop-shadow-[0_6px_6px_rgba(58,34,22,.25)] sm:h-16 sm:w-16" /><span className={`-mt-0.5 rounded-full px-2.5 py-0.5 text-[10px] font-medium shadow sm:text-xs ${you ? "bg-caramel text-cream" : "bg-white/85 text-coffee"}`}>{name}</span></div>);
const T = ({ x, y, n }: { x: number; y: number; n: string }) => (<div className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${x}%`, top: `${y}%` }}><span className="relative h-12 w-12 rounded-full border-4 border-[#8F5A28] bg-[#C58B4A] shadow-xl sm:h-20 sm:w-20"><i className="absolute left-2 top-3 h-2.5 w-2.5 rounded-full bg-cream sm:h-4 sm:w-4" /><i className="absolute bottom-3 right-3 h-2 w-3 rounded-sm bg-cream/90 sm:h-3 sm:w-5" /></span>
  <span className="mt-1 rounded-full bg-coffee px-2.5 py-0.5 text-[10px] text-cream sm:text-xs">{n}</span></div>);
export default function FloorPreview() {
  return (<div className="floor relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-white/70 shadow-lift sm:aspect-[16/10]" aria-hidden>
    <div className="absolute inset-x-0 top-0 flex h-[17%] items-center justify-center bg-coffee text-[10px] tracking-[.35em] text-cream/80 sm:text-xs">COFFEE BAR</div>
    {[22, 50, 78].map(x => <i key={x} className="absolute top-[17%] h-3 w-3 rounded-full bg-[#FFD27A] shadow-[0_0_24px_10px_rgba(255,200,110,.6)]" style={{ left: `${x}%` }} />)}
    <div className="absolute left-1/2 top-[58%] h-[38%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-[40%] border-4 border-[#B9803F]/40 bg-[#C98B6B]/35" />
    <T x={20} y={42} n="Main Lounge" /><T x={50} y={38} n="Study Hall" /><T x={80} y={42} n="Music Corner" />
    <A id="cat" x={30} y={74} name="mika" /><A id="panda" x={66} y={80} name="leo" /><A id="fox" x={84} y={72} name="sora" /><A id="latte" x={48} y={90} name="you" you /></div>);
}
