import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Delete } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/api/client";
import { createOperation } from "@/api/transactions";
import { queryKeys } from "@/lib/queryKeys";
import { toISODate } from "@/lib/dates";
import { getErrorMessage } from "@/lib/errors";
import type { Category } from "@/api/types";

type Props = {
  accountId: string;
  categories: Category[];
  opType: "income" | "expense";
  currency: string;
};

const NBSP = "\u00A0";

const formatInput = (raw: string): string => {
  if (!raw) return "";
  const [int, dec] = raw.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return dec !== undefined ? `${grouped},${dec}` : grouped;
};

export const QuickAddPanel = ({
  accountId,
  categories,
  opType,
  currency,
}: Props) => {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState(() => toISODate(0));
  const [error, setError] = useState<string | null>(null);

  const filtered = categories.filter((c) => c.kind === opType);

  const canSubmit =
    amount.trim() !== "" && !Number.isNaN(Number(amount)) && Number(amount) > 0;

  const handleDigit = (digit: string) => {
    setAmount((prev) => {
      if (prev.includes(".")) {
        const [, dec] = prev.split(".");
        if (dec.length >= 2) return prev;
      } else if (prev.replace(/\D/g, "").length >= 15) {
        return prev;
      }
      if (prev === "0") return digit;
      return prev + digit;
    });
  };

  const handleDot = () => {
    setAmount((prev) =>
      prev.includes(".") ? prev : prev === "" ? "0." : `${prev}.`,
    );
  };

  const handleBackspace = () => {
    setAmount((prev) => prev.slice(0, -1));
  };

  const createMutation = useMutation({
    mutationFn: (categoryId: string) => {
      const num = Number(amount);
      const signed =
        opType === "expense" ? `-${Math.abs(num)}` : String(Math.abs(num));
      return createOperation(apiClient, {
        account_id: accountId,
        type: opType,
        amount: signed,
        occurred_on: occurredOn,
        category_id: categoryId,
        payee: null,
        description: null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.transactions(accountId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts });
      setAmount("");
      setError(null);
    },
    onError: (err) => {
      setError(getErrorMessage(err));
    },
  });

  const handleCategory = (categoryId: string) => {
    if (!canSubmit || createMutation.isPending) return;
    setError(null);
    createMutation.mutate(categoryId);
  };

  const keys: { label: string; onPress: () => void }[] = [
    { label: "1", onPress: () => handleDigit("1") },
    { label: "2", onPress: () => handleDigit("2") },
    { label: "3", onPress: () => handleDigit("3") },
    { label: "4", onPress: () => handleDigit("4") },
    { label: "5", onPress: () => handleDigit("5") },
    { label: "6", onPress: () => handleDigit("6") },
    { label: "7", onPress: () => handleDigit("7") },
    { label: "8", onPress: () => handleDigit("8") },
    { label: "9", onPress: () => handleDigit("9") },
    { label: ",", onPress: handleDot },
    { label: "0", onPress: () => handleDigit("0") },
    { label: "⌫", onPress: handleBackspace },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <div className="min-h-12 text-center text-4xl font-semibold tabular-nums">
            {formatInput(amount) || (
              <span className="text-muted-foreground">0</span>
            )}
          </div>
          <span className="text-sm text-muted-foreground">
            {currency}
            {amount.trim() === "" && " · введите сумму"}
          </span>
        </div>

        <label className="flex shrink-0 flex-col gap-1">
          <span className="text-sm text-muted-foreground">Дата</span>
          <Input
            type="date"
            value={occurredOn}
            onChange={(e) => setOccurredOn(e.target.value)}
            className="w-36 min-w-0"
          />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {keys.map((key) => (
          <Button
            key={key.label}
            type="button"
            variant="outline"
            size="lg"
            className="h-14 text-xl"
            onClick={key.onPress}
          >
            {key.label === "⌫" ? <Delete className="size-5" /> : key.label}
          </Button>
        ))}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Категории</p>
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Нет категорий. Создайте категорию на странице «Категории».
          </p>
        ) : (
          <div className="grid auto-cols-max grid-flow-col grid-rows-2 gap-2 overflow-x-auto pb-2">
            {filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleCategory(c.id)}
                disabled={!canSubmit || createMutation.isPending}
                className="inline-flex w-20 shrink-0 cursor-pointer flex-col items-center gap-1 rounded-xl border px-3 py-2 text-center transition-colors hover:bg-muted disabled:cursor-default disabled:opacity-50"
              >
                {c.icon && <span className="text-xl">{c.icon}</span>}
                <span className="w-full truncate text-xs">{c.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
