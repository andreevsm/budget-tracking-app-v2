import { Label } from "@/components/ui/label";
import type { Account } from "@/api/types";

type Props = {
  accounts: Account[];
  value: string;
  onChange: (id: string) => void;
};

export const AccountSelect = ({ accounts, value, onChange }: Props) => (
  <div className="mb-4 flex flex-col gap-2">
    <Label htmlFor="account">Счёт</Label>
    <select
      id="account"
      className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="" disabled>
        Выберите счёт
      </option>
      {accounts.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name}
        </option>
      ))}
    </select>
  </div>
);
