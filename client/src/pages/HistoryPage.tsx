import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Pencil, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import { CategoryLabel } from "@/components/CategoryLabel";
import { EditOperationForm } from "@/components/EditOperationForm";
import { AccountSelect } from "@/components/AccountSelect";
import { useAccounts } from "@/hooks/useAccounts";
import { apiClient } from "@/api/client";
import { listCategories } from "@/api/categories";
import { deleteOperation, listOperationsByAccount } from "@/api/transactions";
import { queryKeys } from "@/lib/queryKeys";
import { operationTitle } from "@/lib/operations";
import { formatMoney } from "@/lib/money";
import type { Operation } from "@/api/types";

const MONTHS_NOMINATIVE = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

const MONTHS_GENITIVE = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

const currentMonth = () => {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
};

export const HistoryPage = () => {
  const queryClient = useQueryClient();
  const { accounts, effectiveAccountId, currency, setSelectedId } =
    useAccounts();

  const [cursor, setCursor] = useState(currentMonth);

  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;

  const prevMonth = () =>
    setCursor((c) =>
      c.month === 0
        ? { year: c.year - 1, month: 11 }
        : { year: c.year, month: c.month - 1 },
    );

  const nextMonth = () =>
    setCursor((c) =>
      c.month === 11
        ? { year: c.year + 1, month: 0 }
        : { year: c.year, month: c.month + 1 },
    );

  const now = currentMonth();
  const isCurrentMonth = cursor.year === now.year && cursor.month === now.month;

  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => listCategories(apiClient),
  });

  const {
    data: operations = [],
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.transactions(effectiveAccountId),
    queryFn: () => listOperationsByAccount(apiClient, effectiveAccountId),
    enabled: Boolean(effectiveAccountId),
  });

  const [editingOp, setEditingOp] = useState<Operation | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteOperation(apiClient, id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.transactions(effectiveAccountId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts });
    },
  });

  const handleDelete = (op: Operation) => {
    if (window.confirm("Удалить операцию?")) {
      deleteMutation.mutate(op.id);
    }
  };

  const categoryOf = (op: Operation) =>
    op.category_id
      ? categories.find((c) => c.id === op.category_id)
      : undefined;

  const byNewest = (a: Operation, b: Operation) =>
    b.created_at.localeCompare(a.created_at);

  const monthOps = operations
    .filter(
      (op) =>
        op.occurred_on.startsWith(monthKey) &&
        (op.type === "income" || op.type === "expense"),
    )
    .sort(byNewest);

  const byDay = new Map<string, Operation[]>();
  for (const op of monthOps) {
    const list = byDay.get(op.occurred_on) ?? [];
    list.push(op);
    byDay.set(op.occurred_on, list);
  }
  const days = [...byDay.keys()].sort((a, b) => b.localeCompare(a));

  const dayLabel = (date: string) => {
    const [, m, d] = date.split("-").map(Number);
    return `${d} ${MONTHS_GENITIVE[m - 1]}`;
  };

  const dayTotal = (ops: Operation[]) => {
    const sum = ops.reduce((acc, op) => acc + Number(op.amount), 0);
    const sign = sum > 0 ? "+" : "";
    return `${sign}${formatMoney(String(sum), currency)}`;
  };

  const renderList = (list: Operation[]) => (
    <div className="flex flex-col gap-2">
      {list.map((op) => (
        <div
          key={op.id}
          className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
        >
          <div className="min-w-0">
            <p className="font-medium">
              <CategoryLabel
                category={categoryOf(op)}
                fallback={op.category_id ? "Без категории" : operationTitle(op)}
              />
            </p>
            <p className="text-sm text-muted-foreground">
              {[op.payee, op.description].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <span className="font-medium text-foreground">
              {formatMoney(op.amount, currency)}
            </span>
            <button
              type="button"
              aria-label="Редактировать"
              onClick={() => setEditingOp(op)}
              className="cursor-pointer rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <Pencil className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Удалить"
              onClick={() => handleDelete(op)}
              className="cursor-pointer rounded p-1 text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash className="size-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl p-4">
      <AccountSelect
        accounts={accounts}
        value={effectiveAccountId}
        onChange={setSelectedId}
        hideLabel
      />

      <div className="mb-4 flex items-center justify-between">
        <Button type="button" variant="outline" size="icon" onClick={prevMonth}>
          <ChevronLeft className="size-4" />
        </Button>
        <div className="flex flex-col items-center">
          <span className="text-base font-semibold">
            {MONTHS_NOMINATIVE[cursor.month]} {cursor.year}
          </span>
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => setCursor(currentMonth)}
              className="cursor-pointer text-xs text-muted-foreground underline-offset-2 hover:underline"
            >
              К текущему месяцу
            </button>
          )}
        </div>
        <Button type="button" variant="outline" size="icon" onClick={nextMonth}>
          <ChevronRight className="size-4" />
        </Button>
      </div>

      {!effectiveAccountId ? (
        <p className="text-sm text-muted-foreground">
          {accounts.length === 0
            ? "Сначала создайте счёт на странице «Счета»."
            : "Выберите счёт."}
        </p>
      ) : isPending ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : isError ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : days.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          В этом месяце операций нет
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {days.map((day) => (
            <div key={day} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  {dayLabel(day)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {dayTotal(byDay.get(day)!)}
                </p>
              </div>
              {renderList(byDay.get(day)!)}
            </div>
          ))}
        </div>
      )}

      <Modal
        title="Редактировать операцию"
        open={Boolean(editingOp)}
        onClose={() => setEditingOp(null)}
      >
        {editingOp && (
          <EditOperationForm
            operation={editingOp}
            categories={categories}
            accountId={effectiveAccountId}
            onSaved={() => setEditingOp(null)}
          />
        )}
      </Modal>
    </div>
  );
};
