import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { buttonVariants } from "@/components/ui/button-variants";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { AccountSelect } from "@/components/AccountSelect";
import { CategoryDonut } from "@/components/CategoryDonut";
import { useAccounts } from "@/hooks/useAccounts";
import { apiClient } from "@/api/client";
import { getStatistics } from "@/api/statistics";
import { queryKeys } from "@/lib/queryKeys";
import { toISODate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { StatBucket } from "@/api/types";

const BUCKETS: { value: StatBucket; label: string }[] = [
  { value: "day", label: "День" },
  { value: "week", label: "Неделя" },
  { value: "month", label: "Месяц" },
  { value: "year", label: "Год" },
];

export const StatisticsPage = () => {
  const { accounts, effectiveAccountId, currency, setSelectedId } =
    useAccounts();

  const [from, setFrom] = useState(() => toISODate(30));
  const [to, setTo] = useState(() => toISODate(0));
  const [bucket, setBucket] = useState<StatBucket>("month");

  const {
    data: stats,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.statistics(effectiveAccountId, from, to, bucket),
    queryFn: () =>
      getStatistics(apiClient, effectiveAccountId, from, to, bucket),
    enabled: Boolean(effectiveAccountId && from && to),
  });

  // Ширина полоски пропорциональна максимуму среди периодов.
  // Number() здесь — только для расчёта ширины, деньги не складываются.
  // reduce вместо Math.max(...spread): не уронит стек на большом by_period.
  const byPeriod = stats?.by_period ?? [];
  const max = byPeriod.reduce(
    (acc, p) => Math.max(acc, Number(p.income) + Number(p.expense)),
    0,
  );

  const byCategory = stats?.by_category ?? [];
  const expenseByCategory = byCategory.filter((c) => c.kind === "expense");
  const incomeByCategory = byCategory.filter((c) => c.kind === "income");

  return (
    <div className="mx-auto max-w-2xl p-4">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Статистика</h1>
        <Link to="/" className={buttonVariants({ variant: "ghost" })}>
          На главную
        </Link>
      </header>

      <AccountSelect
        accounts={accounts}
        value={effectiveAccountId}
        onChange={setSelectedId}
      />

      {/* Период */}
      <div className="mb-4 grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="from">С</Label>
          <Input
            id="from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="to">По</Label>
          <Input
            id="to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-2">
        <Label htmlFor="bucket">Периодичность</Label>
        <Select
          id="bucket"
          value={bucket}
          onChange={(e) => setBucket(e.target.value as StatBucket)}
        >
          {BUCKETS.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label}
            </option>
          ))}
        </Select>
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
        <section className="flex flex-col gap-4">
          {/* Итоги */}
          <div className="flex gap-4">
            <div className="flex-1 rounded-lg border p-3">
              <p className="text-sm text-muted-foreground">Доход</p>
              <p className="text-lg font-medium text-emerald-600">
                {formatMoney(stats.total_income, currency)}
              </p>
            </div>
            <div className="flex-1 rounded-lg border p-3">
              <p className="text-sm text-muted-foreground">Расход</p>
              <p className="text-lg font-medium text-destructive">
                {formatMoney(stats.total_expense, currency)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <CategoryDonut
              title="Расходы по категориям"
              stats={expenseByCategory}
              currency={currency}
            />
            <CategoryDonut
              title="Доходы по категориям"
              stats={incomeByCategory}
              currency={currency}
            />
          </div>

          {/* Периоды */}
          {byPeriod.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Нет данных за период.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {byPeriod.map((p) => (
                <div key={p.period} className="rounded-lg border px-3 py-2">
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{p.period}</span>
                    <span className="flex gap-2">
                      <span className="text-emerald-600">
                        {formatMoney(p.income, currency)}
                      </span>
                      <span className="text-destructive">
                        {formatMoney(p.expense, currency)}
                      </span>
                    </span>
                  </div>
                  <div className="flex gap-0.5">
                    <div
                      className="h-2 rounded bg-emerald-500"
                      style={{
                        width:
                          max > 0 ? `${(Number(p.income) / max) * 100}%` : "0%",
                      }}
                    />
                    <div
                      className="h-2 rounded bg-red-500"
                      style={{
                        width:
                          max > 0
                            ? `${(Number(p.expense) / max) * 100}%`
                            : "0%",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
