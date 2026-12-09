import { Minus, Plus } from "lucide-react";

export function Stepper({ label, value, step, max, onChange }: { label: string; value: number; step: number; max: number; onChange: (v: number) => void }) {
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
