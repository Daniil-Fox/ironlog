"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, Search, X } from "lucide-react";
import { GOALS, type Cfg, type Profile } from "@/entities/user";
import { DISHES as DISH_POOL, SLOTS, portion, targets, type Dish, CATS, FOODS, type Food, type St } from "@/entities/food";
import { type Entry, type Nut } from "@/features/track-nutrition";
import { Sheet } from "@/shared/ui";

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const uid = () => Math.random().toString(36).slice(2, 10);
const MEALS = ["Завтрак", "Обед", "Ужин", "Перекус"], MI: Record<string, number> = { Завтрак: 0, Обед: 1, Ужин: 2, Перекус: 3, Полдник: 3 };
const ST: Record<St, string> = { dry: "сухое", raw: "сырое", asis: "как есть" }, OF: Record<St, string> = { dry: " сухого", raw: " сырого", asis: "" };
const BUDGET = ["Эконом", "Средний", "Любой"], MARK = ["₽", "₽₽", "₽₽₽"];
const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е");
const num = (s: string) => Math.max(0, parseFloat(s.replace(",", ".")) || 0);
const r0 = Math.round, r1 = (x: number) => Math.round(x * 10) / 10;
type M = { g: number; k: number; p: number; f: number; c: number };
const tot = (e: M) => ({ k: (e.k * e.g) / 100, p: (e.p * e.g) / 100, f: (e.f * e.g) / 100, c: (e.c * e.g) / 100 });
const sumE = (es: M[]) => es.reduce((a, e) => { const t = tot(e); return { k: a.k + t.k, p: a.p + t.p, f: a.f + t.f, c: a.c + t.c }; }, { k: 0, p: 0, f: 0, c: 0 });
const mkEntry = (f: Food, g: number, meal: number, cg?: number): Entry => ({ id: uid(), meal, name: f.name, brand: f.brand, st: f.st, fid: f.id, g, cg, k: f.kcal, p: f.p, f: f.f, c: f.c });
const mealByHour = () => { const h = new Date().getHours(); return h < 11 ? 0 : h < 16 ? 1 : h < 21 ? 2 : 3; };
type Ing = { food: Food; g: number };
const calcRecipe = (ing: Ing[]) => ing.reduce((a, i) => { const k = i.g / 100; return { W: a.W + i.g, K: a.K + i.food.kcal * k, P: a.P + i.food.p * k, F: a.F + i.food.f * k, C: a.C + i.food.c * k }; }, { W: 0, K: 0, P: 0, F: 0, C: 0 });

function Step({ label, value, set, step = 10, max = 5000 }: { label: string; value: number; set: (n: number) => void; step?: number; max?: number }) {
  return (
    <div className="nrow"><span>{label}</span>
      <div><button onClick={() => set(Math.max(0, value - step))} aria-label="Меньше"><Minus /></button>
        <input className="gin" inputMode="numeric" value={value || ""} placeholder="0" onChange={e => set(Math.min(max, parseInt(e.target.value.replace(/\D/g, "")) || 0))} />
        <button onClick={() => set(Math.min(max, value + step))} aria-label="Больше"><Plus /></button></div>
    </div>
  );
}

