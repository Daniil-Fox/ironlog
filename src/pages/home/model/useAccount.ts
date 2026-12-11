"use client";

import { useEffect, useState } from "react";
import { DEFAULT_CFG, DEFAULT_PROFILE, type Cfg, type Me, type Profile } from "@/entities/user";
import { api } from "@/shared/api/client";
import { applyTheme } from "@/shared/lib/theme";

// Профиль, настройки и вход. Гость: данные на устройстве (iron-log-profile). Вошедший: сервер, с задержкой 0,8 с после правок.
export function useAccount(ready: boolean, notify: (msg: string) => void) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [cfg, setCfg] = useState<Cfg>(DEFAULT_CFG);
  const [obp, setObp] = useState<Profile>(DEFAULT_PROFILE);
  const [onb, setOnb] = useState(false), [pLoaded, setPLoaded] = useState(false);
  const [me, setMe] = useState<Me | null>(null), [authOk, setAuthOk] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let p: Profile | null = null, c = DEFAULT_CFG;
    try {
      const d = JSON.parse(localStorage.getItem("iron-log-profile") || "null");
      if (d) { p = d.profile ?? null; c = { ...DEFAULT_CFG, ...d.cfg }; }
    } catch {}
    setProfile(p); setCfg(c);
    const a = new URLSearchParams(location.search).get("auth");
    if (a) { notify(`Не удалось войти через Яндекс (${a})`); window.history.replaceState(null, "", "/"); }
    api.get<any>("/api/me").then(d => {
      if (d) { setAuthOk(!!d.authOk); setMe(d.user); if (d.user && d.profile) { p = d.profile; setProfile(d.profile); if (d.settings) setCfg({ ...DEFAULT_CFG, ...d.settings }); } }
    }).catch(() => {}).finally(() => { setPLoaded(true); if (!p) setOnb(true); });
  }, [ready]);
  useEffect(() => {
    if (!pLoaded) return;
    localStorage.setItem("iron-log-profile", JSON.stringify({ profile, cfg }));
    if (!me) return;
    const id = setTimeout(() => api.put("/api/me", { profile, settings: cfg }).catch(() => {}), 800);
    return () => clearTimeout(id);
  }, [profile, cfg, pLoaded, me]);
  useEffect(() => { applyTheme(cfg.theme); }, [cfg.theme]);

  const logout = () => api.post("/api/auth/logout").then(() => location.reload(), () => location.reload());
  return { profile, setProfile, cfg, setCfg, obp, setObp, onb, setOnb, pLoaded, me, authOk, logout };
}
