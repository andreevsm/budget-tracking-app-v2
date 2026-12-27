import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import { apiClient } from "@/api/client";
import { deleteCurrentUser, getCurrentUser } from "@/api/users";
import { logout } from "@/api/auth";
import { clearAccessToken } from "@/auth/tokenStore";
import { queryKeys } from "@/lib/queryKeys";
import { getErrorMessage } from "@/lib/errors";

export const ProfilePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const {
    data: user,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => getCurrentUser(apiClient),
  });

  const handleLogout = async () => {
    if (!window.confirm("Вы точно хотите выйти?")) return;

    try {
      await logout(apiClient);
    } finally {
      clearAccessToken();
      queryClient.clear();
      navigate("/login", { replace: true });
    }
  };

  const deleteMutation = useMutation({
    mutationFn: () => deleteCurrentUser(apiClient),
    onSuccess: () => {
      clearAccessToken();
      queryClient.clear();
      navigate("/login", { replace: true });
    },
    onError: (err) => {
      setDeleteError(getErrorMessage(err));
    },
  });

  return (
    <div className="mx-auto max-w-2xl p-4">
      <Card>
        <CardContent className="flex flex-col gap-6 py-6">
          {isPending ? (
            <p className="text-sm text-muted-foreground">Загрузка…</p>
          ) : isError ? (
            <p className="text-sm text-destructive">{error.message}</p>
          ) : (
            <dl className="flex flex-col gap-3">
              <div>
                <dt className="text-sm text-muted-foreground">Имя</dt>
                <dd className="font-medium">{user.display_name}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Email</dt>
                <dd className="font-medium">{user.email}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">
                  Основная валюта
                </dt>
                <dd className="font-medium">{user.base_currency}</dd>
              </div>
            </dl>
          )}

          <div className="flex flex-col gap-2">
            <Button type="button" variant="outline" onClick={handleLogout}>
              Выйти
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setDeleteError(null);
                setDeleteOpen(true);
              }}
            >
              Удалить аккаунт
            </Button>
            {deleteError && (
              <p className="text-sm text-destructive">{deleteError}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Modal
        title="Удалить аккаунт"
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
      >
        <p className="mb-4 text-sm text-muted-foreground">
          Вы уверены? Аккаунт и все данные будут удалены безвозвратно.
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="destructive"
            className="flex-1"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
          >
            {deleteMutation.isPending ? "Удаление…" : "Удалить"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="flex-1"
            onClick={() => setDeleteOpen(false)}
          >
            Отмена
          </Button>
        </div>
      </Modal>
    </div>
  );
};