function Picker({ foods, recent, onPick, onCreate }: { foods: Food[]; recent: string[]; onPick: (f: Food) => void; onCreate: (q: string) => void }) {
  const [q, setQ] = useState(""), [chip, setChip] = useState("Все");
  const list = useMemo(() => {
    const t = norm(q).split(/\s+/).filter(Boolean);
    let l = foods.filter(f => { const h = norm(`${f.name} ${f.brand ?? ""} ${f.cat}`); return t.every(x => h.includes(x)); });
    if (chip === "Недавние") l = recent.map(id => l.find(f => f.id === id)).filter((f): f is Food => !!f);
    else if (chip === "Мои") l = l.filter(f => f.own);
    else if (chip !== "Все") l = l.filter(f => f.cat === chip);
    return l;
  }, [foods, recent, q, chip]);
  return (
    <>
      <label className="search"><Search /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Продукт или бренд: гречка, Barilla…" /></label>
      <div className="chips">{["Все", "Недавние", "Мои", ...CATS].map(c => <button key={c} className={chip === c ? "on" : ""} onClick={() => setChip(c)}>{c}</button>)}</div>
      <ul className="list">
        {list.slice(0, 80).map(f => (
          <li key={f.id}><button className="lrow2" onClick={() => onPick(f)}>
            <span><b>{f.name}</b>{f.v ? <i className="stag ok">этикетка</i> : null}{f.st !== "asis" ? <i className="stag">{ST[f.st]}</i> : null}
              <small>{f.brand ? `${f.brand} · ` : ""}{f.kcal} ккал · Б {f.p} · Ж {f.f} · У {f.c} на 100 г{OF[f.st]}</small></span><Plus />
          </button></li>
        ))}
      </ul>
      {list.length > 80 && <p className="hint">Показаны первые 80 из {list.length}. Уточни поиск.</p>}
      {!list.length && <p className="hint">Ничего не нашлось</p>}
      <button className="btn ghost wide" onClick={() => onCreate(q.trim())}><Plus /> Создать продукт{q.trim() ? ` «${q.trim()}»` : ""}</button>
    </>
  );
}

function PortionSheet({ food, entry, meal, dateLabel, onSave, onDelete, onEdit, onClose }: { food: Food; entry?: Entry; meal: number; dateLabel: string; onSave: (g: number, cg: number | undefined, meal: number) => void; onDelete?: () => void; onEdit?: () => void; onClose: () => void }) {
  const [cooked, setCooked] = useState(!!entry?.cg && !!food.y);
  const [g, setG] = useState(entry ? entry.cg ?? entry.g : food.u?.[1] ?? 100);
  const [m, setM] = useState(entry ? entry.meal : meal);
  const dry = cooked && food.y ? Math.round(g / food.y) : g, k = dry / 100;
  const pv: [string, number][] = [["ккал", food.kcal * k], ["Б", food.p * k], ["Ж", food.f * k], ["У", food.c * k]];
  return (
    <Sheet title={food.name} onClose={onClose}>
      <p className="hint left">{food.brand ? `${food.brand} · ` : ""}на 100 г{OF[food.st]}: {food.kcal} ккал · Б {food.p} · Ж {food.f} · У {food.c}{food.st === "dry" ? ". Вес до варки." : food.st === "raw" ? ". Вес сырого." : ""}</p>
      {food.y && <div className="seg"><button className={!cooked ? "on" : ""} onClick={() => setCooked(false)}>Сухой вес</button><button className={cooked ? "on" : ""} onClick={() => setCooked(true)}>Готовый вес</button></div>}
      <Step label={cooked ? "Готового, г" : "Вес, г"} value={g} set={setG} />
      {cooked && food.y && <p className="hint left">≈ {dry} г сухого (вес при варке растёт примерно в {food.y} раза)</p>}
      <div className="qchips">
        {food.u && <button onClick={() => { setG(food.u![1]); setCooked(false); }}>{food.u[0]} · {food.u[1]} г</button>}
        {[50, 100, 150, 200].map(x => <button key={x} onClick={() => setG(x)}>{x} г</button>)}
      </div>
      <div className="pv">{pv.map(([l, v]) => <div key={l}><b>{r0(v)}</b><small>{l}</small></div>)}</div>
      <small>Приём пищи</small>
      <div className="qchips">{MEALS.map((x, i) => <button key={x} className={m === i ? "on" : ""} onClick={() => setM(i)}>{x}</button>)}</div>
      <button className="btn wide" disabled={!dry} onClick={() => onSave(dry, cooked && food.y ? g : undefined, m)}>{entry ? "Сохранить" : `Добавить · ${dateLabel}`}</button>
      {onDelete && <button className="btn ghost wide danger" onClick={onDelete}>Удалить запись</button>}
      {onEdit && <button className="link" onClick={onEdit}>{food.own ? "Править продукт" : "Скопировать и править"}</button>}
    </Sheet>
  );
}

