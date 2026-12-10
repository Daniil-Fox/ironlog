// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HomePage from "@/pages/home";
import { DEFAULT_PROFILE } from "@/entities/user";

// Сквозной сценарий главного экрана: защищает поведение при нарезке HomePage на виджеты.
// Сегодня — понедельник 2026-06-01: у программы «Верх/Низ ×4» это тренировочный день «Верх A», первое упражнение — «Жим штанги лёжа».
const json = (data: unknown, status = 200) => new Response(JSON.stringify(status < 400 ? { data } : { error: data }), { status });
const guest = { authOk: true, user: null, profile: null, settings: null };
let calls: { url: string; method: string; body?: any }[];
const mockApi = (routes: Record<string, (body?: any) => Response>) =>
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET", body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, method, body });
    const h = routes[`${method} ${url}`];
    return h ? h(body) : json({ code: "NOT_FOUND", message: "x" }, 404);
  }));

beforeEach(() => {
  calls = [];
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 1, 12, 0, 0));
  window.scrollTo = vi.fn() as never;
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("гость: тренировка от начала до истории", () => {
  it("онбординг → старт → подход → завершение → запись в локальную историю", async () => {
    mockApi({ "GET /api/me": () => json(guest), "GET /api/nutrition": () => json({ nutrition: null }) });
    const ui = userEvent.setup();
    render(<HomePage />);

    // знакомство: параметры по умолчанию
    await ui.click(await screen.findByRole("button", { name: "Сохранить" }));
    expect(screen.getAllByText("Верх A").length).toBeGreaterThan(0);

    // тренировка
    await ui.click(screen.getByRole("button", { name: "Начать тренировку" }));
    expect(screen.getByRole("heading", { name: "Жим штанги лёжа" })).toBeTruthy();
    await ui.click(screen.getByRole("button", { name: /Записать подход 1\/3/ }));
    expect(screen.getByText("Отдых")).toBeTruthy(); // запустился таймер отдыха
    expect(screen.getByRole("button", { name: /Записать подход 2\/3/ })).toBeTruthy();

    // завершение
    await ui.click(screen.getByRole("button", { name: "Завершить" }));
    await ui.click(screen.getByRole("button", { name: "Сохранить и завершить" }));
    await waitFor(() => expect(screen.getByText(/Тренировка сохранена на устройстве/)).toBeTruthy());

    // история и локальное хранилище; на сервер ничего не ушло
    expect(screen.getByRole("heading", { name: "История" })).toBeTruthy();
    const hist = JSON.parse(localStorage.getItem("iron-log-history")!);
    expect(hist).toHaveLength(1);
    expect(hist[0].title).toBe("Верх A");
    expect(hist[0].sets).toHaveLength(1);
    expect(hist[0].sets[0]).toMatchObject({ exerciseName: "Жим штанги лёжа", completed: true, setType: "working" });
    expect(calls.some(c => c.url === "/api/workouts")).toBe(false);

    // прогресс курса и сессия сохранены на устройстве
    const st = JSON.parse(localStorage.getItem("iron-log-v10")!);
    expect(st.session).toBeNull();
    expect(st.programs[0].course.log).toHaveLength(1);
    expect(st.programs[0].course.log[0]).toMatchObject({ date: "2026-06-01", idx: 0, title: "Верх A", sets: 1, of: 18, full: false });
  });

  it("активная тренировка переживает перезагрузку страницы", async () => {
    mockApi({ "GET /api/me": () => json(guest), "GET /api/nutrition": () => json({ nutrition: null }) });
    const ui = userEvent.setup();
    const first = render(<HomePage />);
    await ui.click(await screen.findByRole("button", { name: "Сохранить" }));
    await ui.click(screen.getByRole("button", { name: "Начать тренировку" }));
    await ui.click(screen.getByRole("button", { name: /Записать подход 1\/3/ }));
    first.unmount();

    render(<HomePage />);
    expect(await screen.findByText("Тренировка идёт")).toBeTruthy();
    await ui.click(screen.getByRole("button", { name: /Продолжить/ }));
    expect(screen.getByRole("button", { name: /Записать подход 2\/3/ })).toBeTruthy();
  });
});

