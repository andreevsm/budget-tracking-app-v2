import { useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import { CategoryColorPicker } from "@/components/CategoryColorPicker";
import { apiClient } from "@/api/client";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "@/api/categories";
import { queryKeys } from "@/lib/queryKeys";
import { getErrorMessage } from "@/lib/errors";
import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/api/types";

const KINDS = [
  { value: "expense", label: "Расход" },
  { value: "income", label: "Доход" },
] as const;

export const CategoriesPage = () => {
  const queryClient = useQueryClient();

  // 1. Чтение: категории — серверное состояние в кэше Query
  const {
    data: categories,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => listCategories(apiClient),
  });

  // 2. Запись: создание категории + инвалидация кэша
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [color, setColor] = useState("");
  const [icon, setIcon] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const createCategoryMutation = useMutation({
    mutationFn: (input: CreateCategoryInput) =>
      createCategory(apiClient, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories });
      setName("");
      setIcon("");
      setColor("");
      setModalOpen(false);
    },
    onError: (err) => {
      setFormError(
        getErrorMessage(err, "Категория с таким названием уже существует"),
      );
    },
  });

  const handleCreateSubmit = (e: FormEvent) => {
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

  const [editing, setEditing] = useState<Category | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");
  const [editIcon, setEditIcon] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const startEdit = (category: Category) => {
    setEditing(category);
    setEditName(category.name);
    setEditColor(category.color ?? "");
    setEditIcon(category.icon ?? "");
    setEditError(null);
  };

  const updateMutation = useMutation({
    mutationFn: (args: { id: string; input: UpdateCategoryInput }) =>
      updateCategory(apiClient, args.id, args.input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories });
      setEditing(null);
    },
    onError: (err) => {
      setEditError(
        getErrorMessage(err, "Категория с таким названием уже существует"),
      );
    },
  });

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    setEditError(null);

    if (!editName.trim()) {
      setEditError("Введите название категории");
      return;
    }

    updateMutation.mutate({
      id: editing!.id,
      input: {
        name: editName.trim(),
        color: editColor || null,
        icon: editIcon.trim() || null,
      },
    });
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCategory(apiClient, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });

  const handleDelete = (category: Category) => {
    if (window.confirm(`Удалить категорию «${category.name}»?`)) {
      deleteMutation.mutate(category.id);
    }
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
            <div className="ml-auto flex items-center gap-1">
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={`Редактировать категорию ${category.name}`}
                onClick={() => startEdit(category)}
              >
                ✎
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={`Удалить категорию ${category.name}`}
                onClick={() => handleDelete(category)}
              >
                <Trash className="size-4" />
              </Button>
            </div>
          </div>
        ))
      )}
    </section>
  );

  return (
    <div className="mx-auto max-w-2xl p-4">
      <div className="mb-6 flex justify-end">
        <Button type="button" onClick={() => setModalOpen(true)}>
          Создать категорию
        </Button>
      </div>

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

      <Modal
        title="Новая категория"
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreateSubmit}>
          <div className="flex flex-col gap-4">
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

            <CategoryColorPicker value={color} onChange={setColor} />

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

            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={createCategoryMutation.isPending}
            >
              {createCategoryMutation.isPending
                ? "Создание…"
                : "Создать категорию"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Редактировать категорию"
        open={editing !== null}
        onClose={() => setEditing(null)}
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
              <Label>Тип</Label>
              <p className="text-sm text-muted-foreground">
                {editing?.kind === "income" ? "Доход" : "Расход"}
              </p>
            </div>

            <CategoryColorPicker value={editColor} onChange={setEditColor} />

            <div className="flex flex-col gap-2">
              <Label htmlFor="editIcon">Иконка</Label>
              <Input
                id="editIcon"
                type="text"
                placeholder="Например, 🍎 или название иконки"
                value={editIcon}
                onChange={(e) => setEditIcon(e.target.value)}
              />
            </div>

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
