import { NextRequest, NextResponse } from "next/server";

// Перевод описаний упражнений на русский. С ключом Yandex Cloud Translate — через него, без ключа — через бесплатный MyMemory (есть лимиты).
const cache = new Map<string, string>();

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.texts) || body.texts.length > 40) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const src: string[] = body.texts.map((x: unknown) => String(x).slice(0, 1500));
  const todo = [...new Set(src.filter(x => !cache.has(x)))];
  const key = process.env.YANDEX_TRANSLATE_API_KEY, folder = process.env.YANDEX_FOLDER_ID;
  try {
    if (todo.length && key && folder) {
      const r = await fetch("https://translate.api.cloud.yandex.net/translate/v2/translate", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Api-Key ${key}` },
        body: JSON.stringify({ folderId: folder, texts: todo, sourceLanguageCode: "en", targetLanguageCode: "ru" }),
      }).then(r => r.json());
      (r.translations ?? []).forEach((t: { text?: string }, i: number) => t.text && cache.set(todo[i], t.text));
    } else {
      for (const x of todo) {
        const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(x.slice(0, 480))}&langpair=en|ru`).then(r => r.json());
        const t = r?.responseData?.translatedText;
        if (t && r.responseStatus === 200) cache.set(x, t);
      }
    }
  } catch {}
  return NextResponse.json({ texts: src.map(x => cache.get(x) ?? x) });
}
