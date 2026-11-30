import { Button } from "@/components/ui/button";
import { useRegisterSW } from "virtual:pwa-register/react";

export function ReloadPrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  if (!offlineReady && !needRefresh) return null;

  return (
    <div className="fixed right-4 bottom-4 z-50 w-80 rounded-lg border border-border bg-card p-4 shadow-lg">
      <p className="text-sm text-card-foreground">
        {offlineReady
          ? "Приложение готово к работе офлайн."
          : "Доступна новая версия."}
      </p>
      <div className="mt-3 flex justify-end gap-2">
        {needRefresh && (
          <Button size="sm" onClick={() => updateServiceWorker(true)}>
            Обновить
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={close}>
          Закрыть
        </Button>
      </div>
    </div>
  );
}