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
import { createCategory, listCategories } from "@/api/categories";
import { ApiError, type CreateCategoryInput } from "@/api/types";

const KINDS = [
  { value: "expense", label: "Расход" },
  { value: "income", label: "Доход" },
] as const;

const PRESET_COLORS = ["", "#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#8b5cf6"];

export const CategoriesPage = () => {
  const queryClient = useQueryClient();

  // 1. Чтение: категории — серверное состояние в кэше Query
  const {
    data: categories,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: () => listCategories(apiClient),
  });

  // 2. Запись: создание категории + инвалидация кэша
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [color, setColor] = useState("");
  const [icon, setIcon] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const createCategoryMutation = useMutation({
    mutationFn: (input: CreateCategoryInput) => createCategory(apiClient, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setName("");
      setIcon("");
      setColor("");
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setFormError("Категория с таким названием уже существует");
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
      setFormError("Введите название категории");
      return;
    }

    setFormError(null);
    createCategoryMutation.mutate({
      name: name.trim(),
      kind,
      color: color || null,
      icon: icon.trim() || null,
    });
  };

  const grouped = {
    expense: (categories ?? []).filter((c) => c.kind === "expense"),
    income: (categories ?? []).filter((c) => c.kind === "income"),
  };

  const renderGroup = (title: string, list: typeof categories) => (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
      {list?.length === 0 ? (
        <p className="text-sm text-muted-foreground">Пока пусто</p>
      ) : (
        list?.map((category) => (
          <div
            key={category.id}
            className="flex items-center gap-3 rounded-lg border px-3 py-2"
          >
            <span
              className="size-3 shrink-0 rounded-full"
              style={{ backgroundColor: category.color ?? "#9ca3af" }}
            />
            <span className="font-medium">{category.name}</span>
            {category.icon && (
              <span className="text-sm text-muted-foreground">
                {category.icon}
              </span>
            )}
          </div>
        ))
      )}
    </section>
  );

  return (
    <div className="mx-auto max-w-2xl p-4">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Категории</h1>
        <Link to="/" className={buttonVariants({ variant: "ghost" })}>
          На главную
        </Link>
      </header>

      {isPending ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : isError ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : (
        <div className="flex flex-col gap-6">
          {renderGroup("Расходы", grouped.expense)}
          {renderGroup("Доходы", grouped.income)}
        </div>
      )}

      <Card className="mt-6">
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle>Новая категория</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Название</Label>
              <Input
                id="name"
                type="text"
                placeholder="Например, «Продукты»"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Тип</Label>
              <div className="flex gap-2">
                {KINDS.map((k) => (
                  <Button
                    key={k.value}
                    type="button"
                    variant={kind === k.value ? "default" : "outline"}
                    onClick={() => setKind(k.value)}
                  >
                    {k.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Цвет</Label>
              <div className="flex gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c || "none"}
                    type="button"
                    aria-label={c ? `Цвет ${c}` : "Без цвета"}
                    onClick={() => setColor(c)}
                    className={`size-7 rounded-full border ${
                      color === c
                        ? "border-ring ring-2 ring-ring/50"
                        : "border-border"
                    }`}
                    style={{
                      backgroundColor: c || "transparent",
                      ...(c === "" && {
                        backgroundImage:
                          "linear-gradient(45deg, #ef4444 25%, transparent 25%, transparent 75%, #ef4444 75%)",
                        backgroundSize: "6px 6px",
                      }),
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="icon">Иконка</Label>
              <Input
                id="icon"
                type="text"
                placeholder="Например, 🍎 или название иконки"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
              />
            </div>

            {formError && <p className="text-sm text-destructive">{formError}</p>}
          </CardContent>

          <CardFooter>
            <Button
              type="submit"
              className="w-full"
              disabled={createCategoryMutation.isPending}
            >
              {createCategoryMutation.isPending ? "Создание…" : "Создать категорию"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};