let accessToken: string | null = null;

export function setAccessToken(access: string): void {
  accessToken = access;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function clearAccessToken(): void {
  accessToken = null;
}
