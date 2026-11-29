import type { ApiClient } from "./client";
import type { Account, CreateAccountInput, Currency } from "./types";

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

export const listCurrencies = (client: ApiClient) => {
  return client.request<Currency[]>("/currencies");
};