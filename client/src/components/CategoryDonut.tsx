import { formatMoney } from "@/lib/money";
import type { CategoryStat } from "@/api/types";

// Палитра для категорий без собственного цвета (color = null).
const FALLBACK_COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"];

const CX = 120;
const CY = 120;
const R = 70; // радиус кольца
const RING_GAP = 3; // зазор между сегментами (контраст)

type Props = {
  title: string;
  stats: CategoryStat[];
  currency: string;
};

// Кольцевая (donut) диаграмма. Сегменты рисуются через stroke-dasharray на
// окружности и разделяются зазором RING_GAP (обводкой цветом фона), чтобы
// границы категорий читались. Названия категорий подписаны по периметру.
export const CategoryDonut = ({ title, stats, currency }: Props) => {
  if (stats.length === 0) {
    return (
      <div className="rounded-lg border p-4">
        <p className="mb-2 text-sm font-medium text-muted-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">Нет данных</p>
      </div>
    );
  }

  const total = stats.reduce((acc, s) => acc + Number(s.amount), 0);
  const CIRC = 2 * Math.PI * R;
  const labelR = R + 22; // радиус подписи (вне кольца)

  // Доли в суммарной окружности; с gap распределение чуть сложнее, поэтому
  // считаем долю от суммы сегментов с учётом зазоров.
  const segmentCIRC = CIRC - stats.length * RING_GAP;
  let cursor = 0;

  const segments = stats.map((s, i) => {
    const fraction = total > 0 ? Number(s.amount) / total : 0;
    const dash = fraction * segmentCIRC;
    const start = cursor;
    cursor += dash + RING_GAP;
    return { s, i, dash, start, fraction };
  });

  const labelPos = (fraction: number, start: number) => {
    // Угол середины сегмента в радианах (кольцо начинается сверху, по часовой).
    const mid = start + (fraction * segmentCIRC) / 2;
    const angle = (mid / CIRC) * 2 * Math.PI - Math.PI / 2;
    return {
      x: CX + labelR * Math.cos(angle),
      y: CY + labelR * Math.sin(angle),
    };
  };

  return (
    <div className="rounded-lg border p-4">
      <p className="mb-3 text-sm font-medium text-muted-foreground">{title}</p>

      <svg viewBox="0 0 240 240" className="h-56 w-56 shrink-0">
        {/* Фон кольца */}
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--background)" strokeWidth={22 + RING_GAP} />

        {/* Сегменты */}
        {segments.map(({ s, i, dash, start }) => {
          const color = s.color ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length];
          return (
            <circle
              key={s.category_name + i}
              cx={CX}
              cy={CY}
              r={R}
              fill="none"
              stroke={color}
              strokeWidth={22}
              strokeDasharray={`${dash} ${CIRC - dash}`}
              strokeDashoffset={-start}
              transform="rotate(-90 120 120)"
            />
          );
        })}

        {/* Подписи категорий по периметру */}
        {segments.map(({ s, i, fraction, start }) => {
          const { x, y } = labelPos(fraction, start);
          return (
            <text
              key={"label" + i}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-[10px] font-medium fill-muted-foreground"
            >
              {s.category_name}
            </text>
          );
        })}
      </svg>

      {/* Легенда с суммами */}
      <ul className="mt-3 flex flex-col gap-1.5">
        {segments.map(({ s, i, fraction }) => {
          const color = s.color ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length];
          const pct = Math.round(fraction * 100);
          return (
            <li key={s.category_name + i} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                <span className="truncate">{s.category_name}</span>
              </span>
              <span className="shrink-0 text-muted-foreground">
                {formatMoney(s.amount, currency)} · {pct}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};