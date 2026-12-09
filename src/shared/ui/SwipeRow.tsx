import { useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { Trash2 } from "lucide-react";

// Строка списка: тянем справа налево — открывается корзина и строка фиксируется до нажатия на корзину или в любое другое место
export function SwipeRow({ open, onOpen, onClose, onDelete, children }: { open: boolean; onOpen: () => void; onClose: () => void; onDelete: () => void; children: ReactNode }) {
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
