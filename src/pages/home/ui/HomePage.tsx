"use client";

import { useEffect, useMemo, useState } from "react";
import { exerciseLibrary, itemMedia, LOCAL_MEDIA, tagsOf, type LibraryItem } from "@/entities/exercise";
import { DEFAULT_PROFILE } from "@/entities/user";
import type { Goal } from "@/entities/user";
import { CATALOG, courseView, fromPreset, mergeCfg, planOv, TTRTTRR, type Preset, type Prog, type Tpl } from "@/entities/program";
import { XpSheet } from "@/entities/progress";
import { useNutri } from "@/features/track-nutrition";
import { useWorkoutSession } from "@/features/track-sets";
import { CourseDoneSheet, finishWorkout, type CourseDone } from "@/features/create-workout";
import { CalendarView, useCalendar } from "@/widgets/workout-calendar";
import { CourseView, DeskView, TodayHeader, WorkoutDetailSheet, type DeskTab, type WDetail } from "@/widgets/dashboard";
import { ExerciseListSheet, FinishSheet, WorkoutScreen } from "@/widgets/workout-session";
import { ProgramEditor } from "@/widgets/program-editor";
import { Library, ExerciseDetail, type ExerciseDetailData } from "@/widgets/exercise-library";
import { PresetDetail } from "@/widgets/program-catalog";
import { FoodView } from "@/widgets/nutrition-dashboard";
import { BodyView } from "@/widgets/progress-dashboard";
import { TabBar, TopBar, type Tab } from "@/widgets/navigation";
import { PlansView, type PlanSection } from "@/pages/programs";
import { ProfileView } from "@/pages/profile";
import { HistoryView } from "@/pages/history";
import { Sheet } from "@/shared/ui";
import { monday, ymd } from "@/shared/lib/date";
import { uid } from "@/shared/lib/id";
import { useLocalStore } from "../model/useLocalStore";
import { useAccount } from "../model/useAccount";
import { queueWorkout, useHistory } from "../model/useHistory";
import { gameState } from "../model/gameState";
import { OnboardingSheet } from "./OnboardingSheet";

type Picker = { mode: "add" | "replace" | "plan"; id?: string; progId?: string; dayIdx?: number } | null;

