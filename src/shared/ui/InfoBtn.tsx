"use client";

import { Info } from "lucide-react";

export function InfoBtn({ onClick }: { onClick: () => void }) {
  return <button className="ibtn" aria-label="Об упражнении" onClick={e => { e.stopPropagation(); onClick(); }}><Info /></button>;
}
