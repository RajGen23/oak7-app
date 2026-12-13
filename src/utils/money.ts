export type Currency = "EUR" | "CHF" | "USD";

export const COUNTRIES = [
  { code: "CH", flag: "🇨🇭", label: "Switzerland", currency: "CHF" as Currency },
  { code: "LI", flag: "🇱🇮", label: "Liechtenstein", currency: "CHF" as Currency },
  { code: "DE", flag: "🇩🇪", label: "Germany", currency: "EUR" as Currency },
  { code: "AT", flag: "🇦🇹", label: "Austria", currency: "EUR" as Currency },
  { code: "FR", flag: "🇫🇷", label: "France", currency: "EUR" as Currency },
  { code: "IT", flag: "🇮🇹", label: "Italy", currency: "EUR" as Currency },
  { code: "XK", flag: "🇽🇰", label: "Kosovo", currency: "EUR" as Currency },
  { code: "OTHER", flag: "🌍", label: "Somewhere else", currency: "USD" as Currency },
];

const SYMBOL: Record<Currency, string> = { EUR: "€", CHF: "CHF ", USD: "$" };

export function formatMoney(amount: number, currency: string = "USD") {
  const cur = (currency?.toUpperCase() as Currency) || "USD";
  const value = (amount ?? 0).toFixed(2);
  return cur === "CHF" ? `CHF ${value}` : `${SYMBOL[cur] ?? "$"}${value}`;
}

/** Price for the member's currency, falling back to the stored base price. */
export function priceIn(product: { price: number; prices?: Record<string, number> }, currency?: string) {
  const cur = (currency || "USD").toUpperCase();
  return product.prices?.[cur] ?? product.price;
}
