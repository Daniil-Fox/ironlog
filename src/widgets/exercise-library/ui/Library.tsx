"use client";

import { useMemo, useState } from "react";
import { Search, Star } from "lucide-react";
import { Pic, InfoBtn } from "@/shared/ui";
import { itemMedia, SUBS, tagsOf, type LibraryItem } from "@/entities/exercise";

const CATS = ["Все", "Грудь", "Спина", "Плечи", "Руки", "Ноги", "Кор"];

export function Library({ items, onPick, onInfo, fav, onFav }: { items: LibraryItem[]; onPick: (i: LibraryItem) => void; onInfo: (i: LibraryItem) => void; fav: string[]; onFav: (name: string) => void }) {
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
