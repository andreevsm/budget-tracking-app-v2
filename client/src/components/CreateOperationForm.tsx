import { useState, type FormEvent } from "react";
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
import { apiClient } from "@/api/client";
import { listCategories } from "@/api/categories";
import { createOperation } from "@/api/transactions";
import { queryKeys } from "@/lib/queryKeys";
import { getErrorMessage } from "@/lib/errors";
import { todayISO } from "@/lib/dates";
import type { CreateOperationInput } from "@/api/types";

type Props = {
  accountId: string;
  onCreated?: () => void;
};

export const CreateOperationForm = ({ accountId, onCreated }: Props) => {
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => listCategories(apiClient),
  });

  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [occurredOn, setOccurredOn] = useState(todayISO);
  const [payee, setPayee] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (input: CreateOperationInput) => createOperation(apiClient, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.transactions(accountId),
      });
      setAmount("");
      setPayee("");
      setDescription("");
      onCreated?.();
    },
    onError: (err) => {
      setFormError(getErrorMessage(err));
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const num = Number(amount);
    if (!amount.trim() || Number.isNaN(num)) {
      setFormError("Введите сумму");
      return;
    }

    const signed = type === "expense" ? `-${Math.abs(num)}` : String(Math.abs(num));

    createMutation.mutate({
      account_id: accountId,
      type,
      amount: signed,
      occurred_on: occurredOn,
      category_id: categoryId || null,
      payee: payee.trim() || null,
      description: description.trim() || null,
    });
  };

  const filteredCategories = categories.filter((c) => c.kind === type);

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle>Новая операция</CardTitle>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Тип</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={type === "expense" ? "default" : "outline"}
                onClick={() => setType("expense")}
              >
                Расход
              </Button>
              <Button
                type="button"
                variant={type === "income" ? "default" : "outline"}
                onClick={() => setType("income")}
              >
                Доход
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="amount">Сумма</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="category">Категория</Label>
            <select
              id="category"
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Без категории</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="occurredOn">Дата</Label>
            <Input
              id="occurredOn"
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="payee">Контрагент</Label>
            <Input
              id="payee"
              type="text"
              placeholder="Кому/от кого"
              value={payee}
              onChange={(e) => setPayee(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="description">Описание</Label>
            <Input
              id="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {formError && <p className="text-sm text-destructive">{formError}</p>}
        </CardContent>

        <CardFooter>
          <Button
            type="submit"
            className="w-full"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? "Создание…" : "Создать операцию"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};