export const formatMoney = (value: string, currency: string): string => {
  const num = Math.abs(Number(value));
  return `${num.toLocaleString("ru-RU")} ${currency}`;
};
