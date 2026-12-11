"use client";

import { Plus } from "lucide-react";
import { CATALOG, forMe, type Preset, type Prog } from "@/entities/program";
import { GOALS, LEVELS, type Cfg, type Profile } from "@/entities/user";
import { MineCard, PresetCard } from "@/widgets/program-catalog";

export type PlanSection = "mine" | "me" | "lib";

// Планы: мои программы, подобранные под меня, общая библиотека
export function PlansView({ programs, prog, ecfg, profile, cfg, planSec, setPlanSec, setEditId, setActiveId, newProg, setPDetail, setOnb }: {
  programs: Prog[]; prog: Prog; ecfg: Cfg; profile: Profile | null; cfg: Cfg; planSec: PlanSection; setPlanSec: (s: PlanSection) => void;
  setEditId: (id: string) => void; setActiveId: (id: string) => void; newProg: () => void; setPDetail: (p: Preset) => void; setOnb: (v: boolean) => void;
}) {
  return (
    <>
        <h1>Планы</h1>
        <div className="seg s3">{([["mine", "Мои"], ["me", "Для меня"], ["lib", "Библиотека"]] as const).map(([k, l]) => <button key={k} className={planSec === k ? "on" : ""} onClick={() => setPlanSec(k)}>{l}</button>)}</div>
        {planSec === "mine" && <>
          {programs.map(p => {
            const exN = p.days.reduce((a, d) => a + d.ex.length, 0), perDay = p.days.length ? exN / p.days.length : 0;
            return <MineCard key={p.id} title={p.title} level={p.level} goal={p.goal} perWeek={p.cycle.filter(Boolean).length} trainings={p.days.length} exercises={exN}
              minutes={Math.max(5, Math.round((perDay * ecfg.sets * (45 + ecfg.rest)) / 60 / 5) * 5)} active={p.id === prog.id} onOpen={() => setEditId(p.id)} onPick={() => setActiveId(p.id)} />;
          })}
          <button className="btn ghost wide" onClick={newProg}><Plus /> Создать свою</button>
        </>}
        {planSec === "me" && (profile ? <>
          <p className="hint left">Подобрано под цель «{GOALS[profile.goal]}», уровень «{LEVELS[profile.level]}», возраст и вес. Подходы и повторения берутся из настроек профиля.</p>
          {forMe(profile, cfg).map(p => <PresetCard key={p.id} p={p} onOpen={() => setPDetail(p)} />)}
        </> : <section className="card"><p>Чтобы подобрать программу, укажи параметры и цель.</p><button className="btn wide" onClick={() => setOnb(true)}>Заполнить параметры</button></section>)}
        {planSec === "lib" && <>
          <p className="hint left">Общие программы на любой уровень. Подходящие вам по уровню и цели идут первыми.</p>
          {[...CATALOG].map(p => ({ p, fit: !!profile && p.level === profile.level && (p.goal === profile.goal || !!p.also?.includes(profile.goal)) })).sort((a, b) => Number(b.fit) - Number(a.fit)).map(({ p, fit }) => <PresetCard key={p.id} p={p} fit={fit} onOpen={() => setPDetail(p)} />)}
        </>}
    </>
  );
}