describe("вошедший пользователь", () => {
  it("завершённая тренировка уходит на сервер, локальная история не пишется", async () => {
    mockApi({
      "GET /api/me": () => json({ authOk: true, user: { name: "Даниил", image: null }, profile: DEFAULT_PROFILE, settings: null }),
      "GET /api/nutrition": () => json({ nutrition: null }),
      "GET /api/workouts": () => json([]),
      "PUT /api/me": () => json({ saved: true }),
      "POST /api/workouts": () => json({ id: "w1", saved: true }),
    });
    const ui = userEvent.setup();
    render(<HomePage />);
    await ui.click(await screen.findByRole("button", { name: "Начать тренировку" }));
    await ui.click(screen.getByRole("button", { name: /Записать подход 1\/3/ }));
    await ui.click(screen.getByRole("button", { name: "Завершить" }));
    await ui.click(screen.getByRole("button", { name: "Сохранить и завершить" }));
    await waitFor(() => expect(screen.getByText(/Тренировка сохранена/)).toBeTruthy());

    const post = calls.find(c => c.method === "POST" && c.url === "/api/workouts")!;
    expect(post.body).toMatchObject({ title: "Верх A", exercises: [{ name: "Жим штанги лёжа", exerciseOrder: 0 }] });
    expect(post.body.sessionKey).toMatch(/^s-/);
    expect(post.body.exercises[0].sets[0]).toMatchObject({ completed: true, setType: "working" });
    expect(localStorage.getItem("iron-log-history")).toBeNull();
    expect(JSON.parse(localStorage.getItem("iron-log-pending") ?? "[]")).toEqual([]);
  });

  it("нет связи: тренировка попадает в очередь и уходит при следующей загрузке", async () => {
    let online = false;
    mockApi({
      "GET /api/me": () => json({ authOk: true, user: { name: "Д", image: null }, profile: DEFAULT_PROFILE, settings: null }),
      "GET /api/nutrition": () => json({ nutrition: null }),
      "GET /api/workouts": () => json([]),
      "PUT /api/me": () => json({ saved: true }),
      "POST /api/workouts": () => (online ? json({ id: "w1", saved: true }) : json({ code: "INTERNAL_ERROR", message: "x" }, 500)),
    });
    const ui = userEvent.setup();
    const first = render(<HomePage />);
    await ui.click(await screen.findByRole("button", { name: "Начать тренировку" }));
    await ui.click(screen.getByRole("button", { name: /Записать подход 1\/3/ }));
    await ui.click(screen.getByRole("button", { name: "Завершить" }));
    await ui.click(screen.getByRole("button", { name: "Сохранить и завершить" }));
    await waitFor(() => expect(screen.getByText(/Нет связи/)).toBeTruthy());
    expect(JSON.parse(localStorage.getItem("iron-log-pending")!)).toHaveLength(1);
    first.unmount();

    online = true; calls.length = 0;
    render(<HomePage />);
    await waitFor(() => expect(calls.some(c => c.method === "POST" && c.url === "/api/workouts")).toBe(true));
    await waitFor(() => expect(JSON.parse(localStorage.getItem("iron-log-pending")!)).toEqual([]));
  });
});

const startGuest = async () => {
  mockApi({ "GET /api/me": () => json(guest), "GET /api/nutrition": () => json({ nutrition: null }) });
  const ui = userEvent.setup();
  const view = render(<HomePage />);
  await ui.click(await screen.findByRole("button", { name: "Сохранить" }));
  return { ui, view };
};
const store = () => JSON.parse(localStorage.getItem("iron-log-v10")!);
const dtab = (view: ReturnType<typeof render>, name: string) => within(view.container.querySelector(".dtabs") as HTMLElement).getByRole("button", { name });

describe("календарь: изменение расписания дня", () => {
  it("сегодняшний день → отдых → возврат по расписанию", async () => {
    const { ui, view } = await startGuest();
    await ui.click(dtab(view, "Календарь"));
    expect(screen.getByRole("heading", { name: "Верх A" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Начать тренировку" })).toBeTruthy();

    await ui.click(screen.getByRole("button", { name: "Изменить" }));
    await ui.click(screen.getByRole("button", { name: /День отдыха/ }));
    await ui.click(screen.getByRole("button", { name: "Перенести на следующий тренировочный день" }));
    expect(screen.getByRole("heading", { name: "День отдыха" })).toBeTruthy();
    expect(store().programs[0].ov["2026-06-01"]).toBe(-1);

    await ui.click(screen.getByRole("button", { name: "Выбрать тренировку" }));
    await ui.click(screen.getByRole("button", { name: "Вернуть по расписанию" }));
    expect(screen.getByRole("heading", { name: "Верх A" })).toBeTruthy();
    expect(store().programs[0].ov["2026-06-01"]).toBeUndefined();
  });
});

describe("редактор программы", () => {
  it("название, суперсет, добавление дня", async () => {
    const { ui } = await startGuest();
    const title = store().programs[0].title as string;
    await ui.click(within(document.querySelector(".tabbar") as HTMLElement).getByRole("button", { name: "Планы" }));
    await ui.click(screen.getByText(title));
    const input = screen.getByRole("textbox", { name: "Название программы" });
    await ui.type(input, "!");
    expect(store().programs[0].title).toBe(title + "!");

    // суперсет между первыми двумя упражнениями первого дня
    await ui.click(screen.getAllByRole("button", { name: "Связать в суперсет" })[0]);
    const [a, b] = store().programs[0].days[0].ex;
    expect(a.sg).toBeTruthy(); expect(a.sg).toBe(b.sg);
    await ui.click(screen.getByRole("button", { name: "Суперсет · разорвать" }));
    expect(store().programs[0].days[0].ex[0].sg).toBeUndefined();

    // число подходов у упражнения
    const n0 = store().programs[0].days[0].ex[0].ns;
    await ui.click(screen.getAllByRole("button", { name: "Больше подходов" })[0]);
    expect(store().programs[0].days[0].ex[0].ns).toBe((n0 ?? 3) + 1);

    await ui.click(screen.getByRole("button", { name: "Добавить день" }));
    expect(store().programs[0].days).toHaveLength(5);
  });
});

describe("вкладки", () => {
  it("упражнения, питание, прогресс, профиль открываются без ошибок", async () => {
    const { ui } = await startGuest();
    const bar = within(document.querySelector(".tabbar") as HTMLElement);
    await ui.click(bar.getByRole("button", { name: "Упражнения" }));
    expect(screen.getByRole("heading", { name: "Упражнения" })).toBeTruthy();
    await ui.click(bar.getByRole("button", { name: "Питание" }));
    await ui.click(bar.getByRole("button", { name: "Прогресс" }));
    await ui.click(screen.getByRole("button", { name: "Профиль" }));
    expect(screen.getByRole("heading", { name: "Профиль" })).toBeTruthy();
    expect(screen.getByText("Гость")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Войти через Яндекс" })).toBeTruthy();
  });
});
