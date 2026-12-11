import Link from "next/link"; import { redirect, notFound } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import AutoRun from "@/components/AutoRun"; import { agentOf } from "@/lib/ai/agents"; import { approveTask, cancelTask } from "../../actions";
export const maxDuration = 60;
export default async function Task({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: t } = await sb.from("agent_tasks").select("id,objective,status,result").eq("id", id).single(); if (!t) notFound();
  const { data: steps } = await sb.from("agent_task_steps").select("id,position,agent_id,instruction,status,output").eq("task_id", id).order("position");
  const { data: logs } = await sb.from("agent_task_logs").select("id,level,message,created_at").eq("task_id", id).order("created_at");
  const F = ({ act, label, cls }: { act: typeof approveTask; label: string; cls: string }) => <form action={act}><input type="hidden" name="id" value={id} /><button className={cls}>{label}</button></form>;
  return (<Shell profile={me} active="AI"><header className="glass p-6"><Link href="/agents/tasks" className="text-sm underline">← Tasks</Link><p className="eyebrow mt-3">{t.status.replace("_", " ")}</p><h1 className="h-display mt-1 text-3xl">{t.objective}</h1>
    {t.status === "awaiting_approval" && <div className="mt-4"><p className="mb-3 text-sm text-mocha">Review the plan below. Nothing runs until you approve.</p><div className="flex gap-2"><F act={approveTask} label="Approve and run" cls="btn" /><F act={cancelTask} label="Cancel" cls="btn-ghost" /></div></div>}
    {t.status === "running" && <div className="mt-4"><F act={cancelTask} label="Stop" cls="btn-ghost" /></div>}</header>
    {t.status === "running" && <div className="mt-4"><AutoRun taskId={id} /></div>}
    <ol className="mt-4 space-y-3">{steps?.map(s => { const a = agentOf(s.agent_id); return <li key={s.id} className="glass p-4"><p className="text-sm"><b>{s.position + 1}. {a.emoji} {a.name}</b> <span className="float-right rounded-full bg-latte px-2 text-xs">{s.status}</span></p><p className="mt-1 text-sm text-mocha">{s.instruction}</p>
      {s.output && <details className="mt-2"><summary className="cursor-pointer text-sm underline">View result</summary><p className="mt-2 whitespace-pre-wrap text-sm">{s.output}</p></details>}</li>; })}</ol>
    {t.result && <section className="glass mt-4 p-6"><div className="flex items-center justify-between gap-3"><h2 className="h-display text-2xl">Final result</h2><a className="btn-ghost" href={`/agents/tasks/${id}/download`}>Download .md</a></div><p className="mt-3 whitespace-pre-wrap">{t.result}</p></section>}
    <details className="glass mt-4 p-4"><summary className="cursor-pointer text-sm">Task log</summary><ul className="mt-2 space-y-1 text-xs">{logs?.map(l => <li key={l.id} className={l.level === "error" ? "text-red-800" : ""}>{new Date(l.created_at).toLocaleTimeString()} · {l.message}</li>)}</ul></details></Shell>);
}
