type HasTitle = {
  payee: string | null;
  description: string | null;
};

export const operationTitle = (op: HasTitle): string =>
  op.payee || op.description || "Без названия";
