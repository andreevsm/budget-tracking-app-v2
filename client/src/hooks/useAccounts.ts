import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { listAccounts } from "@/api/accounts";
import { queryKeys } from "@/lib/queryKeys";

export const useAccounts = () => {
  const { data: accounts = [] } = useQuery({
    queryKey: queryKeys.accounts,
    queryFn: () => listAccounts(apiClient),
  });

  const [selectedId, setSelectedId] = useState("");

  const effectiveAccountId = selectedId || accounts[0]?.id || "";
  const selectedAccount = accounts.find((a) => a.id === effectiveAccountId);
  const currency = selectedAccount?.currency ?? "RUB";

  return {
    accounts,
    effectiveAccountId,
    selectedAccount,
    currency,
    setSelectedId,
  };
};
