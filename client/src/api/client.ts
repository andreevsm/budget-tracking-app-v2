import { ApiError } from "./types";
import {
  getAccessToken,
  setAccessToken,
  clearAccessToken,
} from "@/auth/tokenStore";

let refreshPromise: Promise<boolean> | null = null;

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
      credentials: "same-origin",
    });

    if (!res.ok) {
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
    const refreshed = await this.refreshAccessToken();

    if (!refreshed) {
      throw new ApiError(401, "unauthorized");
    }

    headers.Authorization = `Bearer ${getAccessToken()}`;
    return this.fetchOnce<T>(path, options, headers);
  }

  private refreshAccessToken(): Promise<boolean> {
    if (!refreshPromise) {
      refreshPromise = this.doRefresh().finally(() => {
        refreshPromise = null;
      });
    }

    return refreshPromise;
  }

  private async doRefresh(): Promise<boolean> {
    const res = await fetch(`${this.baseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
    });

    if (!res.ok) {
      clearAccessToken();
      window.dispatchEvent(new Event("budget:unauthorized"));
      return false;
    }

    const data = (await res.json()) as { access_token: string };
    setAccessToken(data.access_token);

    return true;
  }
}

export const apiClient = new ApiClient();
