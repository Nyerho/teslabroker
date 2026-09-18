import assert from 'node:assert/strict';
import { accruedInvestment } from './investment-ledger.js';

const day = 24 * 60 * 60 * 1000;
const start = new Date('2026-01-01T00:00:00Z');
const afterTwoDays = new Date(start.getTime() + 2 * day);

const profit = accruedInvestment({ principal: '3000000', currentValue: '3000000', dailyRate: 0.01, lastAccruedAt: start }, afterTwoDays);
assert.equal(profit.principal, 3000000);
assert.equal(profit.currentValue, 3060300);
assert.equal(profit.accruedProfit, 60300);

const loss = accruedInvestment({ principal: 1000, currentValue: 1000, dailyRate: -0.1, lastAccruedAt: start }, afterTwoDays);
assert.equal(loss.currentValue, 810);
assert.equal(loss.accruedProfit, -190);

const bonus = accruedInvestment({ principal: 1000, currentValue: 1000, dailyRate: 0, bonusAmount: 125, lastAccruedAt: start }, afterTwoDays);
assert.equal(bonus.currentValue, 1125);
assert.equal(bonus.accruedProfit, 125);

console.log('investment ledger regression tests passed');
