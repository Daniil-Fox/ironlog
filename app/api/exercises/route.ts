import { NextResponse } from "next/server";

export const revalidate = 86400;

const DATA_URL = "https://exercise-dataset.com/exercises.json";
const BASE_URL = "https://exercise-dataset.com/";

const muscleRu: Record<string, string> = {
  pectoralis_major: "Большая грудная", pectoralis_minor: "Малая грудная",
  latissimus_dorsi: "Широчайшие", rhomboids: "Ромбовидные", trapezius: "Трапеции",
  biceps_brachii: "Бицепс", triceps_brachii: "Трицепс", brachialis: "Брахиалис",
  anterior_deltoid: "Передняя дельта", lateral_deltoid: "Средняя дельта",
  posterior_deltoid: "Задняя дельта", rectus_abdominis: "Прямая мышца живота",
  transverse_abdominis: "Поперечная мышца живота", obliques: "Косые мышцы живота",
  quadriceps: "Квадрицепсы", hamstrings: "Бицепс бедра", gluteus_maximus: "Ягодичные",
  gluteus_medius: "Средняя ягодичная", gastrocnemius: "Икроножные",
  soleus: "Камбаловидная", adductors: "Приводящие мышцы", hip_flexors: "Сгибатели бедра",
  forearm_flexors: "Сгибатели предплечья", brachioradialis: "Плечелучевая",
  serratus_anterior: "Передняя зубчатая", erector_spinae: "Разгибатели спины",
  tibialis_anterior: "Передняя большеберцовая"
};
const equipmentRu: Record<string, string> = {
  dumbbell: "Гантели", barbell: "Штанга", ez_bar: "EZ-гриф", kettlebell: "Гиря",
  cable: "Блок", machine: "Тренажёр", smith_machine: "Машина Смита",
  pull_up_bar: "Турник", bench: "Скамья", resistance_band: "Резинка",
  bodyweight: "Вес тела", ab_wheel: "Колесо для пресса", medicine_ball: "Медбол",
  stability_ball: "Фитбол", trap_bar: "Трэп-гриф", landmine: "Лэндмайн",
  dip_bars: "Брусья", jump_rope: "Скакалка", treadmill: "Беговая дорожка",
  stationary_bike: "Велотренажёр", air_bike: "Эйрбайк"
};

const exerciseNameRu: Record<string, string> = {
  "barbell bench press": "Жим штанги лёжа", "dumbbell bench press": "Жим гантелей лёжа",
  "incline dumbbell bench press": "Жим гантелей на наклонной скамье", "push up": "Отжимания",
  "push-up": "Отжимания", "pull up": "Подтягивания", "pull-up": "Подтягивания",
  "chin up": "Подтягивания обратным хватом", "lat pulldown": "Тяга верхнего блока",
  "seated cable row": "Тяга горизонтального блока", "bent over barbell row": "Тяга штанги в наклоне",
  "one arm dumbbell row": "Тяга гантели одной рукой", "barbell squat": "Приседания со штангой",
  "bodyweight squat": "Приседания без отягощения", "goblet squat": "Гоблет-присед",
  "leg press": "Жим ногами", "romanian deadlift": "Румынская тяга",
  "deadlift": "Становая тяга", "dumbbell shoulder press": "Жим гантелей над головой",
  "overhead press": "Жим над головой", "lateral raise": "Подъём гантелей через стороны",
  "dumbbell lateral raise": "Подъём гантелей через стороны", "front raise": "Подъём рук перед собой",
  "bicep curl": "Сгибание рук на бицепс", "dumbbell curl": "Сгибание рук с гантелями",
  "hammer curl": "Молотковые сгибания", "triceps pushdown": "Разгибание рук на блоке",
  "triceps extension": "Разгибание рук на трицепс", "lying leg curl": "Сгибание ног лёжа",
  "leg extension": "Разгибание ног в тренажёре", "calf raise": "Подъём на носки",
  "plank": "Планка", "crunch": "Скручивания", "bicycle crunch": "Велосипед",
  "hip thrust": "Ягодичный мост", "glute bridge": "Ягодичный мост",
  "face pull": "Тяга каната к лицу", "cable crossover": "Сведение рук в кроссовере",
  "chest fly": "Разведение рук на грудь", "pec deck": "Сведение рук в тренажёре",
  "back extension": "Гиперэкстензия", "t bar row": "Тяга Т-грифа",
  "assisted pull up": "Подтягивания с поддержкой", "dip": "Отжимания на брусьях"
};
function localizedName(name: string): string {
  const key = name.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
  return exerciseNameRu[key] ?? name;
}

function categoryFor(bodyPart: string, muscles: string[]): string {
  const b = bodyPart.toLowerCase();
  const m = muscles.join(" ").toLowerCase();
  if (/chest|pectoralis/.test(b + " " + m)) return "Грудь";
  if (/back|latissimus|rhomboid|trapezius/.test(b + " " + m)) return "Спина";
  if (/shoulder|deltoid/.test(b + " " + m)) return "Плечи";
  if (/arm|biceps|triceps|forearm|brachialis/.test(b + " " + m)) return "Руки";
  if (/leg|glute|quad|hamstring|calf|adductor|hip/.test(b + " " + m)) return "Ноги";
  return "Кор";
}

export async function GET() {
  try {
    const response = await fetch(DATA_URL, {
      next: { revalidate: 86400 },
      headers: { "User-Agent": "IRON-LOG/1.0 exercise-catalog" }
    });
    if (!response.ok) throw new Error(`RepDB responded ${response.status}`);
    const source = await response.json();
    const exercises = (source.exercises ?? []).map((item: any) => {
      const primary = item.primary_muscles ?? [];
      const secondary = item.secondary_muscles ?? [];
      const allMuscles = [...primary, ...secondary];
      const flat = item.images?.flat ?? {};
      const imagePath = flat.start ?? flat.main ?? flat.peak;
      const peakPath = flat.peak ?? flat.main ?? flat.start;
      return {
        id: item.id,
        name: localizedName(item.name_en ?? item.name ?? "Упражнение"),
        nameEn: item.name_en ?? item.name ?? "",
        muscle: allMuscles.map((key: string) => muscleRu[key] ?? key.replaceAll("_", " ")).join(" · "),
        equipment: item.equipment ? (equipmentRu[item.equipment] ?? item.equipment.replaceAll("_", " ")) : "Вес тела",
        category: categoryFor(item.body_part ?? "", allMuscles),
        image: "catalog",
        mediaUrl: imagePath ? new URL(imagePath, BASE_URL).toString() : null,
        mediaPeakUrl: peakPath ? new URL(peakPath, BASE_URL).toString() : null,
        tip: (item.tips_en ?? []).join(" "),
        description: item.description_en ?? "",
        instructions: item.instructions_en ?? [],
        tips: item.tips_en ?? [],
        difficulty: item.difficulty ?? "beginner",
        forceType: item.force_type ?? "",
        bodyPart: item.body_part ?? "",
        primaryMuscles: primary,
        secondaryMuscles: secondary,
        variationGroup: item.variation_group ?? null,
        source: "RepDB"
      };
    });
    return NextResponse.json({
      source: "RepDB",
      count: exercises.length,
      exercises
    }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch (error) {
    console.error("Exercise catalog fetch failed", error);
    return NextResponse.json(
      { error: "Не удалось загрузить внешний каталог упражнений. Проверь подключение к интернету.", count: 0, exercises: [] },
      { status: 502 }
    );
  }
}
