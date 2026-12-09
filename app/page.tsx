"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Dumbbell, Info, Link2, Link2Off, ListChecks, Minus, Plus, Search, Star, Trash2, TrendingUp, UserRound, Utensils, X } from "lucide-react";
import { exerciseLibrary, type LibraryItem } from "./library";
import { LOCAL_MEDIA } from "./media";
import { DEFAULT_CFG, GOALS, LEVELS, levelName, levelGrad, levelGradDark, namesOf, MAX_LVL, suggest, type Cfg, type Goal, type Level, type Profile } from "./personal";
import { CATALOG, forMe, type Preset } from "./programs";
import { MineCard, PresetCard, PresetDetail } from "./Plans";
import { T, dayXp, lvlOf, mergeCfg, need, nutriXp, workoutXp } from "./game";
import { targets } from "./nutrition";
import { DEFAULT_PROFILE, DeskForm, LevelNames, ProfileForm, SettingsForm, ThemeForm } from "./Profile";
import { BodyView } from "./Body";
import { applyTheme } from "./theme";
import { FoodView } from "./Food";
import { Sheet } from "./Sheet";
import { InfoBtn } from "./InfoBtn";
import { fixSg, partnerIdx, ssClass } from "./superset";
import { SUBS, tagsOf } from "./groups";
import { useNutri } from "./useNutri";

type SetRow = { id: string; kg: string; reps: string; done: boolean };
type Tpl = { name: string; muscle: string; equipment: string; img?: string; img2?: string; ns?: number; sg?: string };
type Ex = Tpl & { id: string; sets: SetRow[] };
type Day = { title: string; ex: Tpl[] };
type LogItem = { date: string; idx: number; title: string; full: boolean; sets: number; of: number; xp: number; ex: [string, string][] };
type Course = { n: number; log: LogItem[]; prev: { n: number; log: LogItem[] }[]; lvl0?: number };
type Prog = { id: string; title: string; cycle: boolean[]; start: string; days: Day[]; rot?: { n: number; next: number }[]; ov?: Record<string, number>; course?: Course; q?: number; src?: string; level?: Level; goal?: Goal };
type Session = { key: string; startedAt: string; progId: string; dayIdx: number; title: string; ex: Ex[]; cur: number };
type Picker = { mode: "add" | "replace" | "plan"; id?: string; progId?: string; dayIdx?: number } | null;

const LS = "iron-log-v10", PQ = "iron-log-pending";
const CATS = ["Все", "Грудь", "Спина", "Плечи", "Руки", "Ноги", "Кор"];
const WD = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monday = (d: Date) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x); };
const dnum = (s: string) => { const [a, b, c] = s.split("-").map(Number); return Date.UTC(a, b - 1, c) / 864e5; };
const fmt = (s: number) => `${Math.floor(s / 60)}:${pad(s % 60)}`;
const fmtLong = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : fmt(s));
const send = (p: unknown) => fetch("/api/workouts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) }).then(r => r.ok).catch(() => false);
// Гость работает только локально: история тренировок хранится в браузере и не уходит на сервер
const LH = "iron-log-history";
type WLog = { id: string; sessionKey: string; title: string; programSlug: string; note: string | null; startedAt: string; finishedAt: string | null; sets: { id: string; exerciseName: string; exerciseOrder: number; exerciseNote: string | null; setType: string; weight: number; reps: number; completed: boolean; order: number }[] };
const loadLocal = (): WLog[] => { try { const d = JSON.parse(localStorage.getItem(LH) || "[]"); return Array.isArray(d) ? d : []; } catch { return []; } };
const saveLocal = (p: any) => {
  const sets = (p.exercises as any[]).flatMap((e, ei) => (e.sets as any[]).map((s, o) => ({ id: `${p.sessionKey}-${ei}-${o}`, exerciseName: String(e.name), exerciseOrder: Number.isInteger(e.exerciseOrder) ? e.exerciseOrder : ei, exerciseNote: e.note || null, setType: s.setType === "warmup" ? "warmup" : "working", weight: Number(s.weight) || 0, reps: Number(s.reps) || 0, completed: !!s.completed, order: o })));
  const log: WLog = { id: p.sessionKey, sessionKey: p.sessionKey, title: p.title, programSlug: p.programSlug, note: p.note || null, startedAt: p.startedAt, finishedAt: p.finishedAt ?? null, sets };
  const all = [log, ...loadLocal().filter(w => w.sessionKey !== log.sessionKey)].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  try { localStorage.setItem(LH, JSON.stringify(all)); return true; } catch { return false; }
};
const t = (name: string, muscle: string, equipment: string): Tpl => ({ name, muscle, equipment });
const mkSet = (): SetRow => ({ id: uid(), kg: "", reps: "", done: false });
const mkEx = (x: Tpl, n = 3): Ex => ({ ...x, id: uid(), sets: Array.from({ length: x.ns ?? n }, mkSet) });
const media = (x: Tpl) => (x.img ? [x.img, ...(x.img2 ? [x.img2] : [])] : LOCAL_MEDIA[x.name]);
const itemMedia = (i: LibraryItem) => LOCAL_MEDIA[i.name] ?? (i.mediaUrl ? [i.mediaUrl, ...(i.mediaPeakUrl ? [i.mediaPeakUrl] : [])] : undefined);
const volume = (sets: { kg?: string; reps?: string | number; weight?: number; done?: boolean; completed?: boolean }[]) =>
  Math.round(sets.reduce((n, s) => ((s.done ?? s.completed) ? n + (Number(s.kg ?? s.weight) || 0) * (Number(s.reps) || 0) : n), 0));
// n — номер дня от эпохи; цикл тренировка/отдых по дням, тренировочные дни по очереди берут дни программы
const ymdN = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
const todayS = () => ymd(new Date());
const isFull = (p: Prog, ds: string) => !!p.course?.log.some(l => l.date === ds && l.full);
const cyc = (p: Prog, n: number) => { const L = p.cycle.length, m = (((n - dnum(p.start)) % L) + L) % L; return p.cycle[m]; };
// сколько тренировочных дней графика (без ручных правок) стоит в очереди перед датой ds
const ahead = (p: Prog, ds: string) => {
  const t = todayS(), a = dnum(t) + (isFull(p, t) ? 1 : 0), b = dnum(ds);
  let c = 0;
  for (let n = a; n < b; n++) if (cyc(p, n) && p.ov?.[ymdN(n)] === undefined) c++;
  return c;
};
// Расписание на дату: график «тренировка / отдых» привязан к датам, а какая именно тренировка идёт, определяет очередь p.q.
// Пока тренировка не выполнена, она остаётся первой в очереди, сколько бы дней ни прошло. ov — ручные правки на конкретный день (номер дня или -1 для отдыха).
const planOv = (p: Prog, ds: string, useOv = true) => {
  const D = p.days.length || 1, o = useOv ? p.ov?.[ds] : undefined;
  if (o !== undefined) return o < 0 ? { train: false, idx: 0, ov: true } : { train: true, idx: Math.min(o, D - 1), ov: true };
  if (!cyc(p, dnum(ds))) return { train: false, idx: 0, ov: false };
  const t = todayS();
  if (ds < t || (ds === t && isFull(p, t))) {
    const l = [...(p.course?.log ?? []), ...(p.course?.prev ?? []).flatMap(c => c.log)].find(x => x.date === ds);
    return { train: true, idx: l ? l.idx : -1, ov: false };
  }
  return { train: true, idx: ((((p.q ?? 0) + ahead(p, ds)) % D) + D) % D, ov: false };
};

const TTRTTRR = [true, true, false, true, true, false, false];
const fromPreset = (p: Preset): Prog => ({ id: uid(), title: p.title, cycle: [...p.cycle], start: p.cycle.length === 7 ? monday(new Date()) : ymd(new Date()), days: JSON.parse(JSON.stringify(p.days)), src: p.id, level: p.level, goal: p.goal });

function Pic({ m, anim }: { m?: string[]; anim?: boolean }) {
  if (!m?.length) return <div className="pic ph"><Dumbbell /></div>;
  return <div className={`pic${anim && m[1] ? " anim" : ""}`}><img src={m[0]} alt="" loading="lazy" />{m[1] && <img className="f2" src={m[1]} alt="" loading="lazy" />}</div>;
}

function Who({ me }: { me: { name: string | null; image: string | null } }) {
  return <div className="who">{me.image ? <img src={me.image} alt="" /> : <span className="ava"><UserRound /></span>}<div><b>{me.name}</b><small>Вход через Яндекс</small></div></div>;
}

// Строка списка: тянем справа налево — открывается корзина и строка фиксируется до нажатия на корзину или в любое другое место
function SwipeRow({ open, onOpen, onClose, onDelete, children }: { open: boolean; onOpen: () => void; onClose: () => void; onDelete: () => void; children: ReactNode }) {
  const W = 76;
  const [x, setX] = useState<number | null>(null), [gone, setGone] = useState(false);
  const st = useRef<{ x: number; base: number; go: boolean } | null>(null);
  const down = (e: RPointerEvent) => { st.current = { x: e.clientX, base: open ? -W : 0, go: false }; };
  const move = (e: RPointerEvent) => {
    const s = st.current; if (!s) return;
    const m = e.clientX - s.x;
    if (!s.go && Math.abs(m) > 8) { s.go = true; (e.currentTarget as Element).setPointerCapture(e.pointerId); }
    if (s.go) setX(Math.max(-W - 16, Math.min(0, s.base + m)));
  };
  const up = () => { const s = st.current; st.current = null; if (s?.go && x !== null) (x < -W / 2 ? onOpen : onClose)(); setX(null); };
  return (
    <div className={`swipe${gone ? " gone" : ""}`}>
      <button className="swipe-del" aria-label="Удалить" onClick={() => { setGone(true); setTimeout(onDelete, 220); }}><Trash2 /></button>
      <div className="swipe-fg" style={{ transform: `translateX(${x ?? (open ? -W : 0)}px)`, transition: x === null ? "transform .25s cubic-bezier(.2,.8,.2,1)" : "none" }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{children}</div>
    </div>
  );
}

function Stepper({ label, value, step, max, onChange }: { label: string; value: number; step: number; max: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(0, Math.round(v * 100) / 100)));
  return (
    <div className="step">
      <small>{label}</small>
      <div>
        <button onClick={() => set(value - step)} aria-label="Меньше"><Minus /></button>
        <input key={value} inputMode="decimal" defaultValue={value || ""} placeholder="0" aria-label={label}
          onBlur={e => set(parseFloat(e.target.value.replace(",", ".")) || 0)} onKeyDown={e => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
        <button onClick={() => set(value + step)} aria-label="Больше"><Plus /></button>
      </div>
    </div>
  );
}

function Library({ items, onPick, onInfo, fav, onFav }: { items: LibraryItem[]; onPick: (i: LibraryItem) => void; onInfo: (i: LibraryItem) => void; fav: string[]; onFav: (name: string) => void }) {
  const [q, setQ] = useState(""), [cat, setCat] = useState("Все"), [sub, setSub] = useState("Все");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter(i => (cat === "Все" || (cat === "Избранные" ? fav.includes(i.name) : i.category === cat && (sub === "Все" || tagsOf(i).includes(sub)))) && (!s || `${i.name} ${i.nameEn ?? ""} ${i.muscle} ${i.equipment}`.toLowerCase().includes(s)));
  }, [items, q, cat, sub, fav]);
  return (
    <>
      <label className="search"><Search /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Название, мышца, инвентарь" /></label>
      <div className="chips">{["Все", "Избранные", ...CATS.slice(1)].map(c => <button key={c} className={cat === c ? "on" : ""} onClick={() => { setCat(c); setSub("Все"); }}>{c === "Избранные" ? "★ Избранные" : c}</button>)}</div>
      {SUBS[cat] && <div className="chips sub">{["Все", ...SUBS[cat]].map(g => <button key={g} className={sub === g ? "on" : ""} onClick={() => setSub(g)}>{g}</button>)}</div>}
      <ul className="list">
        {list.slice(0, 60).map(i => (
          <li className="lwrap" key={i.name}>
            <button className="lrow" onClick={() => onPick(i)}><Pic m={itemMedia(i)} /><span><b>{i.name}</b><small>{i.muscle} · {i.equipment}</small></span></button>
            <button className={`ibtn${fav.includes(i.name) ? " on" : ""}`} aria-label="Избранное" onClick={() => onFav(i.name)}><Star fill={fav.includes(i.name) ? "currentColor" : "none"} /></button>
            <InfoBtn onClick={() => onInfo(i)} />
          </li>
        ))}
      </ul>
      {!list.length && <p className="hint">{cat === "Избранные" ? "Нажми на звёздочку у упражнения, и оно появится здесь." : "Ничего не найдено"}</p>}
      {list.length > 60 && <p className="hint">Показаны первые 60 из {list.length}. Уточни поиск.</p>}
    </>
  );
}

