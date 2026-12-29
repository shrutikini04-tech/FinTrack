const FRANKFURTER_API = "https://api.frankfurter.dev/v2";

interface ExchangeRateResponse {
  date: string;
  base: string;
  quote: string;
  rate: number;
}

// Get Exchange Rate
export const getExchangeRate = async (
  fromCurrency: string,
  toCurrency: string
) => {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();

  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) {
    throw new Error("Invalid currency code.");
  }

  if (from === to) {
    return {
      date: new Date().toISOString().split("T")[0],
      base: from,
      quote: to,
      rate: 1,
    };
  }

  const response = await fetch(
    `${FRANKFURTER_API}/rate/${from}/${to}`,
    {
      signal: AbortSignal.timeout(10000),
    }
  );

  if (!response.ok) {
    if (response.status === 404 || response.status === 422) {
      throw new Error(
        "Exchange rate not available for these currencies."
      );
    }

    throw new Error(
      "Currency exchange service is temporarily unavailable."
    );
  }

  const data = (await response.json()) as ExchangeRateResponse;

  if (
    data.base !== from ||
    data.quote !== to ||
    !Number.isFinite(data.rate) ||
    data.rate <= 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.date)
  ) {
    throw new Error("Invalid exchange rate response.");
  }

  return data;
};

// Convert Currency
export const convertCurrency = async (
  amount: number,
  fromCurrency: string,
  toCurrency: string
) => {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error(
      "Amount must be a valid non-negative number."
    );
  }

  const exchangeData = await getExchangeRate(
    fromCurrency,
    toCurrency
  );

  const convertedAmount = Number(
    (amount * exchangeData.rate).toFixed(2)
  );

  return {
    originalAmount: amount,
    convertedAmount,
    fromCurrency: exchangeData.base,
    toCurrency: exchangeData.quote,
    exchangeRate: exchangeData.rate,
    rateDate: exchangeData.date,
  };
};