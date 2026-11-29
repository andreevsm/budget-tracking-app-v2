import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { apiClient } from "@/api/client";
import { createAccount, listAccounts, listCurrencies } from "@/api/accounts";
import { ApiError, type CreateAccountInput } from "@/api/types";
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
    queryKey: ["accounts"],
    queryFn: () => listAccounts(apiClient),
  });

  const { data: currencies = [] } = useQuery({
    queryKey: ["currencies"],
    queryFn: () => listCurrencies(apiClient),
  });

  // 2. Запись: создание счёта + инвалидация кэша, чтобы список перезагрузился
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<string>("checking");
  const [currency, setCurrency] = useState("RUB");
  const [formError, setFormError] = useState<string | null>(null);

  const createAccountMutation = useMutation({
    mutationFn: (input: CreateAccountInput) => createAccount(apiClient, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setName("");
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setFormError("Счёт с таким названием уже существует");
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError("Сервер недоступен. Попробуйте позже");
      }
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setFormError("Введите название счёта");
      return;
    }

    setFormError(null);
    createAccountMutation.mutate({
      name: name.trim(),
      account_type: accountType,
      currency,
    });
  };

  const currencySymbol = (code: string) =>
    currencies.find((c) => c.code === code)?.symbol ?? code;

  const accountTypeLabel = (type: string) =>
    ACCOUNT_TYPES.find((t) => t.value === type)?.label ?? type;

  return (
    <div className="mx-auto max-w-2xl p-4">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Счета</h1>
        <Link to="/" className={buttonVariants({ variant: "ghost" })}>
          На главную
        </Link>
      </header>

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
                <CardContent className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">{account.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {accountTypeLabel(account.account_type)} ·{" "}
                      {account.currency}
                    </p>
                  </div>
                  <p className="font-medium">
                    {formatMoney(account.opening_balance, account.currency)}{" "}
                    {currencySymbol(account.currency)}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </section>
      )}

      <Card className="mt-6">
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle>Новый счёт</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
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
              <select
                id="accountType"
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="currency">Валюта</Label>
              <select
                id="currency"
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}
          </CardContent>

          <CardFooter>
            <Button
              type="submit"
              className="w-full"
              disabled={createAccountMutation.isPending}
            >
              {createAccountMutation.isPending ? "Создание…" : "Создать счёт"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};