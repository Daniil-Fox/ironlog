"use client";

import { BookOpen, CalendarDays, Clock, Dumbbell, TrendingUp, UserRound, Utensils, X } from "lucide-react";

export type Tab = "today" | "prog" | "lib" | "food" | "body" | "hist" | "me";

const tabs = [["today", "Сегодня", <Dumbbell key="a" />], ["prog", "Планы", <CalendarDays key="p" />], ["lib", "Упражнения", <BookOpen key="b" />], ["food", "Питание", <Utensils key="f" />], ["body", "Прогресс", <TrendingUp key="r" />]] as const;

// Верхняя панель: история и профиль
export function TopBar({ tab, setTab, image }: { tab: Tab; setTab: (t: Tab) => void; image?: string | null }) {
  return (
    <div className="topbar">
      <button className="me-btn" onClick={() => setTab(tab === "hist" ? "today" : "hist")} aria-label={tab === "hist" ? "Закрыть историю" : "История тренировок"}>{tab === "hist" ? <X /> : <Clock />}</button>
      <button className="me-btn" onClick={() => setTab(tab === "me" ? "today" : "me")} aria-label={tab === "me" ? "Закрыть профиль" : "Профиль"}>{tab === "me" ? <X /> : image ? <img src={image} alt="" /> : <UserRound />}</button>
    </div>
  );
}

// Нижняя навигация
export function TabBar({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  return (
    <nav className="tabbar">
      {tabs.map(([k, label, icon]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{icon}<span>{label}</span></button>)}
    </nav>
  );
}
