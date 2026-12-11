import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import { addPlanner, togglePlanner, deletePlanner } from "../actions";
export default async function Planner() {
  const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const { data: rows } = await sb.from("planner_items").select("id,title,due,done").order("done").order("due", { ascending: true, nullsFirst: false }); const today = new Date().toISOString().slice(0, 10);
  return (<Shell profile={me} active="Work"><header className="glass p-6 sm:p-8"><Link href="/workspace" className="text-sm underline">← Workspace</Link><h1 className="h-display mt-2 text-4xl">Personal planner</h1></header>
    <form action={addPlanner} className="glass mt-4 flex flex-wrap gap-2 p-4"><input className="input min-w-0 flex-1" name="title" placeholder="What needs doing?" maxLength={120} required /><input className="input !w-auto" type="date" name="due" /><button className="btn">Add</button></form>
    <ul className="mt-4 space-y-2">{rows?.map(r => <li key={r.id} className="glass flex items-center gap-3 p-4"><form action={togglePlanner}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="done" value={String(r.done)} /><button aria-label="Toggle done" className={`h-6 w-6 rounded-full border-2 ${r.done ? "border-sage bg-sage" : "border-caramel"}`} /></form>
      <span className={`min-w-0 flex-1 truncate ${r.done ? "line-through opacity-50" : ""}`}>{r.title}</span>{r.due && <span className={`text-xs ${!r.done && r.due < today ? "font-medium text-red-700" : "opacity-60"}`}>{r.due}</span>}
      <form action={deletePlanner}><input type="hidden" name="id" value={r.id} /><button className="text-xs underline">Delete</button></form></li>)}{!rows?.length && <li className="glass p-8 text-center text-mocha">Nothing planned yet.</li>}</ul></Shell>);
}
