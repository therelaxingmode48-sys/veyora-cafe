"use client";
import { useEffect } from "react"; import { useRouter } from "next/navigation"; import { createBrowserClient } from "@supabase/ssr";
export default function Live({ roomId, table = "messages" }: { roomId: string; table?: string }) {
  const router = useRouter();
  useEffect(() => {
    const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const ch = sb.channel(`${table}-${roomId}`).on("postgres_changes", { event: "INSERT", schema: "public", table, filter: `room_id=eq.${roomId}` }, () => router.refresh()).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [roomId, table, router]);
  return null;
}
