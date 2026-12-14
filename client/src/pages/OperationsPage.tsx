import { useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import { AccountSelect } from "@/components/AccountSelect";
import { useAccounts } from "@/hooks/useAccounts";
import { CreateOperationForm } from "@/components/CreateOperationForm";
import { CategoryLabel } from "@/components/CategoryLabel";
import { apiClient } from "@/api/client";
import { listCategories } from "@/api/categories";
import {
  deleteOperation,
  listOperationsByAccount,
  updateOperation,
} from "@/api/transactions";
import { queryKeys } from "@/lib/queryKeys";
import { getErrorMessage } from "@/lib/errors";
import { operationTitle } from "@/lib/operations";
import { type Operation, type UpdateOperationInput } from "@/api/types";
import { formatMoney } from "@/lib/money";

export const OperationsPage = () => {
  const queryClient = useQueryClient();
  const { accounts, effectiveAccountId, currency, setSelectedId } =
    useAccounts();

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

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteOperation(apiClient, id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.transactions(effectiveAccountId),
      });
    },
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editAmount, setEditAmount] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editOccurredOn, setEditOccurredOn] = useState("");
  const [editPayee, setEditPayee] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const startEdit = (op: Operation) => {
    setEditingId(op.id);
    setEditAmount(String(Math.abs(Number(op.amount))));
    setEditCategoryId(op.category_id ?? "");
    setEditOccurredOn(op.occurred_on);
    setEditPayee(op.payee ?? "");
    setEditDescription(op.description ?? "");
    setEditError(null);
  };

  const updateMutation = useMutation({
    mutationFn: (args: { id: string; input: UpdateOperationInput }) =>
      updateOperation(apiClient, args.id, args.input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.transactions(effectiveAccountId),
      });
      setEditingId(null);
    },
    onError: (err) => {
      setEditError(getErrorMessage(err));
    },
  });

  const handleEditSubmit = (e: FormEvent, op: Operation) => {
    e.preventDefault();
    setEditError(null);

    const num = Number(editAmount);
    if (!editAmount.trim() || Number.isNaN(num)) {
      setEditError("Введите сумму");
      return;
    }

    const signed =
      op.type === "expense" ? `-${Math.abs(num)}` : String(Math.abs(num));

    updateMutation.mutate({
      id: op.id,
      input: {
        amount: signed,
        occurred_on: editOccurredOn,
        category_id: editCategoryId || null,
        payee: editPayee.trim() || null,
        description: editDescription.trim() || null,
      },
    });
  };

  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="mb-6 text-2xl font-medium">Операции</h1>

      <div className="mb-6 flex justify-end">
        <Button
          type="button"
          disabled={!effectiveAccountId}
          onClick={() => setCreateOpen(true)}
        >
          Создать операцию
        </Button>
      </div>

      <AccountSelect
        accounts={accounts}
        value={effectiveAccountId}
        onChange={setSelectedId}
      />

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
      ) : operations.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Операций пока нет. Создайте первую ниже.
        </p>
      ) : (
        <section className="flex flex-col gap-2">
          {operations.map((op) => (
            <div key={op.id} className="rounded-lg border px-3 py-2">
              {editingId === op.id ? (
                <form
                  onSubmit={(e) => handleEditSubmit(e, op)}
                  className="flex flex-col gap-2"
                >
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      placeholder="Сумма"
                    />
                    <Input
                      type="date"
                      value={editOccurredOn}
                      onChange={(e) => setEditOccurredOn(e.target.value)}
                    />
                  </div>
                  <Select
                    value={editCategoryId}
                    onChange={(e) => setEditCategoryId(e.target.value)}
                  >
                    <option value="">Без категории</option>
                    {categories
                      .filter((c) => c.kind === op.type)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </Select>
                  <Input
                    type="text"
                    value={editPayee}
                    onChange={(e) => setEditPayee(e.target.value)}
                    placeholder="Контрагент"
                  />
                  <Input
                    type="text"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Описание"
                  />
                  {editError && (
                    <p className="text-sm text-destructive">{editError}</p>
                  )}
                  <div className="flex gap-2">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={updateMutation.isPending}
                    >
                      Сохранить
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingId(null)}
                    >
                      Отмена
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">
                      <CategoryLabel
                        category={
                          op.category_id
                            ? categories.find(
                                (c) => c.id === op.category_id,
                              )
                            : undefined
                        }
                        fallback={
                          op.category_id
                            ? "Без категории"
                            : operationTitle(op)
                        }
                      />
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {[op.payee, op.description].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-medium text-foreground">
                      {formatMoney(op.amount, currency)}
                    </span>
                    {op.type !== "transfer" && (
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => startEdit(op)}
                      >
                        ✎
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => deleteMutation.mutate(op.id)}
                    >
                      ✕
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <Modal
        title="Новая операция"
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      >
        <CreateOperationForm
          accountId={effectiveAccountId}
          onCreated={() => setCreateOpen(false)}
        />
      </Modal>
    </div>
  );
};
