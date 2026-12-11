"use client";

import { useState } from "react";
import { ymd } from "@/shared/lib/date";

// Выбранный день и отображаемый месяц календаря
export function useCalendar() {
  const [cal, setCal] = useState(() => ({ y: new Date().getFullYear(), m: new Date().getMonth() }));
  const [sel, setSel] = useState(() => ymd(new Date()));
  const goToDate = (ds: string) => { setSel(ds); const d0 = new Date(`${ds}T00:00`); setCal({ y: d0.getFullYear(), m: d0.getMonth() }); };
  const goToday = () => { setSel(ymd(new Date())); setCal({ y: new Date().getFullYear(), m: new Date().getMonth() }); };
  return { cal, setCal, sel, setSel, goToDate, goToday };
}
