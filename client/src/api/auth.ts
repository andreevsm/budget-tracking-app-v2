import type { ApiClient } from "./client";
import type { AuthResponse } from "./types";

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

export const logout = (client: ApiClient) => {
  return client.request<void>("/auth/logout", { method: "POST" });
};
