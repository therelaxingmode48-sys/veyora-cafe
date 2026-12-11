"use client";
import { useFormStatus } from "react-dom";
export default function Pending({ label, busy = "Working…", className = "btn" }: { label: string; busy?: string; className?: string }) {
  const { pending } = useFormStatus(); return <button disabled={pending} className={`${className} disabled:opacity-60`}>{pending ? busy : label}</button>;
}
