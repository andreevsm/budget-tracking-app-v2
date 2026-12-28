import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/api/client";
import { updateOperation } from "@/api/transactions";
import { queryKeys } from "@/lib/queryKeys";
import { getErrorMessage } from "@/lib/errors";
import type { Category, Operation } from "@/api/types";

type Props = {
  operation: Operation;
  categories: Category[];
  accountId: string;
  onSaved?: () => void;
};

export const EditOperationForm = ({
  operation,
  categories,
  accountId,
  onSaved,
}: Props) => {
  const queryClient = useQueryClient();

  const [amount, setAmount] = useState(
    String(Math.abs(Number(operation.amount))),
  );
  const [categoryId, setCategoryId] = useState(operation.category_id ?? "");
  const [occurredOn, setOccurredOn] = useState(operation.occurred_on);
  const [payee, setPayee] = useState(operation.payee ?? "");
  const [description, setDescription] = useState(operation.description ?? "");
  const [formError, setFormError] = useState<string | null>(null);

  const updateMutation = useMutation({
    mutationFn: () => {
      const num = Number(amount);
      const signed =
        operation.type === "expense"
          ? `-${Math.abs(num)}`
          : String(Math.abs(num));

      return updateOperation(apiClient, operation.id, {
        amount: signed,
        occurred_on: occurredOn,
        category_id: categoryId || null,
        payee: payee.trim() || null,
        description: description.trim() || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.transactions(accountId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts });
      onSaved?.();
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

    updateMutation.mutate();
  };

  const filteredCategories = categories.filter(
    (c) => c.kind === operation.type,
  );

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="amount">Сумма</Label>
        <Input
          id="amount"
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="category">Категория</Label>
        <Select
          id="category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">Без категории</option>
          {filteredCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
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

      <Button type="submit" disabled={updateMutation.isPending}>
        {updateMutation.isPending ? "Сохранение…" : "Сохранить"}
      </Button>
    </form>
  );
};
