import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const programs = [
    { slug: "upper-lower", title: "Верх / Низ", description: "Чередование тренировок через день.", days: [
      { title: "Верх тела", subtitle: "Грудь · Спина · Плечи · Руки", exercises: ["Жим штанги лёжа", "Тяга верхнего блока", "Жим гантелей сидя"] },
      { title: "Низ тела", subtitle: "Квадрицепсы · Ягодицы · Бицепс бедра", exercises: ["Приседания со штангой", "Румынская тяга", "Жим ногами"] }
    ]},
    { slug: "ppl-full-body", title: "PPL + Full Body", description: "Push, Pull, отдых, Legs, Full Body, два дня отдыха.", days: [
      { title: "Push — Толкай", subtitle: "Грудь · Плечи · Трицепс", exercises: ["Жим гантелей лёжа", "Жим в тренажёре"] },
      { title: "Pull — Тяни", subtitle: "Спина · Бицепс", exercises: ["Тяга горизонтального блока", "Тяга верхнего блока"] },
      { title: "Legs — Ноги", subtitle: "Ноги · Ягодицы", exercises: ["Приседания со штангой", "Сгибание ног лёжа"] },
      { title: "Full Body", subtitle: "Все основные мышечные группы", exercises: ["Жим гантелей лёжа", "Тяга горизонтального блока", "Гоблет-присед"] }
    ]}
  ];
  for (const p of programs) {
    await prisma.program.upsert({
      where: { slug: p.slug },
      update: { title: p.title, description: p.description },
      create: { slug: p.slug, title: p.title, description: p.description,
        workouts: { create: p.days.map((d, i) => ({ order: i + 1, title: d.title, subtitle: d.subtitle,
          exercises: { create: d.exercises.map((name, j) => ({ order: j + 1, name, muscle: "Уточняется", equipment: "Уточняется", instructions: "Добавьте проверенные рекомендации по технике." })) }
        })) }
      }
    });
  }
}
main().finally(() => prisma.$disconnect());
