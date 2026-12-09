import { UserRound } from "lucide-react";

export function Who({ me }: { me: { name: string | null; image: string | null } }) {
  return <div className="who">{me.image ? <img src={me.image} alt="" /> : <span className="ava"><UserRound /></span>}<div><b>{me.name}</b><small>Вход через Яндекс</small></div></div>;
}
