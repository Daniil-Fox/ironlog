"use client";

import { useEffect, useState } from "react";
import { CATALOG, fromPreset, type Prog } from "@/entities/program";
import type { Session } from "@/entities/workout";

const LS = "iron-log-v10";

// Программы, активная программа и идущая тренировка хранятся на устройстве (ключ iron-log-v10)
export function useLocalStore() {
  const [ready, setReady] = useState(false);
  const [programs, setPrograms] = useState<Prog[]>([]);
  const [activeId, setActiveId] = useState("");
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let ps: Prog[] = [];
    try {
      const d = JSON.parse(localStorage.getItem(LS) || "null");
      if (d?.programs?.length) { ps = d.programs; setActiveId(d.activeId || ps[0].id); if (d.session) setSession(d.session); }
    } catch {}
    if (!ps.length) { ps = [fromPreset(CATALOG.find(x => x.id === "ul4") ?? CATALOG[0])]; setActiveId(ps[0].id); }
    setPrograms(ps); setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(LS, JSON.stringify({ programs, activeId, session })); }, [ready, programs, activeId, session]);

  const prog = programs.find(p => p.id === activeId) ?? programs[0];
  const setProg = (id: string, fn: (p: Prog) => Prog) => setPrograms(ps => ps.map(p => (p.id === id ? fn(p) : p)));
  return { ready, programs, setPrograms, activeId, setActiveId, session, setSession, prog, setProg };
}
