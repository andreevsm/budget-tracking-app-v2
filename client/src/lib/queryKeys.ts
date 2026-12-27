export const queryKeys = {
  accounts: ["accounts"] as const,
  categories: ["categories"] as const,
  currencies: ["currencies"] as const,
  me: ["me"] as const,
  transactions: (accountId: string) => ["transactions", accountId] as const,
  statistics: (accountId: string, from: string, to: string, bucket: string) =>
    ["statistics", accountId, from, to, bucket] as const,
};
