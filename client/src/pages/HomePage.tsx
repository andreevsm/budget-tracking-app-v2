import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash } from "lucide-react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Modal } from "@/components/Modal";
import { QuickAddPanel } from "@/components/QuickAddPanel";
import { CategoryLabel } from "@/components/CategoryLabel";
import { EditOperationForm } from "@/components/EditOperationForm";
import { AccountSelect } from "@/components/AccountSelect";
import { useAccounts } from "@/hooks/useAccounts";
import { apiClient } from "@/api/client";
import { listCategories } from "@/api/categories";
import { deleteOperation, listOperationsByAccount } from "@/api/transactions";
import { queryKeys } from "@/lib/queryKeys";
import { toISODate } from "@/lib/dates";
import { operationTitle } from "@/lib/operations";
import type { Operation } from "@/api/types";
import { formatMoney } from "@/lib/money";

export const HomePage = () => {
  const queryClient = useQueryClient();
  const { accounts, effectiveAccountId, selectedAccount, currency, setSelectedId } =
    useAccounts();

  const [opType, setOpType] = useState<"expense" | "income">("expense");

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

  const today = toISODate(0);
  const yesterday = toISODate(1);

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

  const byNewest = (a: Operation, b: Operation) =>
    b.created_at.localeCompare(a.created_at);

  const todayOps = operations
    .filter((op) => op.occurred_on === today && op.type === opType)
    .sort(byNewest);
  const yesterdayOps = operations
    .filter((op) => op.occurred_on === yesterday && op.type === opType)
    .sort(byNewest);

  const categoryOf = (op: Operation) =>
    op.category_id
      ? categories.find((c) => c.id === op.category_id)
      : undefined;

  const renderList = (list: Operation[]) =>
    list.length === 0 ? (
      <p className="text-sm text-muted-foreground">Операций нет</p>
    ) : (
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
                  fallback={
                    op.category_id ? "Без категории" : operationTitle(op)
                  }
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
      <div className="mb-1 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <AccountSelect
            accounts={accounts}
            value={effectiveAccountId}
            onChange={setSelectedId}
            hideLabel
          />
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs text-muted-foreground">Баланс</p>
          <p className="text-lg font-semibold tabular-nums">
            {formatMoney(selectedAccount?.balance ?? "0", currency)}
          </p>
        </div>
      </div>

      <div className="mb-6 mt-3 flex gap-2">
        <Button
          type="button"
          variant={opType === "expense" ? "default" : "outline"}
          className="flex-1"
          onClick={() => setOpType("expense")}
        >
          Расходы
        </Button>
        <Button
          type="button"
          variant={opType === "income" ? "default" : "outline"}
          className="flex-1"
          onClick={() => setOpType("income")}
        >
          Доходы
        </Button>
      </div>

      {!effectiveAccountId ? (
        <p className="text-sm text-muted-foreground">
          {accounts.length === 0
            ? "Сначала создайте счёт на странице «Счета»."
            : "Выберите счёт."}
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          <QuickAddPanel
            accountId={effectiveAccountId}
            categories={categories}
            opType={opType}
            currency={currency}
          />

          {isPending ? (
            <p className="text-sm text-muted-foreground">Загрузка…</p>
          ) : isError ? (
            <p className="text-sm text-destructive">{error.message}</p>
          ) : (
            <>
              <Card>
                <CardContent className="flex flex-col gap-2">
                  <CardTitle>Сегодня</CardTitle>
                  {renderList(todayOps)}
                </CardContent>
              </Card>
              <Card>
                <CardContent className="flex flex-col gap-2">
                  <CardTitle>Вчера</CardTitle>
                  {renderList(yesterdayOps)}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}

      <div className="mt-6">
        <Link
          to="/history"
          className={buttonVariants({ variant: "outline", className: "w-full" })}
        >
          История
        </Link>
      </div>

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
