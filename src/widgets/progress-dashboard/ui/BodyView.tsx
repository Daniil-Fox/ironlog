"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Sheet } from "@/shared/ui";
import { type BodyEntry, type Nut } from "@/features/track-nutrition";

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dnum = (s: string) => { const [a, b, c] = s.split("-").map(Number); return Date.UTC(a, b - 1, c) / 864e5; };
const lab = (ds: string) => new Date(`${ds}T00:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
const r1 = (x: number) => Math.round(x * 10) / 10;
const FIELDS: [keyof BodyEntry, string, string][] = [["w", "Вес", "кг"], ["fat", "Жир", "%"], ["waist", "Талия", "см"], ["chest", "Грудь", "см"], ["hips", "Бёдра", "см"], ["arm", "Рука", "см"], ["thigh", "Бедро", "см"]];
const PERIODS: [string, number][] = [["30 дн.", 30], ["90 дн.", 90], ["Всё", 99999]];
type Pt = { x: number; y: number; label: string };

function LineChart({ pts }: { pts: Pt[] }) {
  if (pts.length < 2) return <p className="hint">Для графика нужно минимум две записи.</p>;
  const W = 320, H = 150, PL = 40, PR = 10, PB = 24, PT = 10;
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), lo = Math.min(...ys), hi = Math.max(...ys);
  const pd = (hi - lo) * 0.15 || 1, a = lo - pd, b = hi + pd;
  const sx = (x: number) => PL + ((x - x0) / (x1 - x0 || 1)) * (W - PL - PR), sy = (y: number) => H - PB - ((y - a) / (b - a)) * (H - PB - PT);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="График">
      <line x1={PL} x2={W - PR} y1={sy(hi)} y2={sy(hi)} className="cg" /><line x1={PL} x2={W - PR} y1={sy(lo)} y2={sy(lo)} className="cg" />
      <path d={d} fill="none" stroke="var(--ac)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="3.5" fill="var(--ac)" />)}
      <text x={PL - 6} y={sy(hi) + 4} textAnchor="end" className="ct">{r1(hi)}</text><text x={PL - 6} y={sy(lo) + 4} textAnchor="end" className="ct">{r1(lo)}</text>
      <text x={PL} y={H - 6} className="ct">{pts[0].label}</text><text x={W - PR} y={H - 6} textAnchor="end" className="ct">{pts[pts.length - 1].label}</text>
    </svg>
  );
}

export function BodyView({ body: rawBody, setNut, history, onWeight }: { body: Record<string, BodyEntry>; setNut: (f: (n: Nut) => Nut) => void; history: any[]; onWeight: (w: number) => void }) {
  const body = rawBody ?? {};
  const today = ymd(new Date());
  const [view, setView] = useState<"body" | "prog">("body");
  const [metric, setMetric] = useState<keyof BodyEntry>("w"), [days, setDays] = useState(90);
  const [edit, setEdit] = useState<string | null>(null);
  const [ex, setEx] = useState(""), [pm, setPm] = useState<"max" | "orm" | "vol">("max");
  const dates = Object.keys(body).sort(), inP = (ds: string) => dnum(ds) >= dnum(today) - days;
  const withW = dates.filter(d => body[d].w != null), lastW = withW.length ? body[withW[withW.length - 1]].w! : null;
  const prevW = withW.length > 1 ? body[withW[withW.length - 2]].w! : null, firstW = withW.length ? body[withW[0]].w! : null;
  const dlt = (x: number | null, y: number | null) => (x != null && y != null ? `${x - y > 0 ? "+" : ""}${r1(x - y)}` : "—");
  const pts: Pt[] = dates.filter(d => body[d][metric] != null && inP(d)).map(d => ({ x: dnum(d), y: body[d][metric]!, label: lab(d) }));

  const sess = useMemo(() => {
    const by: Record<string, { d: string; max: number; orm: number; vol: number }[]> = {};
    for (const w of history) {
      const d = ymd(new Date(w.startedAt)), g: Record<string, any[]> = {};
      for (const s of w.sets ?? []) if (s.completed && s.setType === "working" && s.reps > 0) (g[s.exerciseName] ??= []).push(s);
      for (const n in g) (by[n] ??= []).push({ d, max: Math.max(...g[n].map(s => s.weight)), orm: Math.max(...g[n].map(s => s.weight * (1 + s.reps / 30))), vol: g[n].reduce((a, s) => a + s.weight * s.reps, 0) });
    }
    for (const n in by) by[n].sort((a, b) => (a.d < b.d ? -1 : 1));
    return by;
  }, [history]);
  const names = Object.keys(sess).sort((a, b) => sess[b].length - sess[a].length).slice(0, 30), cur = ex && sess[ex] ? ex : names[0];
  const ep: Pt[] = cur ? sess[cur].filter(r => inP(r.d)).map(r => ({ x: dnum(r.d), y: pm === "max" ? r.max : pm === "orm" ? r1(r.orm) : Math.round(r.vol), label: lab(r.d) })) : [];

  const save = (date: string, old: string | null, e: BodyEntry) => {
    setNut(n => { const b = { ...n.body }; if (old && old !== date) delete b[old]; b[date] = e; return { ...n, body: b }; });
    if (e.w && date >= (withW[withW.length - 1] ?? "")) onWeight(e.w);
  };
  const del = (date: string) => setNut(n => { const b = { ...n.body }; delete b[date]; return { ...n, body: b }; });
  const periods = <div className="chips">{PERIODS.map(([l, v]) => <button key={l} className={days === v ? "on" : ""} onClick={() => setDays(v)}>{l}</button>)}</div>;

  return (
    <>
      <h1>Прогресс</h1>
      <div className="seg"><button className={view === "body" ? "on" : ""} onClick={() => setView("body")}>Тело</button><button className={view === "prog" ? "on" : ""} onClick={() => setView("prog")}>Силовые</button></div>

      {view === "body" && <>
        <section className="card">
          <small>Вес</small>
          <div className="big-kcal">{lastW ?? "—"} <span>кг</span></div>
          <div className="stats"><div><b>{dlt(lastW, prevW)}</b><small>к прошлому замеру</small></div><div><b>{dlt(lastW, firstW)}</b><small>с начала</small></div></div>
          <button className="btn wide" onClick={() => setEdit(today)}><Plus /> Записать замер</button>
        </section>
        <div className="chips">{FIELDS.map(([k, l]) => <button key={k} className={metric === k ? "on" : ""} onClick={() => setMetric(k)}>{l}</button>)}</div>
        {periods}
        <section className="card"><LineChart pts={pts} /></section>
        <h3 className="sec">История замеров</h3>
        {!dates.length && <p className="hint">Пока нет записей. Добавь первый замер, и здесь появится график.</p>}
        {[...dates].reverse().map(d => (
          <button key={d} className="entry cardlike" onClick={() => setEdit(d)}>
            <span><b>{lab(d)}</b><small>{FIELDS.filter(([k]) => body[d][k] != null).map(([k, l, u]) => `${l} ${body[d][k]}${u === "%" ? "%" : ` ${u}`}`).join(" · ")}</small></span>
          </button>
        ))}
      </>}

      {view === "prog" && <>
        {!names.length ? <p className="hint">Здесь появятся графики после первых завершённых тренировок.</p> : <>
          <div className="chips">{names.map(n => <button key={n} className={cur === n ? "on" : ""} onClick={() => setEx(n)}>{n}</button>)}</div>
          <div className="seg s3">{([["max", "Макс. вес"], ["orm", "Расч. 1ПМ"], ["vol", "Объём"]] as const).map(([k, l]) => <button key={k} className={pm === k ? "on" : ""} onClick={() => setPm(k)}>{l}</button>)}</div>
          {periods}
          <section className="card">
            <b>{cur}</b><small>{pm === "max" ? "Лучший рабочий вес, кг" : pm === "orm" ? "Расчётный максимум на 1 повтор (формула Эпли), кг" : "Суммарный объём упражнения, кг"}</small>
            <LineChart pts={ep} />
            {ep.length > 0 && <p className="hint left">Тренировок: {ep.length} · от {r1(ep[0].y)} до {r1(ep[ep.length - 1].y)}</p>}
          </section>
        </>}
      </>}

      {edit && <BodyForm key={edit} date={edit} body={body} latest={dates.length ? body[dates[dates.length - 1]] : undefined} onSave={save} onDelete={del} onClose={() => setEdit(null)} />}
    </>
  );
}

function BodyForm({ date, body, latest, onSave, onDelete, onClose }: { date: string; body: Record<string, BodyEntry>; latest?: BodyEntry; onSave: (d: string, old: string | null, e: BodyEntry) => void; onDelete: (d: string) => void; onClose: () => void }) {
  const ex = body[date];
  const [d, setD] = useState(date);
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(FIELDS.map(([k]) => [k, ex?.[k] != null ? String(ex[k]) : ""])));
  const e: BodyEntry = {};
  FIELDS.forEach(([k]) => { const x = parseFloat((v[k] ?? "").replace(",", ".")); if (x > 0) e[k] = x; });
  return (
    <Sheet tall title={ex ? "Замер" : "Новый замер"} onClose={onClose}>
      <label className="frow">Дата<input type="date" value={d} max={ymd(new Date())} onChange={ev => ev.target.value && setD(ev.target.value)} /></label>
      <div className="g2">
        {FIELDS.map(([k, l, u]) => (
          <label className="lab" key={k}><small>{l}, {u}</small>
            <input className="field" inputMode="decimal" value={v[k]} placeholder={latest?.[k] != null ? String(latest[k]) : "0"} onChange={ev => setV(o => ({ ...o, [k]: ev.target.value }))} /></label>
        ))}
      </div>
      <p className="hint left">Заполни только то, что измерил. Новый вес автоматически попадёт в профиль и в расчёт питания.</p>
      <button className="btn wide" disabled={!Object.keys(e).length} onClick={() => { onSave(d, ex ? date : null, e); onClose(); }}>Сохранить</button>
      {ex && <button className="btn ghost wide danger" onClick={() => { onDelete(date); onClose(); }}>Удалить запись</button>}
    </Sheet>
  );
}
