import Link from "next/link"; import { redirect } from "next/navigation"; import { createClient } from "@/lib/supabase/server"; import Shell from "@/components/Shell"; import FileUploader from "@/components/FileUploader"; import { deleteFile } from "../actions";
export default async function Files({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const { room } = await searchParams; const sb = await createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) redirect("/login");
  const { data: me } = await sb.from("profiles").select("display_name,username,avatar_id").eq("id", user.id).single(); if (!me) redirect("/login");
  const q = sb.from("files").select("id,name,size,mime,created_at").order("created_at", { ascending: false }); const { data: files } = room ? await q.eq("room_id", room) : await q.is("room_id", null).eq("user_id", user.id);
  return (<Shell profile={me} active="Work"><header className="glass p-6 sm:p-8"><Link href={room ? `/workspace?room=${room}` : "/workspace"} className="text-sm underline">← Workspace</Link><h1 className="h-display mt-2 text-4xl">{room ? "Room files" : "My files"}</h1></header>
    <div className="mt-4"><FileUploader userId={user.id} room={room ?? null} /></div>
    <ul className="mt-4 space-y-2">{files?.map(f => <li key={f.id} className="glass flex items-center gap-3 p-4"><span className="min-w-0 flex-1 truncate">{f.name} <span className="text-xs opacity-50">{(f.size / 1024).toFixed(0)} KB</span></span>
      <a className="btn-ghost !min-h-0 py-2" href={`/workspace/files/${f.id}/download`}>Download</a><form action={deleteFile}><input type="hidden" name="id" value={f.id} /><button className="text-xs underline">Delete</button></form></li>)}{!files?.length && <li className="glass p-8 text-center text-mocha">No files yet.</li>}</ul></Shell>);
}
