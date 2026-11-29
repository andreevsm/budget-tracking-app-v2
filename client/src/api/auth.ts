import type { ApiClient } from "./client";
import type { AuthResponse, Tokens } from "./types";

export const login = (client: ApiClient, email: string, password: string) => {
  return client.request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
};

export const register = (
  client: ApiClient,
  email: string,
  password: string,
  displayName: string,
  baseCurrency: string,
) => {
  return client.request<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
      display_name: displayName,
      base_currency: baseCurrency,
    }),
  });
};

export const refresh = (client: ApiClient, refreshToken: string) => {
  return client.request<Tokens>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({
      refresh_token: refreshToken,
    }),
  });
};

export const logout = (client: ApiClient, refreshToken: string) => {
  return client.request<void>("/auth/logout", {
    method: "POST",
    body: JSON.stringify({
      refresh_token: refreshToken,
    }),
  });
};
