// Круговой индикатор выполнения тренировки
export const ringOf = (pct: number) => <span className="ring" style={{ ["--p" as string]: pct }}><em>{pct}%</em></span>;
