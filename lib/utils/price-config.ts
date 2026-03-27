export type PriceConfig = {
  amount: number;
  prevAmount: number;
  offerAmount: number;
  currency: string;
  symbol: string;
};

export const getPriceByCountry = (serverConfig?: string) => {
  const domainConfig = serverConfig || process.env.NEXT_PUBLIC_APP_SERVER_CONFIG;
  // USD pricing for US
  if (domainConfig === 'US') {
    return {
      amount: 990,
      prevAmount: 2990,
      offerAmount: 490,
      currency: 'usd',
      symbol: '$',
    }; // $9.90
  }

  // EUR pricing for European countries
  return {
    amount: 890,
    prevAmount: 2990,
    offerAmount: 490,
    currency: 'eur',
    symbol: '€',
  }; // €8.90
};

// Format price with the correct currency symbol and decimals
export const formatPrice = (amount: number, symbol: string): string => {
  const formattedAmount = amount / 100; // Convert cents to whole currency units
  if (symbol === '€') {
    return `${formattedAmount.toFixed(2)}${symbol}`;
  }
  return `${symbol}${formattedAmount.toFixed(2)}`;
};
