"use client";
import { useEffect } from "react"; import { useRouter } from "next/navigation"; import { createBrowserClient } from "@supabase/ssr";
export default function GameLive({ gameId }: { gameId: string }) {
  const router = useRouter();
  useEffect(() => { const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!); const r = () => router.refresh();
    const ch = sb.channel(`game-${gameId}`).on("postgres_changes", { event: "*", schema: "public", table: "games", filter: `id=eq.${gameId}` }, r)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "game_players", filter: `game_id=eq.${gameId}` }, r).on("postgres_changes", { event: "INSERT", schema: "public", table: "game_answers", filter: `game_id=eq.${gameId}` }, r).subscribe();
    return () => { sb.removeChannel(ch); }; }, [gameId, router]);
  return null;
}
