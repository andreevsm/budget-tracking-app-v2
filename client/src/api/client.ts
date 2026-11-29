import { ApiError } from "./types";
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from "@/auth/tokenStore";

export class ApiClient {
  private baseUrl = "/api/v1";

  private async fetchOnce<T>(
    path: string,
    options: RequestInit = {},
    headers: Record<string, string>,
  ): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      // 5xx (в т.ч. 502/504 от прокси, когда бэкенд лежит) — это не
      // ошибка запроса, а недоступность сервера: показываем человеческий
      // текст, а не техническое тело ответа (часто пустое).
      if (res.status >= 500) {
        throw new ApiError(res.status, "Сервер недоступен. Попробуйте позже");
      }

      const message = await res.text();
      throw new ApiError(res.status, message);
    }

    if (res.status === 204) {
      return undefined as T;
    }

    return (await res.json()) as T;
  }

  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    };

    const access = getAccessToken();
    if (access) {
      headers.Authorization = `Bearer ${access}`;
    }

    try {
      return await this.fetchOnce<T>(path, options, headers);
    } catch (err) {
      // 401 на auth-эндпоинтах не трогаем: refresh сам не должен рефрешиться,
      // login/register возвращают 401 как «неверные креды».
      if (
        err instanceof ApiError &&
        err.status === 401 &&
        !path.startsWith("/auth/")
      ) {
        return await this.retryWithRefresh<T>(path, options, headers);
      }

      throw err;
    }
  }

  private async retryWithRefresh<T>(
    path: string,
    options: RequestInit,
    headers: Record<string, string>,
  ): Promise<T> {
    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      throw new ApiError(401, "unauthorized");
    }

    const res = await fetch(`${this.baseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!res.ok) {
      clearTokens();
      throw new ApiError(res.status, "unauthorized");
    }

    const tokens = (await res.json()) as { access_token: string; refresh_token: string };
    setTokens(tokens.access_token, tokens.refresh_token);

    headers.Authorization = `Bearer ${tokens.access_token}`;

    // Повторяем исходный запрос с новым access — ровно один раз.
    return this.fetchOnce<T>(path, options, headers);
  }
}

export const apiClient = new ApiClient();
