import { Label } from "@/components/ui/label";

const PRESET_COLORS = [
  "",
  "#ef4444",
  "#f59e0b",
  "#22c55e",
  "#3b82f6",
  "#8b5cf6",
];

type Props = {
  value: string;
  onChange: (color: string) => void;
};

export const CategoryColorPicker = ({ value, onChange }: Props) => (
  <div>
    <Label>Цвет</Label>
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {PRESET_COLORS.map((c) => (
        <button
          key={c || "none"}
          type="button"
          aria-label={c ? `Цвет ${c}` : "Без цвета"}
          onClick={() => onChange(c)}
          className={`size-7 cursor-pointer rounded-full border ${
            value === c ? "border-ring ring-2 ring-ring/50" : "border-border"
          }`}
          style={{
            backgroundColor: c || "transparent",
            ...(c === "" && {
              backgroundImage:
                "linear-gradient(45deg, #ef4444 25%, transparent 25%, transparent 75%, #ef4444 75%)",
              backgroundSize: "6px 6px",
            }),
          }}
        />
      ))}

      <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-input px-2 py-1 text-sm text-muted-foreground hover:bg-muted">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#3b82f6"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
        />
        Свой цвет
      </label>
    </div>
  </div>
);
