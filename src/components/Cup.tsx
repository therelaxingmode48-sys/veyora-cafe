export default function Cup() {
  return (<svg viewBox="0 0 320 300" className="w-full max-w-sm" aria-hidden>
    {[110, 150, 190].map((x, i) => <path key={x} d={`M${x} 70 q-14 -22 0 -44 q14 -22 0 -44`} transform="translate(0 40)" fill="none" stroke="#B9803F" strokeWidth="5" strokeLinecap="round" className="animate-steam" style={{ animationDelay: `${i * 0.9}s` }} />)}
    <ellipse cx="160" cy="268" rx="130" ry="22" fill="#E5D2B8" /><ellipse cx="160" cy="262" rx="105" ry="16" fill="#F1E4D0" />
    <path d="M70 130h180v50a90 90 0 0 1-180 0z" fill="#3A2216" /><path d="M250 148h22a30 30 0 0 1 0 60h-30" fill="none" stroke="#3A2216" strokeWidth="14" strokeLinecap="round" />
    <ellipse cx="160" cy="130" rx="90" ry="16" fill="#6B4129" /><ellipse cx="160" cy="132" rx="72" ry="10" fill="#B9803F" />
    <path d="M140 132q20 -8 40 0q-20 8 -40 0" fill="#F1E4D0" /></svg>);
}
