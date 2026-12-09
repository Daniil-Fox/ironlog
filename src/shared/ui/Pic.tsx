import { Dumbbell } from "lucide-react";

export function Pic({ m, anim }: { m?: string[]; anim?: boolean }) {
  if (!m?.length) return <div className="pic ph"><Dumbbell /></div>;
  return <div className={`pic${anim && m[1] ? " anim" : ""}`}><img src={m[0]} alt="" loading="lazy" />{m[1] && <img className="f2" src={m[1]} alt="" loading="lazy" />}</div>;
}