function FoodForm({ init, onSave, onDelete, onClose }: { init: Partial<Food>; onSave: (f: Food) => void; onDelete?: () => void; onClose: () => void }) {
  const s = (x?: number) => (x != null ? String(x) : "");
  const [v, setV] = useState<Record<string, string>>({ name: init.name ?? "", brand: init.brand ?? "", kcal: s(init.kcal), p: s(init.p), f: s(init.f), c: s(init.c), y: s(init.y), u: s(init.u?.[1]) });
  const [st, setSt] = useState<St>(init.st ?? "asis");
  const set = (k: string, x: string) => setV(o => ({ ...o, [k]: x }));
  const p = num(v.p), f = num(v.f), c = num(v.c), kcal = v.kcal ? num(v.kcal) : r0(4 * p + 9 * f + 4 * c);
  const save = () => onSave({ id: init.own && init.id ? init.id : `u-${uid()}`, name: v.name.trim(), brand: v.brand.trim() || undefined, cat: init.own && init.cat ? init.cat : "Мои продукты", kcal, p, f, c, st, y: st !== "asis" && v.y ? num(v.y) : undefined, u: v.u ? ["порция", num(v.u)] : undefined, own: true });
  return (
    <Sheet tall title={init.own ? "Мой продукт" : "Новый продукт"} onClose={onClose}>
      <input className="field" placeholder="Название" value={v.name} onChange={e => set("name", e.target.value)} />
      <input className="field" style={{ marginTop: 8 }} placeholder="Бренд (необязательно)" value={v.brand} onChange={e => set("brand", e.target.value)} />
      <h3 className="sec">КБЖУ на 100 г</h3>
      <div className="seg s3">{(["dry", "raw", "asis"] as St[]).map(k => <button key={k} className={st === k ? "on" : ""} onClick={() => setSt(k)}>{ST[k][0].toUpperCase() + ST[k].slice(1)}</button>)}</div>
      <div className="g4">
        {([["kcal", "Ккал", String(kcal || "")], ["p", "Белки", "0"], ["f", "Жиры", "0"], ["c", "Угл.", "0"]] as const).map(([key, label, ph]) => (
          <label className="lab" key={key}><small>{label}</small><input className="field" inputMode="decimal" value={v[key]} placeholder={ph} onChange={e => set(key, e.target.value)} /></label>
        ))}
      </div>
      {st !== "asis" && <label className="lab"><small>Во сколько раз растёт вес при варке (необязательно)</small><input className="field" inputMode="decimal" value={v.y} placeholder="например, 2.5" onChange={e => set("y", e.target.value)} /></label>}
      <label className="lab" style={{ marginTop: 8 }}><small>Размер порции, г (необязательно)</small><input className="field" inputMode="numeric" value={v.u} onChange={e => set("u", e.target.value)} /></label>
      <p className="hint left">Пустые ккал посчитаются по БЖУ. «Сухое» и «сырое» значит, что цифры на упаковке относятся к продукту до приготовления.</p>
      <button className="btn wide" disabled={!v.name.trim() || (!kcal && !(p + f + c))} onClick={save}>Сохранить</button>
      {onDelete && <button className="btn ghost wide danger" onClick={onDelete}>Удалить продукт</button>}
    </Sheet>
  );
}

function Quick({ onSave, onClose }: { onSave: (name: string, k: number, p: number, f: number, c: number) => void; onClose: () => void }) {
  const [v, setV] = useState<Record<string, string>>({ name: "", k: "", p: "", f: "", c: "" });
  const set = (k: string, x: string) => setV(o => ({ ...o, [k]: x }));
  const p = num(v.p), f = num(v.f), c = num(v.c), k = v.k ? num(v.k) : r0(4 * p + 9 * f + 4 * c);
  return (
    <Sheet title="Быстрая запись" onClose={onClose}>
      <input className="field" placeholder="Название (необязательно)" value={v.name} onChange={e => set("name", e.target.value)} />
      <div className="g4">
        {([["k", "Ккал"], ["p", "Белки"], ["f", "Жиры"], ["c", "Угл."]] as const).map(([key, label]) => <label className="lab" key={key}><small>{label}</small><input className="field" inputMode="decimal" value={v[key]} placeholder={key === "k" ? String(k || "") : "0"} onChange={e => set(key, e.target.value)} /></label>)}
      </div>
      <p className="hint left">Значения на всю порцию. Пустые ккал посчитаются по БЖУ.</p>
      <button className="btn wide" disabled={!k} onClick={() => onSave(v.name.trim() || "Быстрая запись", k, p, f, c)}>Добавить</button>
    </Sheet>
  );
}

