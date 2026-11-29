export const formatMoney = (value: string, currency: string): string => {
  const num = Number(value);
  return `${num.toLocaleString("ru-RU")} ${currency}`;
};
