import type { ApiClient } from "./client";
import type { PeriodStatistics, StatBucket } from "./types";

export const getStatistics = (
  client: ApiClient,
  accountId: string,
  from: string,
  to: string,
  bucket: StatBucket,
) => {
  const params = new URLSearchParams({ from, to, bucket });
  return client.request<PeriodStatistics>(
    `/accounts/${accountId}/statistics?${params}`,
  );
};