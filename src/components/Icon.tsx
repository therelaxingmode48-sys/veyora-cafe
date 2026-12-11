const P: Record<string, string> = { home: "M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10", cup: "M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M7 2v3M11 2v3", users: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0M17 11a2.5 2.5 0 1 0 0-5M18 14a5 5 0 0 1 3 6",
  door: "M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M4 21h16M14 12h.01", spark: "M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM19 3v4M17 5h4", board: "M4 4h16v16H4zM9 4v16M15 4v10", game: "M6 8h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5 2l-1-1H8l-1 1a3 3 0 0 1-5-2v-2a4 4 0 0 1 4-4zM8 11v3M6.5 12.5h3M16 12h.01M18 14h.01",
  bag: "M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2", gear: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4", shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", credit: "M3 7h18v10H3zM3 11h18", arrow: "M5 12h14M13 6l6 6-6 6", check: "M5 12l5 5 9-10" };
export default function Icon({ n, className = "h-5 w-5" }: { n: string; className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden><path d={P[n] ?? P.home} /></svg>;
}
