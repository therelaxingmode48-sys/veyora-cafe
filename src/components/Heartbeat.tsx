"use client";
import { useEffect } from "react"; import { heartbeat } from "@/app/actions";
export default function Heartbeat() { useEffect(() => { heartbeat(); const i = setInterval(heartbeat, 60000); return () => clearInterval(i); }, []); return null; }
