"use client";
import { useEffect } from "react"; import { useRouter } from "next/navigation"; import { advanceTask } from "@/app/agents/actions";
export default function AutoRun({ taskId }: { taskId: string }) {
  const router = useRouter();
  useEffect(() => { let stop = false; (async () => { while (!stop) { const r = await advanceTask(taskId); router.refresh(); if (r.status !== "running") break; await new Promise(x => setTimeout(x, 400)); } })(); return () => { stop = true; }; }, [taskId, router]);
  return <p className="glass animate-pulse p-4 text-center text-sm">The agents are working, one step at a time. Keep this page open until it finishes.</p>;
}
