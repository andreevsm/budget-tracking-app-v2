import type { ApiClient } from "./client";
import type {
  Account,
  CreateAccountInput,
  Currency,
  UpdateAccountInput,
} from "./types";

export const listAccounts = (client: ApiClient) => {
  return client.request<Account[]>("/accounts");
};

export const createAccount = (
  client: ApiClient,
  input: CreateAccountInput,
) => {
  return client.request<Account>("/accounts", {
    method: "POST",
    body: JSON.stringify(input),
  });
};

export const updateAccount = (
  client: ApiClient,
  id: string,
  input: UpdateAccountInput,
) => {
  return client.request<Account>(`/accounts/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
};

export const deleteAccount = (client: ApiClient, id: string) => {
  return client.request<void>(`/accounts/${id}`, {
    method: "DELETE",
  });
};

export const listCurrencies = (client: ApiClient) => {
  return client.request<Currency[]>("/currencies");
};