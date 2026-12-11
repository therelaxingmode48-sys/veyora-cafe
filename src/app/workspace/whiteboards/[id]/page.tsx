import Link from "next/link"; import Shell from "@/components/Shell"; import Whiteboard from "@/components/Whiteboard"; import { loadItem } from "@/lib/workspace"; import { deleteItem } from "../../actions";
export default async function WB({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const { me, item } = await loadItem(id, "whiteboard");
  return (<Shell profile={me} active="Work"><header className="glass flex flex-wrap items-center justify-between gap-3 p-6"><div><Link href={item.room_id ? `/workspace?room=${item.room_id}` : "/workspace"} className="text-sm underline">← Workspace</Link><h1 className="h-display mt-1 text-3xl">{item.title}</h1>
    <p className="text-xs text-mocha">{item.room_id ? "Everyone in the room sees strokes live. " : ""}Autosaves every few seconds.</p></div><form action={deleteItem}><input type="hidden" name="id" value={id} /><button className="btn-ghost">Delete</button></form></header>
    <div className="mt-4"><Whiteboard id={id} initial={item.data.strokes ?? []} /></div></Shell>);
}
