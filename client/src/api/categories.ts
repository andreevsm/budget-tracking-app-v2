import type { ApiClient } from "./client";
import type { Category, CreateCategoryInput } from "./types";

export const listCategories = (client: ApiClient) => {
  return client.request<Category[]>("/categories");
};

export const createCategory = (
  client: ApiClient,
  input: CreateCategoryInput,
) => {
  return client.request<Category>("/categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
};