export function FoodView({ profile, cfg, setCfg, perWeek, trainOn, nutri, onProfile, openAdd, onOpened }: {
  profile: Profile | null; cfg: Cfg; setCfg: (c: Cfg) => void; perWeek: number; trainOn: (ds: string) => boolean;
  nutri: { nut: Nut; setNut: (f: (n: Nut) => Nut) => void }; onProfile: () => void; openAdd?: boolean; onOpened?: () => void;
}) {
  const { nut, setNut } = nutri;
  const today = ymd(new Date());
  const [view, setView] = useState<"diary" | "foods" | "ideas">("diary");
  const [date, setDate] = useState(today);
  const [picker, setPicker] = useState<{ meal: number; to: "diary" | "recipe" } | null>(null);
  const [pf, setPf] = useState<{ food: Food; meal: number; entry?: Entry } | null>(null);
  const [form, setForm] = useState<Partial<Food> | null>(null);
  const [recipe, setRecipe] = useState<{ name: string; servings: number; ing: Ing[] } | null>(null);
  const [quick, setQuick] = useState<number | null>(null);
  const [shuffle, setShuffle] = useState(0), [added, setAdded] = useState<Record<string, true>>({});
  const all = useMemo(() => [...nut.foods, ...FOODS], [nut.foods]);
  useEffect(() => { if (openAdd) { setView("diary"); setDate(ymd(new Date())); setPicker({ meal: mealByHour(), to: "diary" }); onOpened?.(); } }, [openAdd]);
  const entries = nut.diary[date] ?? [];
  const t = profile ? targets(profile, cfg, perWeek, trainOn(date)) : null;
  const S = sumE(entries), left = t ? t.kcal - S.k : 0;
  const dateLabel = new Date(`${date}T00:00`).toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "long" });

  const addEntry = (e: Entry) => setNut(n => ({ ...n, diary: { ...n.diary, [date]: [...(n.diary[date] ?? []), e] }, recent: e.fid ? [e.fid, ...n.recent.filter(x => x !== e.fid)].slice(0, 30) : n.recent }));
  const patchEntry = (id: string, p: Partial<Entry> | null) => setNut(n => ({ ...n, diary: { ...n.diary, [date]: (n.diary[date] ?? []).flatMap(e => (e.id !== id ? [e] : p ? [{ ...e, ...p }] : [])) } }));
  const shift = (n: number) => { const d = new Date(`${date}T00:00`); d.setDate(d.getDate() + n); setDate(ymd(d)); };
  const repeatPrev = () => {
    const d = new Date(`${date}T00:00`); d.setDate(d.getDate() - 1);
    const prev = nut.diary[ymd(d)] ?? [];
    setNut(n => ({ ...n, diary: { ...n.diary, [date]: [...(n.diary[date] ?? []), ...prev.map(e => ({ ...e, id: uid() }))] } }));
  };
  const foodOf = (e: Entry): Food => ({ ...(all.find(x => x.id === e.fid) ?? { id: e.fid ?? e.id, cat: "", st: e.st ?? "asis" }), name: e.name, brand: e.brand, kcal: e.k, p: e.p, f: e.f, c: e.c }) as Food;
  const onPick = (f: Food) => {
    if (picker?.to === "recipe") { setRecipe(r => r && { ...r, ing: [...r.ing, { food: f, g: f.u?.[1] ?? 100 }] }); setPicker(null); }
    else setPf({ food: f, meal: picker?.meal ?? mealByHour() });
  };
  const savePortion = (g: number, cg: number | undefined, meal: number) => {
    if (!pf) return;
    if (pf.entry) patchEntry(pf.entry.id, { g, cg, meal }); else addEntry(mkEntry(pf.food, g, meal, cg));
    setPf(null); setPicker(null);
  };
  const saveFood = (f: Food) => {
    setNut(n => ({ ...n, foods: n.foods.some(x => x.id === f.id) ? n.foods.map(x => (x.id === f.id ? f : x)) : [...n.foods, f] }));
    setForm(null);
    setPf(p => (p && !p.entry ? { ...p, food: f } : !p && picker ? { food: f, meal: picker.meal } : p));
  };
  const saveRecipe = () => {
    if (!recipe) return;
    const R = calcRecipe(recipe.ing);
    if (!R.W) return;
    const f: Food = { id: `r-${uid()}`, name: recipe.name.trim() || "Моё блюдо", cat: "Мои блюда", st: "raw", own: true, kcal: r1((R.K / R.W) * 100), p: r1((R.P / R.W) * 100), f: r1((R.F / R.W) * 100), c: r1((R.C / R.W) * 100), u: ["порция", r0(R.W / Math.max(1, recipe.servings))] };
    setNut(n => ({ ...n, foods: [...n.foods, f] })); setRecipe(null);
  };
  const mealAsRecipe = (mi: number) => setRecipe({ name: MEALS[mi], servings: 1, ing: entries.filter(e => e.meal === mi).map(e => ({ food: foodOf(e), g: e.g })) });

  // идеи
  const slots = SLOTS[cfg.meals] ?? SLOTS[4], day = Math.floor(Date.now() / 864e5), train = trainOn(date);
  const addDish = (d: Dish, key: string, g: number, meal: number) => { addEntry({ id: uid(), meal, name: d.name, st: "asis", g, k: d.kcal, p: d.p, f: d.f, c: d.c }); setAdded(a => ({ ...a, [key]: true })); };
  const tips = profile && t ? [
    `Раздели белок на ${slots.length} приёма: примерно по ${r0(t.prot / slots.length)} г.`,
    `Пей около ${(t.water / 1000).toFixed(1).replace(".", ",")} л воды в течение дня.`,
    train ? "Перед тренировкой за 1,5–2 часа поешь с углеводами, после — белок и углеводы." : "В день отдыха калорий чуть меньше, но белок не снижай.",
    { strength: "Не пропускай углеводы перед силовой: от них зависят рабочие веса.", mass: "Не добираешь калории — добавь жидкие: молоко, кефир, орехи, ложку масла в еду.", endurance: "Углеводы держи вокруг тренировок и пей чаще.", fatloss: "Больше овощей и объёмной еды, белок в каждом приёме. Дефицит больше 15–20% не нужен." }[profile.goal],
    cfg.budget === 1 ? "Экономно по белку: куриные бёдра и грудка, яйца, творог, крупы, чечевица, замороженные овощи и рыба." : "Если бюджет ограничен, переключи режим на «Эконом»: блюда подберутся попроще.",
    profile.age < 18 ? "До 18 лет калории без дефицита. Рацион лучше обсудить с врачом или тренером." : "Это ориентиры. При заболеваниях, беременности или расстройствах питания обсуди рацион с врачом.",
  ] : [];

  return (
    <>
      <h1>Питание</h1>
      <div className="seg s3">{([["diary", "Дневник"], ["foods", "Продукты"], ["ideas", "Идеи"]] as const).map(([k, l]) => <button key={k} className={view === k ? "on" : ""} onClick={() => setView(k)}>{l}</button>)}</div>

      {view === "diary" && <>
        <div className="datebar">
          <button className="icon" onClick={() => shift(-1)} aria-label="Предыдущий день"><ChevronLeft /></button>
          <button onClick={() => setDate(today)}><b>{dateLabel}</b><small>{date === today ? "сегодня" : "к сегодня"}{t ? ` · ${train ? "тренировка" : "отдых"}` : ""}</small></button>
          <button className="icon" onClick={() => shift(1)} aria-label="Следующий день"><ChevronRight /></button>
        </div>
        <section className="card">
          <div className="sum">
            <div><small>{t ? (left >= 0 ? "Осталось" : "Перебор") : "Съедено"}</small><div className="big-kcal">{t ? r0(Math.abs(left)) : r0(S.k)} <span>ккал</span></div></div>
            <div className="sum-r"><small>Съедено {r0(S.k)}</small>{t && <small>Цель {t.kcal}</small>}</div>
          </div>
          <div className="meter"><i style={{ width: t ? `${Math.min(100, (S.k / t.kcal) * 100)}%` : "0%" }} /></div>
          {t ? ([["Белки", S.p, t.prot], ["Жиры", S.f, t.fat], ["Углеводы", S.c, t.carb]] as const).map(([l, v, goal]) => (
            <div className="mb" key={l}><small>{l}: {r0(v)} из {goal} г</small><div className="meter"><i style={{ width: `${Math.min(100, (v / goal) * 100)}%` }} /></div></div>
          )) : <button className="link" onClick={onProfile}>Заполнить параметры, чтобы видеть цели</button>}
        </section>
        {MEALS.map((m, mi) => {
          const es = entries.filter(e => e.meal === mi), sm = sumE(es);
          return (
            <section className="card meal" key={m}>
              <div className="meal-h"><div><b>{m}</b><small>{r0(sm.k)} ккал</small></div><button className="icon" onClick={() => setPicker({ meal: mi, to: "diary" })} aria-label={`Добавить: ${m}`}><Plus /></button></div>
              {es.map(e => (
                <button key={e.id} className="entry" onClick={() => setPf({ food: foodOf(e), meal: mi, entry: e })}>
                  <span><b>{e.name}</b><small>{e.brand ? `${e.brand} · ` : ""}{e.cg ? `${e.cg} г готового ≈ ` : ""}{e.g} г{OF[e.st ?? "asis"]}</small></span><span className="ek">{r0(tot(e).k)}</span>
                </button>
              ))}
              {es.length > 1 && <button className="link" onClick={() => mealAsRecipe(mi)}>Сохранить как блюдо</button>}
            </section>
          );
        })}
        <div className="row2"><button className="btn ghost" onClick={() => setQuick(mealByHour())}>Быстрая запись</button><button className="btn ghost" onClick={repeatPrev}>Повторить вчера</button></div>
      </>}

      {view === "foods" && <>
        <div className="row2"><button className="btn ghost" onClick={() => setForm({})}><Plus /> Продукт</button><button className="btn ghost" onClick={() => setRecipe({ name: "", servings: 1, ing: [] })}><Plus /> Блюдо</button></div>
        <p className="hint left">Крупы, макароны и бобовые указаны на 100 г сухого продукта, мясо, рыба и овощи — на 100 г сырого. Взвесил готовым: выбери «Готовый вес» при добавлении. Значения справочные, у разных партий и производителей отличаются, пометка «этикетка» значит, что цифры взяты с упаковки. Любой продукт можно скопировать и поправить.</p>
        <Picker foods={all} recent={nut.recent} onPick={f => setPf({ food: f, meal: mealByHour() })} onCreate={q => setForm({ name: q })} />
      </>}

      {view === "ideas" && (!profile || !t ? <section className="card"><p>Чтобы подбирать блюда под цель, нужны параметры.</p><button className="btn wide" onClick={onProfile}>Заполнить параметры</button></section> : <>
        <p className="date">{GOALS[profile.goal]} · {t.kcal} ккал на {dateLabel}</p>
        <div className="seg s3">{BUDGET.map((b, i) => <button key={b} className={cfg.budget === i + 1 ? "on" : ""} onClick={() => setCfg({ ...cfg, budget: (i + 1) as 1 | 2 | 3 })}>{b}</button>)}</div>
        {slots.map(([name, kind, share], si) => {
          const sk = t.kcal * share;
          const dishes = DISH_POOL.filter(d => d.kind === kind && d.b <= cfg.budget), st = (day + si * 3 + shuffle * 3) % dishes.length;
          const opts = Array.from({ length: Math.min(3, dishes.length) }, (_, i) => dishes[(st + i) % dishes.length]);
          return (
            <section key={si}>
              <h3 className="sec">{name} · около {r0(sk / 10) * 10} ккал</h3>
              {opts.map(d => {
                const pt = portion(d, sk), key = `${si}-${d.id}`;
                return (
                  <div key={d.id} className={`dish${added[key] ? " on" : ""}`}>
                    <span><b>{d.name}</b><small>{pt.g} г · {pt.kcal} ккал · Б {pt.p} · Ж {pt.f} · У {pt.c}</small></span>
                    <span className="cost">{MARK[d.b - 1]}</span>
                    <button className="btn sm" disabled={!!added[key]} onClick={() => addDish(d, key, pt.g, MI[name] ?? 3)}>{added[key] ? "✓" : "В дневник"}</button>
                  </div>
                );
              })}
            </section>
          );
        })}
        <button className="btn ghost wide" onClick={() => setShuffle(s => s + 1)}>Другие варианты</button>
        <h3 className="sec">Рекомендации</h3>
        <section className="card"><ul className="tips">{tips.map(x => <li key={x}>{x}</li>)}</ul></section>
        <p className="hint">Калорийность блюд приблизительная. ₽ — относительная стоимость, а не цена.</p>
      </>)}

      {recipe && (() => {
        const R = calcRecipe(recipe.ing), n = Math.max(1, recipe.servings);
        return (
          <Sheet tall title="Новое блюдо" onClose={() => setRecipe(null)}>
            <input className="field" placeholder="Название блюда" value={recipe.name} onChange={e => setRecipe({ ...recipe, name: e.target.value })} />
            <Step label="Порций" value={recipe.servings} set={x => setRecipe({ ...recipe, servings: Math.max(1, x) })} step={1} max={30} />
            <h3 className="sec">Ингредиенты · вес сухой или сырой</h3>
            {recipe.ing.map((i, k) => (
              <div className="ing" key={k}>
                <div className="grow"><b>{i.food.name}</b><Step label="Вес, г" value={i.g} set={g => setRecipe({ ...recipe, ing: recipe.ing.map((x, j) => (j === k ? { ...x, g } : x)) })} /></div>
                <button className="icon danger" aria-label="Убрать" onClick={() => setRecipe({ ...recipe, ing: recipe.ing.filter((_, j) => j !== k) })}><X /></button>
              </div>
            ))}
            <button className="btn ghost wide" onClick={() => setPicker({ meal: 0, to: "recipe" })}><Plus /> Ингредиент</button>
            {R.W > 0 && <>
              <p className="hint left">Всего: {r0(R.W)} г · {r0(R.K)} ккал. На порцию: {r0(R.K / n)} ккал · Б {r0(R.P / n)} · Ж {r0(R.F / n)} · У {r0(R.C / n)}</p>
              <button className="btn wide" onClick={saveRecipe}>Сохранить блюдо</button>
            </>}
          </Sheet>
        );
      })()}
      {picker && <Sheet tall title={picker.to === "recipe" ? "Ингредиент" : `Добавить: ${MEALS[picker.meal]}`} onClose={() => setPicker(null)}><Picker foods={all} recent={nut.recent} onPick={onPick} onCreate={q => setForm({ name: q })} /></Sheet>}
      {form && <FoodForm init={form} onSave={saveFood} onDelete={form.own && form.id ? () => { setNut(n => ({ ...n, foods: n.foods.filter(x => x.id !== form.id) })); setForm(null); setPf(null); } : undefined} onClose={() => setForm(null)} />}
      {pf && <PortionSheet food={pf.food} entry={pf.entry} meal={pf.meal} dateLabel={dateLabel} onSave={savePortion} onClose={() => setPf(null)}
        onDelete={pf.entry ? () => { patchEntry(pf.entry!.id, null); setPf(null); } : undefined}
        onEdit={pf.entry ? undefined : () => setForm(pf.food.own ? pf.food : { ...pf.food, own: false, v: undefined, name: pf.food.name })} />}
      {quick !== null && <Quick onClose={() => setQuick(null)} onSave={(name, k, p, f, c) => { addEntry({ id: uid(), meal: quick, name, g: 100, k, p, f, c }); setQuick(null); }} />}
    </>
  );
}
