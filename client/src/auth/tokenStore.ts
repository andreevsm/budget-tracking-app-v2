const REFRESH_KEY = "budget_refresh_token";

// access — в памяти (короткоживущий, XSS не достанет)
let accessToken: string | null = null;

// refresh — в localStorage (долгоживущий, переживает перезагрузку)
const getStoredRefresh = (): string | null => localStorage.getItem(REFRESH_KEY);

export function setTokens(access: string, refresh: string): void {
  accessToken = access;
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function getRefreshToken(): string | null {
  return getStoredRefresh();
}

export function clearTokens(): void {
  accessToken = null;
  localStorage.removeItem(REFRESH_KEY);
}