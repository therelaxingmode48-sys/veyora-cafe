"use client";
import { useState } from "react"; import { useRouter } from "next/navigation"; import { createBrowserClient } from "@supabase/ssr"; import { registerFile } from "@/app/workspace/actions";
const MIME: Record<string, string> = { pdf: "application/pdf", txt: "text/plain", md: "text/markdown", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
export default function FileUploader({ userId, room }: { userId: string; room: string | null }) {
  const router = useRouter(); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function pick(e: React.ChangeEvent<HTMLInputElement>) { const f = e.target.files?.[0]; if (!f) return; const ext = f.name.split(".").pop()?.toLowerCase() ?? "", mime = MIME[ext];
    if (!mime) return setMsg("Allowed: pdf, txt, md, png, jpg, webp, docx"); if (f.size > 10 * 1024 * 1024) return setMsg("Max 10 MB"); setBusy(true); setMsg("Uploading…");
    const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!); const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const up = await sb.storage.from("files").upload(path, f, { contentType: mime }); if (up.error) { setBusy(false); return setMsg(up.error.message); }
    const r = await registerFile({ path, name: f.name, mime, size: f.size, room }); setBusy(false); setMsg(r.error ?? "Uploaded"); e.target.value = ""; router.refresh(); }
  return (<div className="glass p-5"><label className="btn cursor-pointer">{busy ? "Uploading…" : "Upload a file"}<input type="file" className="sr-only" onChange={pick} disabled={busy} /></label><span className="ml-3 text-sm">{msg}</span><p className="mt-2 text-xs text-mocha">PDF, TXT, MD, PNG, JPG, WEBP, DOCX · up to 10 MB</p></div>);
}
