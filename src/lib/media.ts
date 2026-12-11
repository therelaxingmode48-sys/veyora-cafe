// Only these hosts and ID shapes are accepted; the embed URL is rebuilt from the ID, never taken from user input.
export function parseMedia(u: string): { kind: string; path: string } | null {
  try { const x = new URL(u); const h = x.hostname.replace(/^www\./, "");
    if (h === "youtu.be") { const id = x.pathname.slice(1); return /^[\w-]{11}$/.test(id) ? { kind: "youtube", path: id } : null; }
    if (h === "youtube.com" || h === "m.youtube.com") { const id = x.searchParams.get("v") ?? ""; return /^[\w-]{11}$/.test(id) ? { kind: "youtube", path: id } : null; }
    if (h === "open.spotify.com") { const m = x.pathname.match(/^\/(?:intl-[a-z]+\/)?(track|album|playlist|episode|show)\/([A-Za-z0-9]{22})/); return m ? { kind: "spotify", path: `${m[1]}/${m[2]}` } : null; }
  } catch {} return null;
}
