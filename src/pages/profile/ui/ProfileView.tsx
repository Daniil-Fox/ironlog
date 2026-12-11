"use client";

import { DEFAULT_PROFILE, type Cfg, type Me, type Profile } from "@/entities/user";
import { Who } from "@/features/auth";
import { DeskForm, LevelNames, ProfileForm, SettingsForm, ThemeForm } from "@/features/edit-profile";

// Профиль: вход/выход, параметры, настройки расчёта, оформление
export function ProfileView({ me, authOk, profile, setProfile, cfg, setCfg, logout }: {
  me: Me | null; authOk: boolean; profile: Profile | null; setProfile: (p: Profile | ((p: Profile | null) => Profile | null)) => void;
  cfg: Cfg; setCfg: (c: Cfg) => void; logout: () => void;
}) {
  return (
    <>
        <h1>Профиль</h1>
        <section className="card acc">
          {me ? <><Who me={me} /><button className="btn ghost wide" onClick={logout}>Выйти</button></>
            : <><b>Гость</b><small>Данные хранятся на этом устройстве. Войди, чтобы привязать профиль к аккаунту.</small><a className="btn wide" href="/api/auth/yandex">Войти через Яндекс</a>{!authOk && <p className="hint left">Вход не настроен: добавь YANDEX_CLIENT_ID и YANDEX_CLIENT_SECRET в .env</p>}</>}
        </section>
        <h3 className="sec">Параметры</h3>
        <section className="card">
          <ProfileForm p={profile ?? DEFAULT_PROFILE} setP={setProfile} />
          {!profile && <button className="btn wide" onClick={() => setProfile(DEFAULT_PROFILE)}>Использовать эти параметры</button>}
        </section>
        <h3 className="sec">Настройки расчёта</h3>
        <section className="card"><SettingsForm p={profile} cfg={cfg} setCfg={setCfg} /></section>
        <h3 className="sec">Отображать на рабочем столе</h3>
        <section className="card"><DeskForm cfg={cfg} setCfg={setCfg} /></section>
        <h3 className="sec">Оформление</h3>
        <section className="card"><ThemeForm theme={cfg.theme} setTheme={theme => setCfg({ ...cfg, theme })} /></section>
        <h3 className="sec">Названия уровней</h3>
        <section className="card"><LevelNames cfg={cfg} setCfg={setCfg} /></section>
    </>
  );
}
