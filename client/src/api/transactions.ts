import type { ApiClient } from "./client";
import type {
  CreateOperationInput,
  Operation,
  UpdateOperationInput,
} from "./types";

export const listOperationsByAccount = (
  client: ApiClient,
  accountId: string,
) => {
  return client.request<Operation[]>(`/accounts/${accountId}/transactions`);
};

export const createOperation = (
  client: ApiClient,
  input: CreateOperationInput,
) => {
  return client.request<Operation>("/transactions", {
    method: "POST",
    body: JSON.stringify(input),
  });
};

export const updateOperation = (
  client: ApiClient,
  id: string,
  input: UpdateOperationInput,
) => {
  return client.request<Operation>(`/transactions/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
};

export const deleteOperation = (client: ApiClient, id: string) => {
  return client.request<void>(`/transactions/${id}`, {
    method: "DELETE",
  });
};