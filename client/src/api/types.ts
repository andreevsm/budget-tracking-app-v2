export type User = {
  id: string;
  email: string;
  display_name: string;
  base_currency: string;
  created_at: string;
};

export type AuthResponse = {
  user: User;
  access_token: string;
};

export type Account = {
  id: string;
  created_at: string;
  user_id: string;
  name: string;
  account_type: string;
  currency: string;
  opening_balance: string;
  balance: string;
  is_main: boolean;
};

export type Category = {
  id: string;
  name: string;
  user_id: string;
  kind: "income" | "expense";
  color: string | null;
  icon: string | null;
  parent_id: string | null;
  created_at: string;
};

export type CreateAccountInput = {
  name: string;
  account_type: string;
  currency: string;
  opening_balance?: string;
};

export type UpdateAccountInput = {
  name: string;
  currency: string;
  opening_balance: string;
  is_main: boolean;
};

export type Currency = {
  code: string;
  name: string;
  symbol: string;
  minor_units: number;
};

export type CreateCategoryInput = {
  name: string;
  kind: "income" | "expense";
  color?: string | null;
  icon?: string | null;
  parent_id?: string | null;
};

export type UpdateCategoryInput = {
  name: string;
  color?: string | null;
  icon?: string | null;
};

export type OperationType = "income" | "expense" | "transfer";

export type Operation = {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string | null;
  type: OperationType;
  amount: string;
  occurred_on: string;
  payee: string | null;
  description: string | null;
  transfer_group_id?: string;
  created_at: string;
};

export type CreateOperationInput = {
  account_id: string;
  category_id?: string | null;
  type: "income" | "expense";
  amount: string;
  occurred_on: string;
  payee?: string | null;
  description?: string | null;
};

export type UpdateOperationInput = {
  amount: string;
  category_id?: string | null;
  occurred_on: string;
  payee?: string | null;
  description?: string | null;
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export type StatBucket = "day" | "week" | "month" | "year";

export type PeriodStat = {
  period: string;
  income: string;
  expense: string;
};

export type CategoryStat = {
  category_id: string | null;
  category_name: string;
  kind: "income" | "expense";
  amount: string;
  color: string | null;
};

export type PeriodStatistics = {
  total_income: string;
  total_expense: string;
  by_period: PeriodStat[];
  by_category: CategoryStat[];
};
