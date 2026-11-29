export type User = {
  id: string;
  email: string;
  display_name: string;
  base_currency: string;
  created_at: string;
};

export type Tokens = {
  access_token: string;
  refresh_token: string;
};

export type AuthResponse = {
  user: User;
  tokens: Tokens;
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
