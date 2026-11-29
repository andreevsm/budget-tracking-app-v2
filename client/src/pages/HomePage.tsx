import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Modal } from "@/components/Modal";
import { CreateOperationForm } from "@/components/CreateOperationForm";
import { apiClient } from "@/api/client";
import { listAccounts } from "@/api/accounts";
import { listCategories } from "@/api/categories";
import { listOperationsByAccount } from "@/api/transactions";
import { type Operation } from "@/api/types";
import { formatMoney } from "@/lib/money";
import { clearTokens } from "@/auth/tokenStore";
import { useNavigate } from "react-router-dom";

const dayOffset = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().slice(0, 10);
};

const TODAY = dayOffset(0);
const YESTERDAY = dayOffset(1);

export const HomePage = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [accountId, setAccountId] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => listAccounts(apiClient),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => listCategories(apiClient),
  });

  const effectiveAccountId = accountId || accounts[0]?.id || "";
  const selectedAccount = accounts.find((a) => a.id === effectiveAccountId);
  const currency = selectedAccount?.currency ?? "RUB";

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
                {op.payee || op.description || "Без названия"}
              </p>
              <p className="text-sm text-muted-foreground">
                {categoryName(op) ?? ""}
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

  const handleLogout = () => {
    clearTokens();
    queryClient.clear();
    navigate("/login");
  };

  return (
    <div className="mx-auto max-w-2xl p-4">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Главная</h1>
        <div className="flex gap-2">
          <Link to="/accounts" className={buttonVariants({ variant: "outline" })}>
            Счета
          </Link>
          <Link
            to="/categories"
            className={buttonVariants({ variant: "outline" })}
          >
            Категории
          </Link>
          <Link
            to="/operations"
            className={buttonVariants({ variant: "outline" })}
          >
            Операции
          </Link>
          <Button type="button" variant="ghost" onClick={handleLogout}>
            Выйти
          </Button>
        </div>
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

      <div className="mb-6 flex justify-end">
        <Button type="button" onClick={() => setModalOpen(true)}>
          + Добавить операцию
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