import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { apiClient } from "@/api/client";
import { listAccounts } from "@/api/accounts";
import { listCategories } from "@/api/categories";
import { deleteOperation, listOperationsByAccount, updateOperation } from "@/api/transactions";
import { CreateOperationForm } from "@/components/CreateOperationForm";
import {
  ApiError,
  type Operation,
  type UpdateOperationInput,
} from "@/api/types";
import { formatMoney } from "@/lib/money";

export const OperationsPage = () => {
  const queryClient = useQueryClient();

  const [accountId, setAccountId] = useState("");

  // 1. Счета и категории — для селектов
  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => listAccounts(apiClient),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => listCategories(apiClient),
  });

  // Если пользователь ещё не выбрал счёт — используем первый
  const effectiveAccountId = accountId || accounts[0]?.id || "";

  const selectedAccount = accounts.find((a) => a.id === effectiveAccountId);
  const currency = selectedAccount?.currency ?? "RUB";

  // 2. Список операций выбранного счёта
  const {
    data: operations = [],
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: ["transactions", effectiveAccountId],
    queryFn: () => listOperationsByAccount(apiClient, effectiveAccountId),
    enabled: Boolean(effectiveAccountId),
  });

  // 3. Удаление
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteOperation(apiClient, id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["transactions", effectiveAccountId],
      });
    },
  });

  // 5. Редактирование
  const [editingId, setEditingId] = useState<string | null>(null);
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
        queryKey: ["transactions", effectiveAccountId],
      });
      setEditingId(null);
    },
    onError: (err) => {
      setEditError(err instanceof ApiError ? err.message : "Сервер недоступен");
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
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Операции</h1>
        <Link to="/" className={buttonVariants({ variant: "ghost" })}>
          На главную
        </Link>
      </header>

      <div className="mb-4 flex flex-col gap-2">
        <Label htmlFor="account">Счёт</Label>
        <select
          id="account"
          className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
          value={effectiveAccountId}
          onChange={(e) => setAccountId(e.target.value)}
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

      {/* Список операций */}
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
                  <select
                    className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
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
                  </select>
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
                    <Button type="submit" size="sm" disabled={updateMutation.isPending}>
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
                      {op.payee || op.description || "Без названия"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {op.occurred_on}
                      {op.category_id
                        ? ` · ${
                            categories.find((c) => c.id === op.category_id)?.name ??
                            "?"
                          }`
                        : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`font-medium ${
                        op.type === "expense"
                          ? "text-destructive"
                          : "text-emerald-600"
                      }`}
                    >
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

      {/* Форма создания */}
      <div className="mt-6">
        <CreateOperationForm accountId={effectiveAccountId} />
      </div>
    </div>
  );
};