import Link from "next/link"; import Shell from "@/components/Shell"; import Pending from "@/components/Pending"; import { loadItem } from "@/lib/workspace"; import { AGENTS } from "@/lib/ai/agents"; import { saveDoc, docAI, deleteItem } from "../../actions";
export const maxDuration = 60;
export default async function Doc({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; notice?: string }> }) {
  const { id } = await params; const q = await searchParams; const { me, item } = await loadItem(id, "doc");
  return (<Shell profile={me} active="Work"><header className="glass flex flex-wrap items-center justify-between gap-3 p-6"><div><Link href={item.room_id ? `/workspace?room=${item.room_id}` : "/workspace"} className="text-sm underline">← Workspace</Link><h1 className="h-display mt-1 text-3xl">{item.title}</h1></div>
    <form action={deleteItem}><input type="hidden" name="id" value={id} /><button className="btn-ghost">Delete</button></form></header>
    {q.error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{q.error}</p>}{q.notice && <p className="mt-3 rounded-2xl bg-sage/20 p-3 text-sm">{q.notice}</p>}
    <form action={saveDoc} className="glass mt-4 p-4"><input type="hidden" name="id" value={id} /><input type="hidden" name="version" value={item.version} /><textarea name="text" defaultValue={item.data.text ?? ""} rows={18} className="input font-mono text-sm" maxLength={100000} /><button className="btn mt-3">Save</button>
      {item.room_id && <p className="mt-2 text-xs text-mocha">Shared with the room. If two people save at once, the second save is rejected so nothing is silently lost.</p>}</form>
    <form action={docAI} className="glass mt-4 space-y-2 p-4"><h2 className="h-display text-xl">Ask an AI agent</h2><p className="text-xs text-mocha">The agent reads this doc (saved version) and adds its suggestion at the end. It cannot change anything else.</p><input type="hidden" name="id" value={id} />
      <select name="agent" className="input" defaultValue="writing">{AGENTS.map(a => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}</select><input name="instruction" className="input" maxLength={500} required placeholder="e.g. Tighten this and fix the tone" /><Pending label="Ask" busy="Thinking…" /></form></Shell>);
}
