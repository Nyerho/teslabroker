const dayMs = 24 * 60 * 60 * 1000;

function asDate(value) {
  if (!value) return new Date();
  if (typeof value.toDate === 'function') return value.toDate();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function amount(value, fallback = 0) {
  const parsed = typeof value === 'string' ? Number(value.trim()) : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function accruedInvestment(investment, now = new Date()) {
  const principal = Math.max(0, amount(investment.principal ?? investment.amount));
  const storedValue = Math.max(0, amount(investment.currentValue ?? principal, principal));
  const dailyRate = amount(investment.dailyRate, amount(investment.expectedReturn) / 100 / 365);
  const lastAccruedAt = asDate(investment.lastAccruedAt || investment.startDate || investment.createdAt);
  const elapsedDays = Math.max(0, Math.floor((asDate(now).getTime() - lastAccruedAt.getTime()) / dayMs));
  const compoundedValue = Math.max(0, storedValue * Math.pow(Math.max(0, 1 + dailyRate), elapsedDays));
  const bonus = amount(investment.bonusAmount ?? investment.bonus);
  return { principal, currentValue: compoundedValue + bonus, accruedProfit: compoundedValue + bonus - principal, dailyRate, bonus, elapsedDays, lastAccruedAt };
}

export function investmentPatch(investment, now = new Date()) {
  const result = accruedInvestment(investment, now);
  return { currentValue: result.currentValue, accruedProfit: result.accruedProfit, dailyRate: result.dailyRate, bonusAmount: result.bonus, lastAccruedAt: result.lastAccruedAt };
}

export { amount };
