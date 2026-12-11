"use client";

import { Minus, Plus } from "lucide-react";
import { contrast, pal, PALETTES, type Custom, type Theme } from "./theme";
import { DEFAULT_CFG, GOALS, LEVELS, LEVEL_NAMES, startKg, type Cfg, type Goal, type Level, type Profile } from "./personal";

export const DEFAULT_PROFILE: Profile = { sex: "m", age: 25, height: 175, weight: 75, goal: "strength", level: "amateur" };

function Num({ label, value, set, min, max, step = 1, unit = "" }: { label: string; value: number; set: (v: number) => void; min: number; max: number; step?: number; unit?: string }) {
  const r = (v: number) => set(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return (
    <div className="nrow"><span>{label}</span>
      <div><button onClick={() => r(value - step)} aria-label="Меньше"><Minus /></button><b>{value}{unit}</b><button onClick={() => r(value + step)} aria-label="Больше"><Plus /></button></div>
    </div>
  );
}

export function ProfileForm({ p, setP }: { p: Profile; setP: (p: Profile) => void }) {
  return (
    <>
      <div className="nrow"><span>Пол</span><div className="mini">{([["m", "Муж."], ["f", "Жен."]] as const).map(([k, l]) => <button key={k} className={p.sex === k ? "on" : ""} onClick={() => setP({ ...p, sex: k })}>{l}</button>)}</div></div>
      <Num label="Возраст" value={p.age} set={age => setP({ ...p, age })} min={12} max={90} />
      <Num label="Рост" value={p.height} set={height => setP({ ...p, height })} min={120} max={220} unit=" см" />
      <Num label="Вес" value={p.weight} set={weight => setP({ ...p, weight })} min={30} max={200} step={0.5} unit=" кг" />
      <h3 className="sec">Цель тренировок</h3>
      <div className="chips wrapc">{(Object.keys(GOALS) as Goal[]).map(g => <button key={g} className={p.goal === g ? "on" : ""} onClick={() => setP({ ...p, goal: g })}>{GOALS[g]}</button>)}</div>
      <h3 className="sec">Твой уровень</h3>
      <div className="chips wrapc">{(Object.keys(LEVELS) as Level[]).map(l => <button key={l} className={p.level === l ? "on" : ""} onClick={() => setP({ ...p, level: l })}>{LEVELS[l]}</button>)}</div>
      <p className="hint left">Оценивай честно. «Любитель» — тренируешься в зале и больше нигде. Если вес окажется лёгким, он вырастет уже со следующей тренировки.</p>
    </>
  );
}

export function SettingsForm({ p, cfg, setCfg }: { p: Profile | null; cfg: Cfg; setCfg: (c: Cfg) => void }) {
  const g: Goal = p?.goal ?? "mass", [lo, hi] = cfg.reps[g];
  const setReps = (a: number, b: number) => setCfg({ ...cfg, reps: { ...cfg.reps, [g]: [a, b] } });
  const demo = p ? startKg({ name: "Жим штанги лёжа", muscle: "Грудь", equipment: "Штанга" }, p, cfg) : 0;
  return (
    <>
      <p className="hint left">Диапазон повторений для цели «{GOALS[g]}»</p>
      <Num label="От" value={lo} set={v => setReps(v, Math.max(v, hi))} min={1} max={30} />
      <Num label="До" value={hi} set={v => setReps(Math.min(lo, v), v)} min={1} max={40} />
      <Num label="Подходов в упражнении" value={cfg.sets} set={sets => setCfg({ ...cfg, sets })} min={1} max={8} />
      <Num label="Отдых между подходами" value={cfg.rest} set={rest => setCfg({ ...cfg, rest })} min={15} max={420} step={15} unit=" с" />
      <Num label="Шаг веса" value={cfg.step} set={step => setCfg({ ...cfg, step })} min={0.5} max={10} step={0.5} unit=" кг" />
      <Num label="Осторожность старта" value={cfg.safety} set={safety => setCfg({ ...cfg, safety })} min={50} max={110} step={5} unit="%" />
      <Num label="Приёмов пищи" value={cfg.meals} set={meals => setCfg({ ...cfg, meals })} min={3} max={5} />
      <Num label="Поправка калорий" value={cfg.adj} set={adj => setCfg({ ...cfg, adj })} min={-500} max={500} step={50} unit=" ккал" />
      <p className="hint left">{p ? `Пример: жим штанги лёжа начнётся с ${demo} кг × ${Math.round((lo + hi) / 2)}. ` : ""}Это ориентир, а не предписание: на технике и самочувствии лучше сбавить. 100% — расчёт без поправки, меньше — мягче.</p>
      <button className="btn ghost wide" onClick={() => setCfg({ ...DEFAULT_CFG, theme: cfg.theme, game: cfg.game, names: cfg.names, desk: cfg.desk })}>Сбросить настройки</button>
    </>
  );
}

export function ThemeForm({ theme, setTheme }: { theme: Theme; setTheme: (t: Theme) => void }) {
  const cur = pal(theme), set = (k: keyof Custom, v: string) => setTheme({ preset: "custom", custom: { ...cur, [k]: v } });
  const rows: [keyof Custom, string][] = [["bg", "Фон"], ["card", "Карточки"], ["tx", "Текст"], ["ac", "Акцент"]];
  return (
    <>
      <div className="pal">
        {Object.entries(PALETTES).map(([id, p]) => (
          <button key={id} className={theme.preset === id ? "on" : ""} onClick={() => setTheme({ preset: id, custom: theme.custom })}>
            <span className="sw"><i style={{ background: p.bg }} /><i style={{ background: p.card }} /><i style={{ background: p.ac }} /></span>{p.name}
          </button>
        ))}
        <button className={theme.preset === "custom" ? "on" : ""} onClick={() => setTheme({ preset: "custom", custom: theme.custom ?? cur })}>
          <span className="sw rainbow" />Своя
        </button>
      </div>
      {theme.preset === "custom" && (
        <div className="cust">
          {rows.map(([k, label]) => <label className="crow" key={k}><span>{label}</span><span className="cv"><small>{cur[k]}</small><input type="color" value={cur[k]} onChange={e => set(k, e.target.value)} /></span></label>)}
          {contrast(cur.tx, cur.bg) < 4.5 && <p className="hint left">Текст плохо читается на таком фоне.</p>}
          {contrast(cur.ac, cur.bg) < 3 && <p className="hint left">Акцент почти сливается с фоном.</p>}
        </div>
      )}
    </>
  );
}

export function LevelNames({ cfg, setCfg }: { cfg: Cfg; setCfg: (c: Cfg) => void }) {
  const list = LEVEL_NAMES.map((d, i) => (Array.isArray(cfg.names) ? cfg.names[i] : undefined) ?? d);
  const put = (l: string[]) => setCfg({ ...cfg, names: l });
  return (
    <>
      <p className="hint left">Ровно 10 уровней. Названия можно переименовать.</p>
      {list.map((n, i) => <label className="crow" key={i}><span>Ур. {i + 1}</span><input className="field slim" value={n} onChange={e => put(list.map((x, j) => (j === i ? e.target.value : x)))} /></label>)}
      <button className="btn ghost wide" onClick={() => put(LEVEL_NAMES)}>Сбросить названия</button>
    </>
  );
}

export function DeskForm({ cfg, setCfg }: { cfg: Cfg; setCfg: (c: Cfg) => void }) {
  const rows: [keyof Cfg["desk"], string, string][] = [["cal", "Календарь", "Неделя с тренировочными днями и днями отдыха"], ["food", "Питание", "Съеденные калории и цель на сегодня, кнопка быстрого добавления"]];
  return (
    <>
      {rows.map(([k, l, d]) => (
        <label className="tgl" key={k}>
          <span><b>{l}</b><small>{d}</small></span>
          <input type="checkbox" role="switch" checked={cfg.desk[k]} onChange={e => setCfg({ ...cfg, desk: { ...cfg.desk, [k]: e.target.checked } })} />
          <i />
        </label>
      ))}
    </>
  );
}
