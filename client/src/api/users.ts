import type { ApiClient } from "./client";
import type { User } from "./types";

export const getCurrentUser = (client: ApiClient) => {
  return client.request<User>("/users/me");
};

export const deleteCurrentUser = (client: ApiClient) => {
  return client.request<void>("/users/me", { method: "DELETE" });
};