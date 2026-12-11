"use client";

import { useEffect, useState } from "react";
import type { Food, St } from "./foods";

// Запись дневника хранит снимок КБЖУ на 100 г, чтобы правки базы не меняли прошлые дни
export type Entry = { id: string; meal: number; name: string; brand?: string; st?: St; fid?: string; g: number; cg?: number; k: number; p: number; f: number; c: number };
export type BodyEntry = { w?: number; fat?: number; waist?: number; chest?: number; hips?: number; arm?: number; thigh?: number };
export type Nut = { foods: Food[]; diary: Record<string, Entry[]>; recent: string[]; body: Record<string, BodyEntry>; favs: string[] };
const KEY = "iron-log-nutri", EMPTY: Nut = { foods: [], diary: {}, recent: [], body: {}, favs: [] };
// Старые или повреждённые сохранения могут не иметь части полей: приводим к полной форме
const norm = (d: Partial<Nut> | null | undefined): Nut => ({ foods: Array.isArray(d?.foods) ? d!.foods : [], diary: d?.diary && typeof d.diary === "object" ? d.diary : {}, recent: Array.isArray(d?.recent) ? d!.recent : [], body: d?.body && typeof d.body === "object" ? d.body : {}, favs: Array.isArray(d?.favs) ? d!.favs : [] });

export function useNutri(logged: boolean, ready: boolean) {
  const [nut, setNut] = useState<Nut>(EMPTY);
  const [loaded, setLoaded] = useState(false), [synced, setSynced] = useState(false);
  useEffect(() => {
    if (!ready) return;
    try { const d = JSON.parse(localStorage.getItem(KEY) || "null"); if (d) setNut(norm(d)); } catch {}
    setLoaded(true);
  }, [ready]);
  useEffect(() => {
    if (!loaded || !logged) return;
    fetch("/api/nutrition").then(r => (r.ok ? r.json() : null)).then(d => {
      const s = d?.nutrition;
      if (s) setNut(n => { const m = norm(s); return { foods: [...m.foods, ...n.foods.filter(f => !m.foods.some((x: Food) => x.id === f.id))], diary: { ...n.diary, ...m.diary }, recent: m.recent.length ? m.recent : n.recent, body: { ...n.body, ...m.body }, favs: Array.from(new Set([...m.favs, ...n.favs])) }; });
    }).catch(() => {}).finally(() => setSynced(true));
  }, [loaded, logged]);
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(KEY, JSON.stringify(nut));
    if (!logged || !synced) return;
    const id = setTimeout(() => fetch("/api/nutrition", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nutrition: nut }) }).catch(() => {}), 1000);
    return () => clearTimeout(id);
  }, [nut, loaded, logged, synced]);
  return { nut, setNut };
}
