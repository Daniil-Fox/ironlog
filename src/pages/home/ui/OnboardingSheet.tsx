"use client";

import { Sheet } from "@/shared/ui";
import type { Me, Profile } from "@/entities/user";
import { Who } from "@/features/auth";
import { ProfileForm } from "@/features/edit-profile";

// Первое знакомство: параметры для подсказок по весам и повторениям
export function OnboardingSheet({ me, obp, setObp, onSave, onClose }: { me: Me | null; obp: Profile; setObp: (p: Profile) => void; onSave: () => void; onClose: () => void }) {
  return (
      <Sheet tall title="Давай познакомимся" onClose={onClose}>
        <p className="hint left">Параметры нужны, чтобы подсказывать стартовые веса и повторения. Всё можно изменить позже в профиле.</p>
        {me ? <Who me={me} /> : <a className="btn ghost wide" href="/api/auth/yandex">Войти через Яндекс</a>}
        <h3 className="sec">О тебе</h3>
        <ProfileForm p={obp} setP={setObp} />
        <button className="btn wide" onClick={onSave}>Сохранить</button>
      </Sheet>
  );
}
