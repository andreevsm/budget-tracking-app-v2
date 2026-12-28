import { useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import { apiClient } from "@/api/client";
import {
  createAccount,
  deleteAccount,
  listAccounts,
  listCurrencies,
  updateAccount,
} from "@/api/accounts";
import { queryKeys } from "@/lib/queryKeys";
import { getErrorMessage } from "@/lib/errors";
import type {
  Account,
  CreateAccountInput,
  UpdateAccountInput,
} from "@/api/types";
import { formatMoney } from "@/lib/money";

const ACCOUNT_TYPES = [
  { value: "checking", label: "Текущий" },
  { value: "savings", label: "Накопительный" },
  { value: "credit_card", label: "Кредитная карта" },
  { value: "cash", label: "Наличные" },
  { value: "investment", label: "Инвестиционный" },
  { value: "loan", label: "Кредит" },
  { value: "other", label: "Другое" },
] as const;

export const AccountsPage = () => {
  const queryClient = useQueryClient();

  // 1. Чтение: счета и валюты — серверное состояние в кэше Query
  const {
    data: accounts,
    isPending: accountsPending,
    isError: accountsError,
    error: accountsErrorObj,
  } = useQuery({
    queryKey: queryKeys.accounts,
    queryFn: () => listAccounts(apiClient),
  });

  const { data: currencies = [] } = useQuery({
    queryKey: queryKeys.currencies,
    queryFn: () => listCurrencies(apiClient),
  });

  // 2. Запись: создание счёта
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<string>("checking");
  const [currency, setCurrency] = useState("RUB");
  const [initialBalance, setInitialBalance] = useState("0");
  const [formError, setFormError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const createAccountMutation = useMutation({
    mutationFn: (input: CreateAccountInput) => createAccount(apiClient, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts });
      setName("");
      setInitialBalance("0");
      setCreateOpen(false);
    },
    onError: (err) => {
      setFormError(
        getErrorMessage(err, "Счёт с таким названием уже существует"),
      );
    },
  });

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setFormError("Введите название счёта");
      return;
    }

    const num = Number(initialBalance);
    if (initialBalance.trim() === "" || Number.isNaN(num)) {
      setFormError("Введите корректный начальный баланс");
      return;
    }

    setFormError(null);
    createAccountMutation.mutate({
      name: name.trim(),
      account_type: accountType,
      currency,
      opening_balance: String(num),
    });
  };

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCurrency, setEditCurrency] = useState("RUB");
  const [editBalance, setEditBalance] = useState("");
  const [editIsMain, setEditIsMain] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const startEdit = (account: Account) => {
    setEditingId(account.id);
    setEditName(account.name);
    setEditCurrency(account.currency);
    setEditBalance(account.balance);
    setEditIsMain(account.is_main);
    setEditError(null);
  };

  const updateMutation = useMutation({
    mutationFn: (args: { id: string; input: UpdateAccountInput }) =>
      updateAccount(apiClient, args.id, args.input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts });
      setEditingId(null);
    },
    onError: (err) => {
      setEditError(
        getErrorMessage(err, "Счёт с таким названием уже существует"),
      );
    },
  });

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    setEditError(null);

    if (!editName.trim()) {
      setEditError("Введите название счёта");
      return;
    }

    const num = Number(editBalance);
    if (editBalance.trim() === "" || Number.isNaN(num)) {
      setEditError("Введите корректный баланс");
      return;
    }

    updateMutation.mutate({
      id: editingId!,
      input: {
        name: editName.trim(),
        currency: editCurrency,
        opening_balance: String(num),
        is_main: editIsMain,
      },
    });
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAccount(apiClient, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts });
    },
  });

  const handleDelete = (account: Account) => {
    const confirmed = window.confirm(
      `Удалить счёт «${account.name}»? Его история операций останется в базе, но счёт скроется из списка.`,
    );
    if (confirmed) {
      deleteMutation.mutate(account.id);
    }
  };

  const currencySymbol = (code: string) =>
    currencies.find((c) => c.code === code)?.symbol ?? code;

  const accountTypeLabel = (type: string) =>
    ACCOUNT_TYPES.find((t) => t.value === type)?.label ?? type;

  return (
    <div className="mx-auto max-w-2xl p-4">
      <div className="mb-6 flex justify-end">
        <Button type="button" onClick={() => setCreateOpen(true)}>
          Создать счёт
        </Button>
      </div>

      {accountsPending ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : accountsError ? (
        <p className="text-sm text-destructive">{accountsErrorObj.message}</p>
      ) : (
        <section className="flex flex-col gap-3">
          {accounts!.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Счетов пока нет. Создайте первый ниже.
            </p>
          ) : (
            accounts!.map((account) => (
              <Card key={account.id}>
                <CardContent className="flex items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium">
                      <span className="truncate">{account.name}</span>
                      {account.is_main && (
                        <span className="shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-xs font-medium text-primary">
                          Основной
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {accountTypeLabel(account.account_type)} ·{" "}
                      {account.currency}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <p className="font-medium">
                      {formatMoney(account.balance, account.currency)}{" "}
                      {currencySymbol(account.currency)}
                    </p>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Редактировать счёт ${account.name}`}
                      onClick={() => startEdit(account)}
                    >
                      ✎
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Удалить счёт ${account.name}`}
                      onClick={() => handleDelete(account)}
                    >
                      ✕
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </section>
      )}

      <Modal
        title="Новый счёт"
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateSubmit}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Название</Label>
              <Input
                id="name"
                type="text"
                placeholder="Например, «Зарплатная карта»"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="accountType">Тип счёта</Label>
              <Select
                id="accountType"
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="currency">Валюта</Label>
              <Select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="initialBalance">Начальный баланс</Label>
              <Input
                id="initialBalance"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
              />
            </div>

            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={createAccountMutation.isPending}
            >
              {createAccountMutation.isPending ? "Создание…" : "Создать счёт"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Редактировать счёт"
        open={editingId !== null}
        onClose={() => setEditingId(null)}
      >
        <form onSubmit={handleEditSubmit}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="editName">Название</Label>
              <Input
                id="editName"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="editCurrency">Валюта</Label>
              <Select
                id="editCurrency"
                value={editCurrency}
                onChange={(e) => setEditCurrency(e.target.value)}
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="editBalance">Баланс на счёте</Label>
              <Input
                id="editBalance"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={editBalance}
                onChange={(e) => setEditBalance(e.target.value)}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editIsMain}
                onChange={(e) => setEditIsMain(e.target.checked)}
                className="size-4 cursor-pointer accent-primary"
              />
              Основной счёт (показывать первым)
            </label>

            {editError && (
              <p className="text-sm text-destructive">{editError}</p>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Сохранение…" : "Сохранить"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
