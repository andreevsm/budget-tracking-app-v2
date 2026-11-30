import { ApiError } from "@/api/types";

export const getErrorMessage = (
  err: unknown,
  duplicateMessage?: string,
): string => {
  if (err instanceof ApiError) {
    if (err.status === 409 && duplicateMessage) return duplicateMessage;
    return err.message;
  }

  return "Сервер недоступен. Попробуйте позже";
};
