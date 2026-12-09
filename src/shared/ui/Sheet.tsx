"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function Sheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: ReactNode; tall?: boolean }) {
  const [out, setOut] = useState(false);
  const close = () => { setOut(true); setTimeout(onClose, 220); };
  const node = (
    <div className={`back${out ? " out" : ""}`} onClick={close}>
      <div className={`sheet${tall ? " tall" : ""}`} onClick={e => e.stopPropagation()}>
        <div className="grab" />
        <div className="sh-h"><b>{title}</b><button className="icon" onClick={close} aria-label="Закрыть"><X /></button></div>
        <div className="sh-b">{children}</div>
      </div>
    </div>
  );
  return typeof document === "undefined" ? null : createPortal(node, document.body);
}