export default function HomePage() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<"today" | "prog" | "lib" | "food" | "body" | "hist" | "me">("today");
  const [programs, setPrograms] = useState<Prog[]>([]);
  const [activeId, setActiveId] = useState("");
  const [cal, setCal] = useState(() => ({ y: new Date().getFullYear(), m: new Date().getMonth() }));
  const [sel, setSel] = useState(() => ymd(new Date()));
  const [editId, setEditId] = useState<string | null>(null);
  const [swipeId, setSwipeId] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [open, setOpen] = useState(false);
  const [rest, setRest] = useState<{ end: number; len: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [kg, setKg] = useState(0), [reps, setReps] = useState(8);
  const [picker, setPicker] = useState<Picker>(null);
  const [detail, setDetail] = useState<{ name: string; muscle: string; equipment: string; tip?: string; desc?: string; instructions?: string[]; m?: string[]; tags?: string[] } | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [updatePlan, setUpdatePlan] = useState(true);
  const [history, setHistory] = useState<any[]>([]);
  const [openId, setOpenId] = useState("");
  const [toast, setToast] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [cfg, setCfg] = useState<Cfg>(DEFAULT_CFG);
  const [obp, setObp] = useState<Profile>(DEFAULT_PROFILE);
  const [onb, setOnb] = useState(false), [pLoaded, setPLoaded] = useState(false);
  const [me, setMe] = useState<{ name: string | null; image: string | null } | null>(null), [authOk, setAuthOk] = useState(true);
  const [swapOpen, setSwapOpen] = useState(false), [swapPick, setSwapPick] = useState<number | null>(null);
  const [dtab, setDtab] = useState<"desk" | "course" | "cal">("desk"), [xpOpen, setXpOpen] = useState(false), [foodAdd, setFoodAdd] = useState(false);
  const [planSec, setPlanSec] = useState<"mine" | "me" | "lib">("mine"), [pDetail, setPDetail] = useState<Preset | null>(null);
  const [wDetail, setWDetail] = useState<{ k: number; date: string; idx: number; log?: LogItem } | null>(null);
  const [courseDone, setCourseDone] = useState<{ lvl: number; b: number; goal: Goal } | null>(null);

  const today = useMemo(() => ymd(new Date()), []);
  const prog = programs.find(p => p.id === activeId) ?? programs[0];
  const ep = programs.find(p => p.id === editId);
  const lib = useMemo(() => {
    const m = new Map<string, LibraryItem>();
    exerciseLibrary.forEach(i => m.set(i.name.trim().toLowerCase(), i));
    return [...m.values()];
  }, []);
  const prevMap = useMemo(() => {
    const m: Record<string, { kg: string; reps: string }[]> = {};
    for (const w of history) {
      const g: Record<string, any[]> = {};
      for (const s of w.sets ?? []) if (s.completed && s.setType === "working") (g[s.exerciseName] ??= []).push(s);
      for (const n in g) if (!m[n]) m[n] = g[n].map(s => ({ kg: String(s.weight), reps: String(s.reps) }));
    }
    return m;
  }, [history]);
  const doneDays = useMemo(() => new Set(history.map(w => ymd(new Date(w.startedAt)))), [history]);

  const loadHistory = () => fetch("/api/workouts").then(r => (r.ok ? r.json() : [])).then(d => setHistory(Array.isArray(d) ? d : [])).catch(() => {});
  const flush = async () => {
    try {
      const q: any[] = JSON.parse(localStorage.getItem(PQ) || "[]"), left: any[] = [];
      for (const p of q) if (!(await send(p))) left.push(p);
      localStorage.setItem(PQ, JSON.stringify(left));
      if (left.length < q.length) loadHistory();
    } catch {}
  };

  useEffect(() => {
    let ps: Prog[] = [];
    try {
      const d = JSON.parse(localStorage.getItem(LS) || "null");
      if (d?.programs?.length) { ps = d.programs; setActiveId(d.activeId || ps[0].id); if (d.session) setSession(d.session); }
    } catch {}
    if (!ps.length) { ps = [fromPreset(CATALOG.find(x => x.id === "ul4") ?? CATALOG[0])]; setActiveId(ps[0].id); }
    setPrograms(ps); setReady(true);
  }, []);
  useEffect(() => {
    if (!pLoaded) return;
    if (me) { flush(); loadHistory(); } else setHistory(loadLocal());
  }, [pLoaded, me]);
  useEffect(() => { if (ready) localStorage.setItem(LS, JSON.stringify({ programs, activeId, session })); }, [ready, programs, activeId, session]);
  const active = !!session || !!rest;
  useEffect(() => { if (!active) return; const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, [active]);
  useEffect(() => { if (rest && now >= rest.end) { navigator.vibrate?.(200); setRest(null); } }, [now, rest]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(""), 2800); return () => clearTimeout(id); }, [toast]);
  useEffect(() => {
    if (!swipeId) return;
    const h = (e: PointerEvent) => { if (!(e.target as Element).closest?.(".swipe-del")) setSwipeId(""); };
    document.addEventListener("pointerdown", h);
    return () => document.removeEventListener("pointerdown", h);
  }, [swipeId]);

  const ex = session?.ex[session.cur];
  const si = ex ? ex.sets.findIndex(s => !s.done) : -1;
  const pg: Profile | null = profile && prog?.goal ? { ...profile, goal: prog.goal } : profile;
  const ecfg = mergeCfg(cfg, prog?.goal ?? profile?.goal ?? "mass", prog?.course?.n ?? 0);
  const sg = ex ? suggest(ex, Math.max(si, 0), prevMap[ex.name], pg, ecfg) : null;
  const partner = ex?.sg && session ? session.ex.find(e => e.id !== ex.id && e.sg === ex.sg) : undefined;
  useEffect(() => {
    if (!ex || si < 0 || !sg) return;
    const last = [...ex.sets].reverse().find(s => s.done), cs = ex.sets[si];
    setKg(Number(cs.kg || last?.kg) || sg.kg); setReps(Number(cs.reps || last?.reps) || sg.reps);
  }, [ex?.id, si, profile, cfg.step]);

  useEffect(() => {
    if (!ready) return;
    let p: Profile | null = null, c = DEFAULT_CFG;
    try {
      const d = JSON.parse(localStorage.getItem("iron-log-profile") || "null");
      if (d) { p = d.profile ?? null; c = { ...DEFAULT_CFG, ...d.cfg }; }
    } catch {}
    setProfile(p); setCfg(c);
    const a = new URLSearchParams(location.search).get("auth");
    if (a) { setToast(`Не удалось войти через Яндекс (${a})`); window.history.replaceState(null, "", "/"); }
    fetch("/api/me").then(r => (r.ok ? r.json() : null)).then(d => {
      if (d) { setAuthOk(!!d.authOk); setMe(d.user); if (d.user && d.profile) { p = d.profile; setProfile(d.profile); if (d.settings) setCfg({ ...DEFAULT_CFG, ...d.settings }); } }
    }).catch(() => {}).finally(() => { setPLoaded(true); if (!p) setOnb(true); });
  }, [ready]);
  useEffect(() => {
    if (!pLoaded) return;
    localStorage.setItem("iron-log-profile", JSON.stringify({ profile, cfg }));
    if (!me) return;
    const id = setTimeout(() => fetch("/api/me", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profile, settings: cfg }) }).catch(() => {}), 800);
    return () => clearTimeout(id);
  }, [profile, cfg, pLoaded, me]);

  const nutri = useNutri(!!me, ready);
  useEffect(() => { applyTheme(cfg.theme); }, [cfg.theme]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);
  const upd = (fn: (s: Session) => Session) => setSession(s => (s ? fn(s) : s));
  const patchEx = (id: string, fn: (e: Ex) => Ex) => upd(s => ({ ...s, ex: s.ex.map(e => (e.id === id ? fn(e) : e)) }));
  const setProg = (id: string, fn: (p: Prog) => Prog) => setPrograms(ps => ps.map(p => (p.id === id ? fn(p) : p)));
  const startFor = (p: Prog, idx: number) => {
    const d = p.days[idx]; if (!d?.ex.length) return setToast("В этом дне нет упражнений");
    setSession({ key: `s-${crypto.randomUUID()}`, startedAt: new Date().toISOString(), progId: p.id, dayIdx: idx, title: d.title, ex: fixSg(d.ex).map(x => mkEx(x, ecfg.sets)), cur: 0 }); setOpen(true);
  };
  const record = () => {
    if (!session || !ex || si < 0 || reps < 1) return;
    const sets = ex.sets.map((s, i) => (i === si ? { ...s, kg: String(kg), reps: String(reps), done: true } : s));
    patchEx(ex.id, e => ({ ...e, sets }));
    const un = (e: Ex) => (e.id === ex.id ? sets : e.sets).some(x => !x.done), cur = session.cur, n = session.ex.length;
    // Суперсет: записали подход первого, сразу переходим ко второму без отдыха. Записали второй: возвращаемся к первому и запускаем отдых
    if (partner && sets.filter(x => x.done).length > partner.sets.filter(x => x.done).length && partner.sets.some(x => !x.done)) {
      const pi = session.ex.indexOf(partner); setTimeout(() => upd(s => ({ ...s, cur: pi })), 450); return;
    }
    setRest({ end: Date.now() + ecfg.rest * 1000, len: ecfg.rest });
    let tgt = -1;
    if (partner) { const pair = session.ex.indexOf(ex) < session.ex.indexOf(partner) ? [ex, partner] : [partner, ex], f = pair.find(un); if (f) tgt = session.ex.indexOf(f); }
    if (tgt < 0 && !un(ex) && !(partner && un(partner))) {
      for (let k = 1; k <= n && tgt < 0; k++) { const c = (cur + k) % n; if (c !== cur && un(session.ex[c])) tgt = c; }
      if (tgt < 0) { setTimeout(() => setFinishOpen(true), 450); return; }
    }
    if (tgt >= 0 && tgt !== cur) setTimeout(() => upd(s => ({ ...s, cur: tgt })), 450);
  };
  // в суперсете подходы добавляются и убираются у обоих упражнений сразу: их число всегда равно
  const pairIds = (e: Ex) => new Set([e.id, ...(partner ? [partner.id] : [])]);
  const addSet = () => ex && upd(s => { const ids = pairIds(ex); return { ...s, ex: s.ex.map(e => (ids.has(e.id) ? { ...e, sets: [...e.sets, mkSet()] } : e)) }; });
  const rmSet = () => ex && upd(s => { const ids = pairIds(ex); return { ...s, ex: s.ex.map(e => (ids.has(e.id) ? { ...e, sets: e.sets.slice(0, -1) } : e)) }; });
  const canRm = !!ex && ex.sets.length > 1 && !ex.sets[ex.sets.length - 1].done && (!partner || (partner.sets.length > 1 && !partner.sets[partner.sets.length - 1].done));
  // правки упражнений дня в программе; после каждой правки проверяем, что суперсеты — это пары соседей
  const edDay = (pid: string, di: number, fn: (xs: Tpl[]) => Tpl[]) => setProg(pid, p => ({ ...p, days: p.days.map((d, k) => (k === di ? { ...d, ex: fixSg(fn(d.ex)) } : d)) }));
  const changeNs = (pid: string, di: number, i: number, dlt: number) => edDay(pid, di, xs => {
    const j = partnerIdx(xs, i), n = Math.min(8, Math.max(1, (xs[i].ns ?? ecfg.sets) + dlt));
    return xs.map((e, k) => (k === i || k === j ? { ...e, ns: n } : e));
  });
  const toggleLink = (pid: string, di: number, i: number) => edDay(pid, di, xs => {
    const a = xs[i], b = xs[i + 1];
    if (!a || !b) return xs;
    if (a.sg && a.sg === b.sg) return xs.map((e, k) => (k === i || k === i + 1 ? { ...e, sg: undefined } : e));
    if (a.sg || b.sg) return xs;
    const g = uid(), n = Math.max(a.ns ?? ecfg.sets, b.ns ?? ecfg.sets);
    return xs.map((e, k) => (k === i || k === i + 1 ? { ...e, sg: g, ns: n } : e));
  });
  const pick = (i: LibraryItem) => {
    const [img, img2] = itemMedia(i) ?? [], tp: Tpl = { ...t(i.name, i.muscle, i.equipment), img, img2 };
    if (picker?.mode === "plan" && picker.progId) setProg(picker.progId, p => ({ ...p, days: p.days.map((d, k) => (k === picker.dayIdx ? { ...d, ex: [...d.ex, tp] } : d)) }));
    else if (picker?.mode === "replace") patchEx(picker.id!, e => ({ ...e, ...tp, sets: e.sets.map(x => ({ ...x, kg: "", reps: "", done: false })) }));
    else upd(s => ({ ...s, ex: [...s.ex, mkEx(tp, ecfg.sets)] }));
    setPicker(null);
  };
  const finish = async () => {
    if (!session) return;
    const done = session.ex.map(e => ({ ...e, sets: e.sets.filter(s => s.done) })).filter(e => e.sets.length);
    if (updatePlan) setProg(session.progId, p => ({ ...p, days: p.days.map((d, i) => (i === session.dayIdx ? { ...d, ex: session.ex.map(({ name, muscle, equipment, img, img2, sg: g, ns, sets }) => ({ name, muscle, equipment, img, img2, sg: g, ns: ns !== undefined || sets.length !== ecfg.sets ? sets.length : undefined })) } : d)) }));
    let gained = 0;
    const allN = session.ex.reduce((a, e) => a + e.sets.length, 0), doneSets = done.reduce((a, e) => a + e.sets.length, 0);
    if (doneSets) {
      const fullEx = session.ex.filter(e => e.sets.length && e.sets.every(x => x.done)).length, xp = workoutXp(doneSets, fullEx, allN);
      const item: LogItem = { date: ymd(new Date(session.startedAt)), idx: session.dayIdx, title: session.title, full: doneSets / allN >= 0.8, sets: doneSets, of: allN, xp, ex: done.map(e => [e.name, e.sets.map(x => `${x.kg}×${x.reps}`).join(" · ")] as [string, string]) };
      const pr = programs.find(p => p.id === session.progId);
      if (pr) {
        const c0: Course = pr.course ?? { n: 0, log: [], prev: [] }, log = [...c0.log, item], lvl0 = c0.lvl0 ?? lvlOf(cfg.game.base + nx);
        const fin = log.filter(l => l.full).length >= 30;
        let base = cfg.game.base + xp;
        if (fin && lvl0 < MAX_LVL) base = Math.max(base, T(lvl0 + 1) - nx); // 30-я тренировка гарантированно поднимает уровень
        gained = xp;
        setProg(pr.id, p => ({ ...p, q: item.full && session.dayIdx === (p.q ?? 0) ? ((p.q ?? 0) + 1) % (p.days.length || 1) : p.q ?? 0, course: fin ? { n: c0.n + 1, log: [], prev: [...c0.prev, { n: c0.n, log }], lvl0: lvlOf(base + nx) } : { ...c0, log, lvl0 } }));
        setCfg({ ...cfg, game: { base } });
        if (fin) setCourseDone({ lvl: lvlOf(base + nx), b: c0.n + 1, goal: profile?.goal ?? "mass" });
      }
    }
    if (done.length) {
      const payload = { sessionKey: session.key, title: session.title, programSlug: session.progId, startedAt: session.startedAt, finishedAt: new Date().toISOString(), note: "",
        exercises: done.map((e, i) => ({ name: e.name, exerciseOrder: i, note: "", sets: e.sets.map((s, o) => ({ setType: "working", weight: Number(s.kg) || 0, reps: Number(s.reps) || 0, completed: true, order: o })) })) };
      if (!me) { if (saveLocal(payload)) { setHistory(loadLocal()); setToast(`Тренировка сохранена на устройстве${gained ? ` · +${gained} XP` : ""}`); } else setToast("Не удалось сохранить: нет места в хранилище браузера"); }
      else if (await send(payload)) { await loadHistory(); setToast(`Тренировка сохранена${gained ? ` · +${gained} XP` : ""}`); }
      else { localStorage.setItem(PQ, JSON.stringify([...JSON.parse(localStorage.getItem(PQ) || "[]"), payload])); setToast("Нет связи — сохраню позже"); }
    }
    setSession(null); setOpen(false); setFinishOpen(false); setRest(null); setTab("hist");
  };
  const newProg = () => { const p: Prog = { id: uid(), title: "Моя программа", cycle: [...TTRTTRR], start: monday(new Date()), days: [{ title: "День 1", ex: [] }] }; setPrograms(ps => [...ps, p]); setActiveId(p.id); setEditId(p.id); };
  const addPreset = (pr: Preset) => { const p = fromPreset(pr); setPrograms(ps => [...ps, p]); setActiveId(p.id); setToast(`«${p.title}» добавлена и выбрана`); };

  if (!ready || !prog) return <main className="app" />;

  const elapsed = session ? Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000)) : 0;
  const allSets = session?.ex.flatMap(e => e.sets) ?? [];
  const doneN = allSets.filter(s => s.done).length;
  const left = rest ? Math.max(0, Math.ceil((rest.end - now) / 1000)) : 0;
  const week = history.filter(w => Date.now() - new Date(w.startedAt).getTime() < 7 * 864e5);
  const selN = dnum(sel);
  const selPlan = planOv(prog, sel), selDay = prog.days[selPlan.idx], sch = planOv(prog, sel, false), aheadSel = ahead(prog, sel);
  const selShort = new Date(selN * 864e5).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });
  const crs: Course = prog.course ?? { n: 0, log: [], prev: [] };
  const fullLog = crs.log.filter(l => l.full), todayFull = fullLog.some(l => l.date === today), todayPlan = planOv(prog, today);
  const upc = (cnt: number) => {
    const out: { date: string; idx: number; k: number }[] = [];
    const n0 = dnum(today) + (todayFull ? 1 : 0);
    for (let i = 0; out.length < cnt && i < 400; i++) { const ds = ymdN(n0 + i), pl = planOv(prog, ds); if (pl.train) out.push({ date: ds, idx: pl.idx, k: fullLog.length + out.length + 1 }); }
    return out;
  };
  const dl = (ds: string) => (ds === today ? "сегодня" : ds === ymdN(dnum(today) + 1) ? "завтра" : new Date(dnum(ds) * 864e5).toLocaleDateString("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" }));
  const tgtKcal = (ds: string) => (profile ? targets(profile, cfg, (prog.cycle.filter(Boolean).length / prog.cycle.length) * 7, planOv(prog, ds).train).kcal : null);
  const nx = nutriXp(nutri.nut.diary, today, tgtKcal), totalXp = cfg.game.base + nx, lvl = lvlOf(totalXp), inLvl = totalXp - T(lvl), span = need(lvl);
  const te = nutri.nut.diary[today] ?? [], nToday = dayXp(te.length, te.reduce((a, e) => a + (e.k * e.g) / 100, 0), tgtKcal(today));
  const gl: Goal = prog.goal ?? profile?.goal ?? "mass", lname = levelName(cfg, lvl);
  const perWeekV = (prog.cycle.filter(Boolean).length / prog.cycle.length) * 7;
  const tNow = profile ? targets(profile, cfg, perWeekV, todayPlan.train) : null;
  const eat = te.reduce((a, e) => ({ k: a.k + (e.k * e.g) / 100, p: a.p + (e.p * e.g) / 100, f: a.f + (e.f * e.g) / 100, c: a.c + (e.c * e.g) / 100 }), { k: 0, p: 0, f: 0, c: 0 });
  const weekDays = Array.from({ length: 7 }, (_, i) => ymdN(dnum(monday(new Date())) + i));
  const ringOf = (pct: number) => <span className="ring" style={{ ["--p" as string]: pct }}><em>{pct}%</em></span>;
  const showInfo = (name: string, muscle = "", equipment = "") => {
    const i = lib.find(x => x.name === name);
    setDetail({ name, muscle: i?.muscle ?? muscle, equipment: i?.equipment ?? equipment, tip: i?.tip, desc: i?.description, instructions: i?.instructions, m: i ? itemMedia(i) : LOCAL_MEDIA[name], tags: i ? tagsOf(i) : [] });
  };
  const showInfoItem = (i: LibraryItem) => showInfo(i.name, i.muscle, i.equipment);
  const favs = nutri.nut.favs;
  const toggleFav = (name: string) => nutri.setNut(n => ({ ...n, favs: n.favs.includes(name) ? n.favs.filter(x => x !== name) : [...n.favs, name] }));
  const logout = () => fetch("/api/auth/logout", { method: "POST" }).then(() => location.reload());
  const mOf = (n: string) => { const i = lib.find(x => x.name === n); return LOCAL_MEDIA[n] ?? (i ? itemMedia(i) : undefined); };
  const closeSwap = () => { setSwapOpen(false); setSwapPick(null); };
  const chooseDay = (k: number) => {
    if ((k >= 0 && sch.train && sch.idx === k) || (k < 0 && !sch.train)) { setProg(prog.id, p => { const ov = { ...(p.ov ?? {}) }; delete ov[sel]; return { ...p, ov }; }); closeSwap(); }
    else setSwapPick(k);
  };
  // shift: меняет очередь (выбранная тренировка становится ближайшей на этой дате, дальше по порядку); без shift правится только этот день
  const applyDay = (k: number, shift: boolean) => {
    const D = prog.days.length || 1;
    setProg(prog.id, p => {
      const ov = { ...(p.ov ?? {}) };
      let q = p.q ?? 0;
      if (k < 0) { ov[sel] = -1; if (shift) q = (q + 1) % D; }
      else if (!shift) ov[sel] = k;
      else { if (!cyc(p, selN)) ov[sel] = k; else delete ov[sel]; q = (((k - ahead(p, sel)) % D) + D) % D; }
      return { ...p, ov, q };
    });
    closeSwap();
  };
  let nextN = selN; for (let i = 1; i <= 30 && !planOv(prog, ymdN(nextN)).train; i++) nextN = selN + i;
  const nextPlan = planOv(prog, ymdN(nextN));
  const lead = (new Date(cal.y, cal.m, 1).getDay() + 6) % 7, dim = new Date(cal.y, cal.m + 1, 0).getDate();
  const cells = Array.from({ length: lead + dim }, (_, i) => (i < lead ? 0 : i - lead + 1));
  const moveCal = (d: number) => setCal(c => { const x = new Date(c.y, c.m + d, 1); return { y: x.getFullYear(), m: x.getMonth() }; });
  const sels = new Date(selN * 864e5 + new Date().getTimezoneOffset() * 0).toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const tabs = [["today", "Сегодня", <Dumbbell key="a" />], ["prog", "Планы", <CalendarDays key="p" />], ["lib", "Упражнения", <BookOpen key="b" />], ["food", "Питание", <Utensils key="f" />], ["body", "Прогресс", <TrendingUp key="r" />]] as const;

  return (
    <main className="app">
      <div className="topbar">
        <button className="me-btn" onClick={() => setTab(tab === "hist" ? "today" : "hist")} aria-label={tab === "hist" ? "Закрыть историю" : "История тренировок"}>{tab === "hist" ? <X /> : <Clock />}</button>
        <button className="me-btn" onClick={() => setTab(tab === "me" ? "today" : "me")} aria-label={tab === "me" ? "Закрыть профиль" : "Профиль"}>{tab === "me" ? <X /> : me?.image ? <img src={me.image} alt="" /> : <UserRound />}</button>
      </div>
      <div className="view" key={tab}>
      {tab === "today" && <>
        <p className="date">{new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1>Сегодня</h1>
        {session && !open && <button className="resume" onClick={() => setOpen(true)}><span><b>Тренировка идёт</b><small>{session.title} · {fmtLong(elapsed)} · {doneN}/{allSets.length}</small></span><span className="btn sm">Продолжить</span></button>}
        <div className="chips dtabs">{([["desk", "Рабочий стол"], ["course", "Тренировки"], ["cal", "Календарь"]] as const).map(([k, l]) => <button key={k} className={dtab === k ? "on" : ""} onClick={() => setDtab(k)}>{l}</button>)}</div>

        {dtab === "desk" && <>
          <button className="prep" onClick={() => setTab("me")}>Подготовка: <b>{profile ? LEVELS[profile.level] : "не указана"}</b><ChevronRight /></button>
          <button className="lvl" onClick={() => setXpOpen(true)}>
            <div className="lvl-h"><b>Уровень {lvl} · {lname}</b><small>{lvl >= MAX_LVL ? "максимум" : `${Math.round(inLvl)} / ${span} XP`}</small></div>
            <div className="meter"><i style={{ width: `${lvl >= MAX_LVL ? 100 : Math.min(100, (inLvl / span) * 100)}%`, background: levelGrad(lvl) }} /></div>
          </button>
          <div className="banner" onClick={() => setDtab("course")}>
            <small>Курс {crs.n + 1} · {profile ? GOALS[profile.goal] : "Для зала"}</small>
            <b>{prog.title}</b>
            <small>30 тренировок · цикл {prog.cycle.map(c => (c ? "Т" : "О")).join(" ")}</small>
            <small>Выполнено: {fullLog.length} из 30</small>
          </div>
          <button className="link" onClick={() => setTab("prog")}>Сменить программу</button>
          <h3 className="sec">Следующие тренировки</h3>
          {upc(3).map((u, i) => {
            const live = !!session && i === 0 && u.date === today, pct = live ? Math.round((doneN / Math.max(1, allSets.length)) * 100) : 0;
            return <button key={u.date} className="wrow" onClick={() => setWDetail({ k: u.k, date: u.date, idx: u.idx })}>{ringOf(pct)}<span className="wt"><small>{u.k} тренировка · {dl(u.date)}</small><b>{prog.days[u.idx]?.title}</b></span>{i === 0 && <i className="dot" />}</button>;
          })}
          {!upc(1).length && <p className="hint">В программе нет тренировочных дней. Настрой расписание в «Планах».</p>}
          {cfg.desk.cal && <section className="card">
            <div className="card-h"><b>Эта неделя</b><button className="link" onClick={() => setDtab("cal")}>Календарь</button></div>
            <div className="ws">
              {weekDays.map((ds, i) => {
                const pl = planOv(prog, ds);
                return (
                  <button key={ds} className={`wd ${pl.train ? "t" : "r"}${ds === today ? " today" : ""}${doneDays.has(ds) ? " ok" : ""}${pl.ov ? " ov" : ""}`}
                    onClick={() => { setSel(ds); const d0 = new Date(`${ds}T00:00`); setCal({ y: d0.getFullYear(), m: d0.getMonth() }); setDtab("cal"); }}>
                    <small>{WD[i]}</small><b>{Number(ds.slice(8))}</b><em>{pl.train ? (prog.days[pl.idx]?.title ?? "·") : "отдых"}</em>
                  </button>
                );
              })}
            </div>
          </section>}
          {cfg.desk.food && <section className="card">
            <div className="card-h">
              <button className="fc-l" onClick={() => setTab("food")}><small>Питание сегодня</small><div className="fc-k"><b>{Math.round(eat.k)}</b><span>{tNow ? ` из ${tNow.kcal} ккал` : " ккал"}</span></div></button>
              <button className="btn sm" onClick={() => { setFoodAdd(true); setTab("food"); }}><Plus /> Добавить</button>
            </div>
            <div className="meter"><i style={{ width: tNow ? `${Math.min(100, (eat.k / tNow.kcal) * 100)}%` : "0%" }} /></div>
            {tNow ? <small className="fc-m">Б {Math.round(eat.p)}/{tNow.prot} · Ж {Math.round(eat.f)}/{tNow.fat} · У {Math.round(eat.c)}/{tNow.carb} г</small>
              : <button className="link" onClick={() => setOnb(true)}>Заполнить параметры, чтобы видеть цель</button>}
          </section>}
          {fullLog.length > 0 && <>
            <h3 className="sec">Выполнено</h3>
            {fullLog.slice(-3).reverse().map(l => { const k = fullLog.indexOf(l) + 1; return <button key={l.date + k} className="wrow done" onClick={() => setWDetail({ k, date: l.date, idx: l.idx, log: l })}><span className="ring ok"><em><Check /></em></span><span className="wt"><small>{k} тренировка · {dl(l.date)}</small><b>{l.title}</b></span><small>+{l.xp} XP</small></button>; })}
          </>}
        </>}

        {dtab === "course" && <>
          <section className="card">
            <small>Курс {crs.n + 1} · {profile ? GOALS[profile.goal] : "Для зала"}</small>
            <h2>{prog.title}</h2>
            <small>Выполнено {fullLog.length} из 30</small>
            <div className="meter"><i style={{ width: `${(fullLog.length / 30) * 100}%` }} /></div>
            <p className="hint left">Блок {crs.n + 1}: {ecfg.sets} подх. · {ecfg.reps[gl][0]}–{ecfg.reps[gl][1]} повторений · отдых {ecfg.rest} с. После 30-й тренировки программа перестроится, а уровень вырастет.</p>
          </section>
          {fullLog.map((l, i) => <button key={l.date + i} className="wrow done" onClick={() => setWDetail({ k: i + 1, date: l.date, idx: l.idx, log: l })}><span className="ring ok"><em><Check /></em></span><span className="wt"><small>{i + 1} тренировка · {dl(l.date)}</small><b>{l.title}</b></span><small>+{l.xp} XP</small></button>)}
          {upc(30 - fullLog.length).map((u, i) => <button key={u.date} className="wrow fut" onClick={() => setWDetail({ k: u.k, date: u.date, idx: u.idx })}>{ringOf(0)}<span className="wt"><small>{u.k} тренировка · {dl(u.date)}</small><b>{prog.days[u.idx]?.title}</b></span>{i === 0 && <i className="dot" />}</button>)}
          {crs.prev.map(pc => <details className="card" key={pc.n}><summary>Курс {pc.n + 1} · {pc.log.filter(l => l.full).length} из 30</summary><ul className="list">{pc.log.map((l, i) => <li key={i} className="prow"><div><b>{l.title}</b><small>{l.date} · {l.sets}/{l.of} подходов · +{l.xp} XP</small></div></li>)}</ul></details>)}
        </>}

        {dtab === "cal" && <>
          <button className="progbar" onClick={() => setTab("prog")}><span><small>Программа</small><b>{prog.title}</b></span><span className="link">Сменить</span></button>
        <section className="card cal">
          <div className="cal-h"><button className="icon" onClick={() => moveCal(-1)} aria-label="Назад"><ChevronLeft /></button><b>{new Date(cal.y, cal.m, 1).toLocaleDateString("ru-RU", { month: "long", year: "numeric" })}</b><button className="icon" onClick={() => moveCal(1)} aria-label="Вперёд"><ChevronRight /></button></div>
          <div className="cal-g">{WD.map(w => <small key={w}>{w}</small>)}
            {cells.map((d, i) => {
              if (!d) return <span key={i} />;
              const ds = `${cal.y}-${pad(cal.m + 1)}-${pad(d)}`, pl = planOv(prog, ds);
              return <button key={i} className={`day ${pl.train ? "t" : "r"}${ds === today ? " today" : ""}${ds === sel ? " sel" : ""}${pl.ov ? " ov" : ""}`} onClick={() => setSel(ds)}>{d}{doneDays.has(ds) && <i />}</button>;
            })}
          </div>
          <div className="legend"><span><i className="lt" />тренировка</span><span><i className="lr" />отдых</span><span><i className="ld" />выполнено</span><span><i className="lo" />изменено</span></div>
        </section>
        <section className="card" key={sel}>
          <div className="card-h"><div><small className="cap">{sels}</small><h2>{selPlan.train && selDay ? selDay.title : selPlan.train ? "Тренировка пропущена" : "День отдыха"}</h2></div>
            <button className="link" onClick={() => setSwapOpen(true)}>Изменить</button></div>
          {selPlan.train && selDay
            ? <ul className="list">{selDay.ex.map((x, i) => <li className={`prow ${ssClass(selDay.ex, i)}`} key={x.name + i}><Pic m={media(x)} /><div><b>{x.name}</b><small>{x.muscle} · {x.equipment}</small></div><InfoBtn onClick={() => showInfo(x.name, x.muscle, x.equipment)} /></li>)}</ul>
            : <p className="hint left">{selPlan.train ? "Эта тренировка по графику не была выполнена." : `Следующая тренировка: ${prog.days[nextPlan.idx]?.title ?? "—"}`}</p>}
          {sel !== today && <p className="hint left">Начать можно только сегодняшнюю тренировку. <button className="link" onClick={() => { setSel(today); setCal({ y: new Date().getFullYear(), m: new Date().getMonth() }); }}>К сегодня</button></p>}
        </section>
        </>}

        {dtab === "desk" && !session && todayPlan.train && !todayFull && <div className="cta"><button className="btn wide" onClick={() => startFor(prog, todayPlan.idx)}>Начать тренировку</button></div>}
        {dtab === "cal" && !session && sel === today && <div className="cta">{selPlan.train
          ? <button className="btn wide" onClick={() => startFor(prog, selPlan.idx)}>Начать тренировку</button>
          : <button className="btn wide" onClick={() => setSwapOpen(true)}>Выбрать тренировку</button>}</div>}
      </>}

      {tab === "prog" && <>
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
      </>}

      {tab === "lib" && <>
        <h1>Упражнения</h1>
        <Library items={lib} onPick={showInfoItem} onInfo={showInfoItem} fav={favs} onFav={toggleFav} />
        <p className="hint">Изображения упражнений: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">free-exercise-db</a> (общественное достояние)</p>
      </>}

      {tab === "food" && <FoodView profile={profile} cfg={cfg} setCfg={setCfg} perWeek={(prog.cycle.filter(Boolean).length / prog.cycle.length) * 7} trainOn={ds => planOv(prog, ds).train} nutri={nutri} onProfile={() => setOnb(true)} openAdd={foodAdd} onOpened={() => setFoodAdd(false)} />}

      {tab === "body" && <BodyView body={nutri.nut.body} setNut={nutri.setNut} history={history} onWeight={w => setProfile(p => (p ? { ...p, weight: w } : p))} />}

      {tab === "me" && <>
        <h1>Профиль</h1>
        <section className="card acc">
          {me ? <><Who me={me} /><button className="btn ghost wide" onClick={logout}>Выйти</button></>
            : <><b>Гость</b><small>Данные хранятся на этом устройстве. Войди, чтобы привязать профиль к аккаунту.</small><a className="btn wide" href="/api/auth/yandex">Войти через Яндекс</a>{!authOk && <p className="hint left">Вход не настроен: добавь YANDEX_CLIENT_ID и YANDEX_CLIENT_SECRET в .env</p>}</>}
        </section>
        <h3 className="sec">Параметры</h3>
        <section className="card">
          <ProfileForm p={profile ?? DEFAULT_PROFILE} setP={setProfile} />
          {!profile && <button className="btn wide" onClick={() => setProfile(DEFAULT_PROFILE)}>Использовать эти параметры</button>}
        </section>
        <h3 className="sec">Настройки расчёта</h3>
        <section className="card"><SettingsForm p={profile} cfg={cfg} setCfg={setCfg} /></section>
        <h3 className="sec">Отображать на рабочем столе</h3>
        <section className="card"><DeskForm cfg={cfg} setCfg={setCfg} /></section>
        <h3 className="sec">Оформление</h3>
        <section className="card"><ThemeForm theme={cfg.theme} setTheme={theme => setCfg({ ...cfg, theme })} /></section>
        <h3 className="sec">Названия уровней</h3>
        <section className="card"><LevelNames cfg={cfg} setCfg={setCfg} /></section>
      </>}

      {tab === "hist" && <>
        <h1>История</h1>
        <div className="stats"><div><b>{week.length}</b><small>за 7 дней</small></div><div><b>{week.reduce((n, w) => n + volume((w.sets ?? []).filter((s: any) => s.setType !== "warmup")), 0).toLocaleString("ru-RU")}</b><small>кг объём</small></div></div>
        {!history.length && <p className="hint">Пока пусто. Завершённые тренировки появятся здесь.</p>}
        {history.map(w => {
          const done = (w.sets ?? []).filter((s: any) => s.completed);
          const groups: Record<string, any[]> = {};
          done.forEach((s: any) => (groups[s.exerciseName] ??= []).push(s));
          const mins = w.finishedAt ? Math.round((new Date(w.finishedAt).getTime() - new Date(w.startedAt).getTime()) / 60000) : 0;
          return (
            <article className="card hist" key={w.id}>
              <button onClick={() => setOpenId(openId === w.id ? "" : w.id)}>
                <div><b>{w.title}</b><small>{new Date(w.startedAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })} · {done.length} подх.{mins > 0 && mins < 600 ? ` · ${mins} мин` : ""}</small></div>
                <span className="vol">{volume(done.filter((s: any) => s.setType !== "warmup")).toLocaleString("ru-RU")} кг</span>
              </button>
              {openId === w.id && <ul className="list">{Object.entries(groups).map(([n, ss]) => <li className="prow" key={n}><Pic m={mOf(n)} /><div><b>{n}</b><small>{ss.map((s: any) => `${s.weight}×${s.reps}`).join("  ·  ")}</small></div><InfoBtn onClick={() => showInfo(n)} /></li>)}</ul>}
            </article>
          );
        })}
      </>}
      </div>

      {!(session && open) && <nav className="tabbar">
        {tabs.map(([k, label, icon]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{icon}<span>{label}</span></button>)}
      </nav>}

      {session && open && ex && <div className="wk">
        <header className="wk-head">
          <button className="icon" onClick={() => setOpen(false)} aria-label="Свернуть"><ChevronLeft /></button>
          <div className="wk-t"><b>{session.title}</b><small>{fmtLong(elapsed)} · упражнение {session.cur + 1} из {session.ex.length}</small></div>
          <button className="icon" onClick={() => setListOpen(true)} aria-label="Список упражнений"><ListChecks /></button>
          <button className="btn sm" onClick={() => setFinishOpen(true)}>Завершить</button>
        </header>
        <div className="bar"><i style={{ width: `${allSets.length ? (doneN / allSets.length) * 100 : 0}%` }} /></div>
        <div className="strip">{(() => {
          const chip = (i: number) => { const e = session.ex[i], fin = e.sets.every(s => s.done); return <button key={e.id} className={`chip-ex${i === session.cur ? " cur" : ""}${fin ? " done" : ""}`} onClick={() => upd(s => ({ ...s, cur: i }))} aria-label={e.name}><Pic m={media(e)} />{fin && <Check />}</button>; };
          const out: ReactNode[] = [];
          for (let i = 0; i < session.ex.length; i++) { if (ssClass(session.ex, i).includes("ss-a")) { out.push(<div className="ss-grp" key={`g${i}`}>{chip(i)}{chip(i + 1)}</div>); i++; } else out.push(chip(i)); }
          return out;
        })()}</div>
        <div className="stage" key={ex.id}>
          <div className="hero"><Pic m={media(ex)} anim /><button className="hero-i" onClick={() => showInfo(ex.name, ex.muscle, ex.equipment)} aria-label="Техника"><Info /></button><button className={`hero-s${favs.includes(ex.name) ? " on" : ""}`} onClick={() => toggleFav(ex.name)} aria-label="Избранное"><Star fill={favs.includes(ex.name) ? "currentColor" : "none"} /></button></div>
          <div className="ex-title"><h2>{ex.name}</h2><small>{ex.muscle} · {ex.equipment}</small>{partner && <div className="ss-badge"><b>Суперсет</b><small>связано с: {partner.name}</small></div>}</div>
          <div className="pills">
            {ex.sets.map((s, i) => <button key={s.id} className={`pill${s.done ? " done" : ""}${i === si ? " cur" : ""}`} onClick={() => s.done && patchEx(ex.id, e => ({ ...e, sets: e.sets.map(x => (x.id === s.id ? { ...x, done: false } : x)) }))}>{s.done ? <Check /> : i + 1}</button>)}
            <button className="pill add" aria-label="Добавить подход" onClick={addSet}><Plus /></button>
          </div>
          <p className="prevline">{sg?.note}{prevMap[ex.name] ? ` · прошлый раз: ${prevMap[ex.name].map(p => `${p.kg}×${p.reps}`).join(" · ")}` : ""}</p>
          <div className="steppers"><Stepper label="Вес, кг" value={kg} step={cfg.step} max={500} onChange={setKg} /><Stepper label="Повторения" value={reps} step={1} max={100} onChange={setReps} /></div>
          <div className="tools">
            <button onClick={() => setPicker({ mode: "replace", id: ex.id })}>Заменить упражнение</button>
            {canRm && <button onClick={rmSet}>Убрать подход</button>}
          </div>
        </div>
        <footer className="wk-foot">
          {rest && <div className="rest" style={{ ["--p" as string]: `${(left / rest.len) * 100}%` }}>
            <span className="rl">Отдых</span><button onClick={() => setRest({ ...rest, end: rest.end - 15000 })}>−15</button><b>{fmt(left)}</b><button onClick={() => setRest({ ...rest, end: rest.end + 15000, len: rest.len + 15 })}>+15</button>
            <button className="icon" onClick={() => setRest(null)} aria-label="Пропустить отдых"><X /></button>
          </div>}
          <button className="btn wide big" onClick={record} disabled={si < 0 || reps < 1}>{si >= 0 ? `Записать подход ${si + 1}/${ex.sets.length}` : "Упражнение выполнено"}</button>
        </footer>
      </div>}

      {ep && <Sheet tall title="Программа" onClose={() => { setEditId(null); setSwipeId(""); }}>
        <input className="field" value={ep.title} onChange={e => setProg(ep.id, p => ({ ...p, title: e.target.value }))} aria-label="Название программы" />
        <h3 className="sec">Расписание</h3>
        <p className="hint left">Нажми на день цикла, чтобы переключить: Т — тренировка, О — отдых.</p>
        <div className="cycle">
          {ep.cycle.map((c, i) => <button key={i} className={c ? "t" : ""} onClick={() => setProg(ep.id, p => ({ ...p, cycle: p.cycle.map((v, k) => (k === i ? !v : v)) }))}><small>{ep.cycle.length === 7 ? WD[(((new Date(ep.start + "T00:00").getDay() + 6) % 7) + i) % 7] : i + 1}</small>{c ? "Т" : "О"}</button>)}
          <button className="ctl" aria-label="Добавить день цикла" onClick={() => setProg(ep.id, p => (p.cycle.length < 14 ? { ...p, cycle: [...p.cycle, false] } : p))}><Plus /></button>
          <button className="ctl" aria-label="Убрать день цикла" disabled={ep.cycle.length <= 2} onClick={() => setProg(ep.id, p => ({ ...p, cycle: p.cycle.slice(0, -1) }))}><Minus /></button>
        </div>
        <label className="frow">Начало цикла<input type="date" value={ep.start} onChange={e => e.target.value && setProg(ep.id, p => ({ ...p, start: e.target.value, rot: [] }))} /></label>
        <button className="link" onClick={() => setProg(ep.id, p => ({ ...p, start: monday(new Date()), rot: [] }))}>Начать цикл с понедельника этой недели</button>
        <h3 className="sec">Тренировочные дни</h3>
        <p className="hint left">Потяни упражнение справа налево, чтобы удалить. Кнопка «Связать в суперсет» между двумя соседними упражнениями объединяет их: подходы идут по очереди, отдых после пары, число подходов у пары одинаковое.</p>
        {ep.days.map((d, di) => (
          <div className="card" key={di}>
            <div className="day-h"><input className="field slim" value={d.title} onChange={e => setProg(ep.id, p => ({ ...p, days: p.days.map((x, k) => (k === di ? { ...x, title: e.target.value } : x)) }))} aria-label="Название дня" />
              {ep.days.length > 1 && <button className="icon danger" aria-label="Удалить день" onClick={() => setProg(ep.id, p => ({ ...p, days: p.days.filter((_, k) => k !== di) }))}><Trash2 /></button>}</div>
            <ul className="list">
              {d.ex.flatMap((x, i) => {
                const id = `${ep.id}-${di}-${x.name}-${i}`, nx2 = d.ex[i + 1];
                const row = <li key={id} className={ssClass(d.ex, i)}><SwipeRow open={swipeId === id} onOpen={() => setSwipeId(id)} onClose={() => setSwipeId("")}
                  onDelete={() => { setSwipeId(""); edDay(ep.id, di, xs => xs.filter((_, j) => j !== i)); }}>
                  <div className="prow"><Pic m={media(x)} /><div><b>{x.name}</b><small>{x.muscle} · {x.equipment}</small></div>
                    <span className="setc" onPointerDown={e => e.stopPropagation()}><button aria-label="Меньше подходов" onClick={() => changeNs(ep.id, di, i, -1)}><Minus /></button><b>{x.ns ?? ecfg.sets}×</b><button aria-label="Больше подходов" onClick={() => changeNs(ep.id, di, i, 1)}><Plus /></button></span>
                    <InfoBtn onClick={() => showInfo(x.name, x.muscle, x.equipment)} /></div></SwipeRow></li>;
                if (!nx2) return [row];
                const linked = !!x.sg && x.sg === nx2.sg, free = !x.sg && !nx2.sg;
                return [row, <li key={`${id}-l`} className={`lnk${linked ? " on ss ss-a ss-b" : ""}`}><button disabled={!linked && !free} onClick={() => toggleLink(ep.id, di, i)}>{linked ? <Link2Off /> : <Link2 />}{linked ? "Суперсет · разорвать" : "Связать в суперсет"}</button></li>];
              })}
            </ul>
            {!d.ex.length && <p className="hint left">Пока пусто</p>}
            <button className="btn ghost wide" onClick={() => setPicker({ mode: "plan", progId: ep.id, dayIdx: di })}><Plus /> Упражнение</button>
          </div>
        ))}
        <button className="btn ghost wide" onClick={() => setProg(ep.id, p => ({ ...p, days: [...p.days, { title: `День ${p.days.length + 1}`, ex: [] }] }))}><Plus /> Добавить день</button>
        {ep.id !== prog.id && <button className="btn wide" onClick={() => { setActiveId(ep.id); setEditId(null); }}>Сделать активной</button>}
        {programs.length > 1 && <button className="btn ghost wide danger" onClick={() => { const rest2 = programs.filter(p => p.id !== ep.id); setPrograms(rest2); if (activeId === ep.id) setActiveId(rest2[0].id); setEditId(null); }}>Удалить программу</button>}
      </Sheet>}
      {picker && <Sheet tall title={picker.mode === "replace" ? "Выбрать замену" : "Добавить упражнение"} onClose={() => setPicker(null)}><Library items={lib} onPick={pick} onInfo={showInfoItem} fav={favs} onFav={toggleFav} /></Sheet>}
      {detail && <Sheet title={detail.name} onClose={() => setDetail(null)}>
        <div className="demo"><Pic m={detail.m} anim /></div>
        <div className="fav-row"><p className="hint left">{detail.muscle} · {detail.equipment}</p>
          <button className={`fav-t${favs.includes(detail.name) ? " on" : ""}`} onClick={() => toggleFav(detail.name)}><Star fill={favs.includes(detail.name) ? "currentColor" : "none"} />{favs.includes(detail.name) ? "В избранном" : "В избранное"}</button></div>
        {detail.tags?.length ? <div className="qchips">{detail.tags.map(g => <span className="stag ok" key={g}>{g}</span>)}</div> : null}
        {detail.desc && <p className="desc">{detail.desc}</p>}
        {detail.instructions?.length ? <ol className="steps">{detail.instructions.map((x, i) => <li key={i}>{x}</li>)}</ol> : <p>{detail.tip || "Двигайся подконтрольно, в комфортной амплитуде."}</p>}
      </Sheet>}
      {listOpen && session && <Sheet title="Упражнения тренировки" onClose={() => setListOpen(false)}>
        <ul className="list">{session.ex.map((e, i) => { const n = e.sets.filter(s => s.done).length; return <li className={`prow tap ${ssClass(session.ex, i)}`} key={e.id} onClick={() => { upd(s => ({ ...s, cur: i })); setListOpen(false); }}><Pic m={media(e)} /><div><b>{e.name}</b><small>{n}/{e.sets.length} подходов</small></div><InfoBtn onClick={() => showInfo(e.name, e.muscle, e.equipment)} />{n === e.sets.length ? <Check className="okc" /> : i === session.cur ? <span className="tag">Сейчас</span> : null}</li>; })}</ul>
      </Sheet>}
      {finishOpen && session && <Sheet title="Завершить тренировку?" onClose={() => setFinishOpen(false)}>
        <div className="stats"><div><b>{doneN}</b><small>подходов</small></div><div><b>{volume(allSets).toLocaleString("ru-RU")}</b><small>кг объём</small></div><div><b>{fmtLong(elapsed)}</b><small>время</small></div></div>
        {doneN < allSets.length && <p className="hint left">Невыполненные подходы не попадут в историю.</p>}
        <label className="opt"><input type="checkbox" checked={updatePlan} onChange={e => setUpdatePlan(e.target.checked)} /> Обновить состав дня в программе</label>
        <button className="btn wide" onClick={finish}>Сохранить и завершить</button>
        <button className="btn ghost wide danger" onClick={() => { setSession(null); setOpen(false); setFinishOpen(false); setRest(null); }}>Отменить без сохранения</button>
      </Sheet>}
      {wDetail && (() => {
        const d = prog.days[wDetail.idx], lg = wDetail.log, can = !lg && wDetail.date === today && !session && !todayFull && todayPlan.train;
        return (
          <Sheet tall title={`${wDetail.k} тренировка`} onClose={() => setWDetail(null)}>
            <h2>{lg ? lg.title : d?.title}</h2>
            <small className="cap">{dl(wDetail.date)}{lg ? ` · ${lg.sets} из ${lg.of} подходов · +${lg.xp} XP` : ""}</small>
            <ul className="list" style={{ marginTop: 8 }}>
              {lg ? lg.ex.map(([n, t2]) => <li className="prow" key={n}><Pic m={mOf(n)} /><div><b>{n}</b><small>{t2}</small></div><InfoBtn onClick={() => showInfo(n)} /></li>)
                : d?.ex.map((x, i) => <li className={`prow ${ssClass(d.ex, i)}`} key={x.name + i}><Pic m={media(x)} /><div><b>{x.name}</b><small>{x.muscle} · {x.equipment}</small></div><InfoBtn onClick={() => showInfo(x.name, x.muscle, x.equipment)} /></li>)}
            </ul>
            {can ? <button className="btn wide" onClick={() => { startFor(prog, wDetail.idx); setWDetail(null); }}>Начать тренировку</button>
              : !lg && <p className="hint left">Начать можно в запланированный день: {dl(wDetail.date)}.</p>}
          </Sheet>
        );
      })()}
      {xpOpen && <Sheet title="Силовой уровень" onClose={() => setXpOpen(false)}>
        <div className="lv-hero" style={{ background: levelGradDark(lvl) }}>
          <small>Уровень {lvl} из {MAX_LVL}</small><b>{lname}</b>
          <span>{lvl >= MAX_LVL ? "Высший уровень достигнут" : `${Math.round(inLvl)} / ${span} XP до следующего`}</span>
          <div className="lv-bar"><i style={{ width: `${lvl >= MAX_LVL ? 100 : Math.min(100, (inLvl / span) * 100)}%`, background: levelGrad(lvl) }} /></div>
        </div>
        {lvl < MAX_LVL && <h3 className="sec">Впереди</h3>}
        <ul className="lv-list">
          {namesOf(cfg).map((n, i) => ({ n, k: i + 1 })).filter(x => x.k > lvl).map(({ n, k }) => {
            const left = Math.max(0, Math.round(T(k) - totalXp)), pct = Math.min(100, (totalXp / T(k)) * 100);
            return <li key={k} className="lv-row">
              <div><em>{k}</em><b>{n}</b><small>ещё {left.toLocaleString("ru-RU")} XP</small></div>
              <div className="lv-track"><i style={{ width: `${pct}%`, background: levelGrad(k) }} /></div>
            </li>;
          })}
        </ul>
        <p className="hint left">Уровень растёт, пока ты держишься диеты и закрываешь тренировочные дни и программы.</p>
      </Sheet>}
      {courseDone && (() => { const b = mergeCfg(cfg, courseDone.goal, courseDone.b); return (
        <Sheet title="Курс пройден!" onClose={() => setCourseDone(null)}>
          <div className="big-kcal">Уровень {courseDone.lvl}</div><p><b>{levelName(cfg, courseDone.lvl)}</b></p>
          <p>Программа «{prog.title}» перестроена: блок {courseDone.b + 1} под цель «{GOALS[courseDone.goal]}».</p>
          <ul className="tips"><li>Подходов в упражнении: {b.sets}</li><li>Повторений: {b.reps[courseDone.goal][0]}–{b.reps[courseDone.goal][1]}</li><li>Отдых между подходами: {b.rest} с</li><li>Вес растёт по принципу двойной прогрессии.</li></ul>
          <button className="btn wide" onClick={() => setCourseDone(null)}>Продолжить</button>
        </Sheet>); })()}
      {pDetail && <PresetDetail onInfo={showInfo} p={pDetail} profile={profile} cfg={cfg} ownedId={programs.find(x => x.src === pDetail.id)?.id} onClose={() => setPDetail(null)}
        onAdd={() => { const own = programs.find(x => x.src === pDetail.id); if (own) { setActiveId(own.id); setToast("Программа выбрана"); } else addPreset(pDetail); setPDetail(null); setPlanSec("mine"); }} />}
      {swapOpen && <Sheet title={swapPick === null ? `Расписание · ${selShort}` : swapPick < 0 ? `Отдых · ${selShort}` : `«${prog.days[swapPick]?.title ?? ""}» · ${selShort}`} onClose={closeSwap}>
        {swapPick === null ? <>
          <ul className="list">
            {prog.days.map((d, i) => <li key={i}><button className="lrow" onClick={() => chooseDay(i)}><span><b>{d.title}{selPlan.train && selPlan.idx === i ? " ✓" : ""}</b><small>{d.ex.length} упражнений</small></span></button></li>)}
            <li><button className="lrow" onClick={() => chooseDay(-1)}><span><b>День отдыха{!selPlan.train ? " ✓" : ""}</b><small>Без тренировки</small></span></button></li>
          </ul>
          {selPlan.ov && <button className="btn ghost wide" onClick={() => { setProg(prog.id, p => { const ov = { ...(p.ov ?? {}) }; delete ov[sel]; return { ...p, ov }; }); closeSwap(); }}>Вернуть по расписанию</button>}
        </> : swapPick < 0 ? <>
          <p className="hint left">По плану здесь «{prog.days[sch.idx]?.title ?? "тренировка"}». Она останется первой в очереди и перейдёт на следующий тренировочный день. Или можно пропустить её насовсем.</p>
          <button className="btn wide" onClick={() => applyDay(-1, false)}>Перенести на следующий тренировочный день</button>
          {sel >= today && sch.train && aheadSel === 0 && <button className="btn ghost wide" onClick={() => applyDay(-1, true)}>Пропустить и идти дальше по порядку</button>}
          <button className="link" onClick={() => setSwapPick(null)}>Назад</button>
        </> : <>
          <p className="hint left">{sel >= today && prog.days.length > 1 ? `Сдвинуть порядок: «${prog.days[swapPick]?.title}» станет ближайшей, дальше пойдёт ${[1, 2, 3].map(j => prog.days[(swapPick + j) % prog.days.length]?.title).join(" → ")}. Или заменить только этот день, очередь не изменится.` : "Заменить только этот день, очередь не изменится."}</p>
          {sel >= today && <button className="btn wide" onClick={() => applyDay(swapPick, true)}>Сдвинуть порядок</button>}
          <button className={sel >= today ? "btn ghost wide" : "btn wide"} onClick={() => applyDay(swapPick, false)}>Только на этот день</button>
          <button className="link" onClick={() => setSwapPick(null)}>Назад</button>
        </>}
      </Sheet>}
      {onb && <Sheet tall title="Давай познакомимся" onClose={() => setOnb(false)}>
        <p className="hint left">Параметры нужны, чтобы подсказывать стартовые веса и повторения. Всё можно изменить позже в профиле.</p>
        {me ? <Who me={me} /> : <a className="btn ghost wide" href="/api/auth/yandex">Войти через Яндекс</a>}
        <h3 className="sec">О тебе</h3>
        <ProfileForm p={obp} setP={setObp} />
        <button className="btn wide" onClick={() => { setProfile(obp); setOnb(false); }}>Сохранить</button>
      </Sheet>}
      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}
