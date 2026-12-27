import type { ApiClient } from "./client";
import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./types";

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

export const updateCategory = (
  client: ApiClient,
  id: string,
  input: UpdateCategoryInput,
) => {
  return client.request<Category>(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
};

export const deleteCategory = (client: ApiClient, id: string) => {
  return client.request<void>(`/categories/${id}`, {
    method: "DELETE",
  });
};