// Главный экран: собирает состояние и раскладывает его по виджетам
export default function HomePage() {
  const [tab, setTab] = useState<Tab>("today"), [dtab, setDtab] = useState<DeskTab>("desk");
  const [toast, setToast] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [picker, setPicker] = useState<Picker>(null);
  const [detail, setDetail] = useState<ExerciseDetailData | null>(null);
  const [xpOpen, setXpOpen] = useState(false), [foodAdd, setFoodAdd] = useState(false);
  const [planSec, setPlanSec] = useState<PlanSection>("mine"), [pDetail, setPDetail] = useState<Preset | null>(null);
  const [wDetail, setWDetail] = useState<WDetail | null>(null);
  const [courseDone, setCourseDone] = useState<CourseDone | null>(null);

  const { ready, programs, setPrograms, activeId, setActiveId, session, setSession, prog, setProg } = useLocalStore();
  const { profile, setProfile, cfg, setCfg, obp, setObp, onb, setOnb, pLoaded, me, authOk, logout } = useAccount(ready, setToast);
  const { history, setHistory, loadHistory, prevMap, doneDays } = useHistory(me, pLoaded);
  const nutri = useNutri(!!me, ready);
  const calendar = useCalendar();

  const today = ymd(new Date());
  const ep = programs.find(p => p.id === editId);
  const lib = useMemo(() => {
    const m = new Map<string, LibraryItem>();
    exerciseLibrary.forEach(i => m.set(i.name.trim().toLowerCase(), i));
    return [...m.values()];
  }, []);
  const pg = profile && prog?.goal ? { ...profile, goal: prog.goal } : profile;
  const ecfg = mergeCfg(cfg, prog?.goal ?? profile?.goal ?? "mass", prog?.course?.n ?? 0);
  const wk = useWorkoutSession({ session, setSession, prevMap, goalProfile: pg, ecfg, notify: setToast });

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(""), 2800); return () => clearTimeout(id); }, [toast]);

  if (!ready || !prog) return <main className="app" />;

  const { todayFull, todayPlan } = courseView(prog, today);
  const game = gameState(prog, profile, cfg, nutri.nut.diary, today);
  const favs = nutri.nut.favs;
  const toggleFav = (name: string) => nutri.setNut(n => ({ ...n, favs: n.favs.includes(name) ? n.favs.filter(x => x !== name) : [...n.favs, name] }));
  const mOf = (n: string) => { const i = lib.find(x => x.name === n); return LOCAL_MEDIA[n] ?? (i ? itemMedia(i) : undefined); };
  const showInfo = (name: string, muscle = "", equipment = "") => {
    const i = lib.find(x => x.name === name);
    setDetail({ name, muscle: i?.muscle ?? muscle, equipment: i?.equipment ?? equipment, tip: i?.tip, desc: i?.description, instructions: i?.instructions, m: i ? itemMedia(i) : LOCAL_MEDIA[name], tags: i ? tagsOf(i) : [] });
  };
  const showInfoItem = (i: LibraryItem) => showInfo(i.name, i.muscle, i.equipment);

  const pick = (i: LibraryItem) => {
    const [img, img2] = itemMedia(i) ?? [], tp: Tpl = { name: i.name, muscle: i.muscle, equipment: i.equipment, img, img2 };
    if (picker?.mode === "plan" && picker.progId) setProg(picker.progId, p => ({ ...p, days: p.days.map((d, k) => (k === picker.dayIdx ? { ...d, ex: [...d.ex, tp] } : d)) }));
    else if (picker?.mode === "replace") wk.replaceExercise(picker.id!, tp);
    else wk.addExercise(tp);
    setPicker(null);
  };
  const finish = async () => {
    if (!wk.session) return;
    await finishWorkout({ session: wk.session, updatePlan: wk.updatePlan, programs, setProg, cfg, setCfg, profile, nx: game.nx, defSets: ecfg.sets, signedIn: !!me, setHistory, loadHistory, queue: queueWorkout, notify: setToast, onCourseDone: setCourseDone });
    wk.reset(); setTab("hist");
  };
  const newProg = () => { const p: Prog = { id: uid(), title: "Моя программа", cycle: [...TTRTTRR], start: monday(new Date()), days: [{ title: "День 1", ex: [] }] }; setPrograms(ps => [...ps, p]); setActiveId(p.id); setEditId(p.id); };
  const addPreset = (pr: Preset) => { const p = fromPreset(pr); setPrograms(ps => [...ps, p]); setActiveId(p.id); setToast(`«${p.title}» добавлена и выбрана`); };
  const removeProgram = (id: string) => { const rest = programs.filter(p => p.id !== id); setPrograms(rest); if (activeId === id) setActiveId(rest[0].id); setEditId(null); };

  return (
    <main className="app">
      <TopBar tab={tab} setTab={setTab} image={me?.image} />
      <div className="view" key={tab}>
        {tab === "today" && <>
          <TodayHeader session={wk.session} open={wk.open} setOpen={wk.setOpen} elapsed={wk.elapsed} doneN={wk.doneN} totalSets={wk.allSets.length} dtab={dtab} setDtab={setDtab} />
          {dtab === "desk" && <DeskView prog={prog} profile={profile} cfg={cfg} today={today} doneDays={doneDays} hasSession={!!wk.session} doneN={wk.doneN} totalSets={wk.allSets.length}
            lvl={game.lvl} lname={game.lname} inLvl={game.inLvl} span={game.span} eat={game.eat} tNow={game.tNow}
            setTab={setTab} setDtab={setDtab} setXpOpen={setXpOpen} setWDetail={setWDetail} setFoodAdd={setFoodAdd} setOnb={setOnb}
            goToDate={ds => calendar.goToDate(ds)} onStart={idx => wk.startFor(prog, idx)} />}
          {dtab === "course" && <CourseView prog={prog} profile={profile} ecfg={ecfg} today={today} setWDetail={setWDetail} />}
          {dtab === "cal" && <CalendarView prog={prog} today={today} doneDays={doneDays} hasSession={!!wk.session} cal={calendar.cal} setCal={calendar.setCal} sel={calendar.sel} setSel={calendar.setSel}
            onChange={fn => setProg(prog.id, fn)} onStart={idx => wk.startFor(prog, idx)} onChangeProgram={() => setTab("prog")} showInfo={showInfo} />}
        </>}

        {tab === "prog" && <PlansView programs={programs} prog={prog} ecfg={ecfg} profile={profile} cfg={cfg} planSec={planSec} setPlanSec={setPlanSec}
          setEditId={setEditId} setActiveId={setActiveId} newProg={newProg} setPDetail={setPDetail} setOnb={setOnb} />}

        {tab === "lib" && <>
          <h1>Упражнения</h1>
          <Library items={lib} onPick={showInfoItem} onInfo={showInfoItem} fav={favs} onFav={toggleFav} />
          <p className="hint">Изображения упражнений: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">free-exercise-db</a> (общественное достояние)</p>
        </>}

        {tab === "food" && <FoodView profile={profile} cfg={cfg} setCfg={setCfg} perWeek={game.perWeek} trainOn={ds => planOv(prog, ds).train} nutri={nutri} onProfile={() => setOnb(true)} openAdd={foodAdd} onOpened={() => setFoodAdd(false)} />}
        {tab === "body" && <BodyView body={nutri.nut.body} setNut={nutri.setNut} history={history} onWeight={w => setProfile(p => (p ? { ...p, weight: w } : p))} />}
        {tab === "me" && <ProfileView me={me} authOk={authOk} profile={profile} setProfile={setProfile} cfg={cfg} setCfg={setCfg} logout={logout} />}
        {tab === "hist" && <HistoryView history={history} mOf={mOf} showInfo={showInfo} />}
      </div>

      {!(wk.session && wk.open) && <TabBar tab={tab} setTab={setTab} />}
      {wk.session && wk.open && <WorkoutScreen wk={wk} favs={favs} toggleFav={toggleFav} showInfo={showInfo} prevMap={prevMap} step={cfg.step} onReplace={id => setPicker({ mode: "replace", id })} />}

      {ep && <ProgramEditor ep={ep} activeProgId={prog.id} canDelete={programs.length > 1} defSets={ecfg.sets} onChange={fn => setProg(ep.id, fn)} onClose={() => setEditId(null)}
        onActivate={() => setActiveId(ep.id)} onDelete={() => removeProgram(ep.id)} onAddExercise={dayIdx => setPicker({ mode: "plan", progId: ep.id, dayIdx })} showInfo={showInfo} />}
      {picker && <Sheet tall title={picker.mode === "replace" ? "Выбрать замену" : "Добавить упражнение"} onClose={() => setPicker(null)}><Library items={lib} onPick={pick} onInfo={showInfoItem} fav={favs} onFav={toggleFav} /></Sheet>}
      {detail && <ExerciseDetail detail={detail} favs={favs} toggleFav={toggleFav} onClose={() => setDetail(null)} />}
      <ExerciseListSheet wk={wk} showInfo={showInfo} />
      <FinishSheet wk={wk} onSave={finish} />
      {wDetail && <WorkoutDetailSheet wDetail={wDetail} prog={prog} today={today} hasSession={!!wk.session} todayFull={todayFull} todayTrain={todayPlan.train} mOf={mOf} showInfo={showInfo} onStart={idx => wk.startFor(prog, idx)} onClose={() => setWDetail(null)} />}
      {xpOpen && <XpSheet lvl={game.lvl} lname={game.lname} inLvl={game.inLvl} span={game.span} cfg={cfg} totalXp={game.totalXp} onClose={() => setXpOpen(false)} />}
      {courseDone && <CourseDoneSheet courseDone={courseDone} cfg={cfg} programTitle={prog.title} onClose={() => setCourseDone(null)} />}
      {pDetail && <PresetDetail onInfo={showInfo} p={pDetail} profile={profile} cfg={cfg} ownedId={programs.find(x => x.src === pDetail.id)?.id} onClose={() => setPDetail(null)}
        onAdd={() => { const own = programs.find(x => x.src === pDetail.id); if (own) { setActiveId(own.id); setToast("Программа выбрана"); } else addPreset(pDetail); setPDetail(null); setPlanSec("mine"); }} />}
      {onb && <OnboardingSheet me={me} obp={obp} setObp={setObp} onSave={() => { setProfile(obp); setOnb(false); }} onClose={() => setOnb(false)} />}
      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}
