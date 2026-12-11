"use client";
import { useEffect, useState } from "react";
export function LocalTime({ iso }: { iso: string }) { const [t, setT] = useState(""); useEffect(() => setT(new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })), [iso]); return <>{t || "…"}</>; }
export function TzField() { const [v, setV] = useState("0"); useEffect(() => setV(String(new Date().getTimezoneOffset())), []); return <input type="hidden" name="tzoff" value={v} />; }
