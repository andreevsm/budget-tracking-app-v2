import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import { CreateOperationForm } from "@/components/CreateOperationForm";
import { AccountSelect } from "@/components/AccountSelect";
import { useAccounts } from "@/hooks/useAccounts";
import { apiClient } from "@/api/client";
import { listCategories } from "@/api/categories";
import { listOperationsByAccount } from "@/api/transactions";
import { queryKeys } from "@/lib/queryKeys";
import { toISODate } from "@/lib/dates";
import { operationTitle } from "@/lib/operations";
import type { Operation } from "@/api/types";
import { formatMoney } from "@/lib/money";

const TODAY = toISODate(0);
const YESTERDAY = toISODate(1);

export const HomePage = () => {
  const { accounts, effectiveAccountId, currency, setSelectedId } =
    useAccounts();

  const [modalOpen, setModalOpen] = useState(false);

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

  const todayOps = operations.filter((op) => op.occurred_on === TODAY);
  const yesterdayOps = operations.filter((op) => op.occurred_on === YESTERDAY);

  const categoryName = (op: Operation) =>
    categories.find((c) => c.id === op.category_id)?.name;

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
                {op.category_id
                  ? (categoryName(op) ?? "Без категории")
                  : operationTitle(op)}
              </p>
              <p className="text-sm text-muted-foreground">
                {[op.payee, op.description].filter(Boolean).join(" · ")}
              </p>
            </div>
            <span
              className={`shrink-0 font-medium ${
                op.type === "expense" ? "text-destructive" : "text-emerald-600"
              }`}
            >
              {formatMoney(op.amount, currency)}
            </span>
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
      />

      <Button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label="Добавить операцию"
        className="fixed bottom-20 right-4 z-20 size-14 rounded-full p-0 shadow-lg md:bottom-6 md:right-6"
      >
        <Plus className="size-6" />
      </Button>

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
      ) : (
        <div className="flex flex-col gap-6">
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
        </div>
      )}

      <Modal
        title="Новая операция"
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      >
        <CreateOperationForm
          accountId={effectiveAccountId}
          onCreated={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  );
};
