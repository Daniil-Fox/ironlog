"use client";

import { Star } from "lucide-react";
import { Sheet, Pic } from "@/shared/ui";

export type ExerciseDetailData = { name: string; muscle: string; equipment: string; tip?: string; desc?: string; instructions?: string[]; m?: string[]; tags?: string[] };

// Карточка упражнения: демонстрация, мышцы, техника, избранное
export function ExerciseDetail({ detail, favs, toggleFav, onClose }: { detail: ExerciseDetailData; favs: string[]; toggleFav: (name: string) => void; onClose: () => void }) {
  return (
      <Sheet title={detail.name} onClose={onClose}>
        <div className="demo"><Pic m={detail.m} anim /></div>
        <div className="fav-row"><p className="hint left">{detail.muscle} · {detail.equipment}</p>
          <button className={`fav-t${favs.includes(detail.name) ? " on" : ""}`} onClick={() => toggleFav(detail.name)}><Star fill={favs.includes(detail.name) ? "currentColor" : "none"} />{favs.includes(detail.name) ? "В избранном" : "В избранное"}</button></div>
        {detail.tags?.length ? <div className="qchips">{detail.tags.map(g => <span className="stag ok" key={g}>{g}</span>)}</div> : null}
        {detail.desc && <p className="desc">{detail.desc}</p>}
        {detail.instructions?.length ? <ol className="steps">{detail.instructions.map((x, i) => <li key={i}>{x}</li>)}</ol> : <p>{detail.tip || "Двигайся подконтрольно, в комфортной амплитуде."}</p>}
      </Sheet>
  );
}
